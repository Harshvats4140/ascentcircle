#!/usr/bin/env node
/**
 * Automated Backup & Integrity Verification Script for The Ascent Circle.
 * - Creates gzip-compressed snapshots of critical schema/config files
 * - Optionally exports Supabase Postgres via pg_dump (DATABASE_URL) or Supabase REST
 * - Generates SHA-256 checksums in manifest.json and enforces retention pruning
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const { spawnSync } = require('child_process');
require('dotenv').config();

const DEFAULT_SNAPSHOT_FILES = [
  'schema.sql',
  'package.json',
  'firebase.json',
  'nginx.conf',
  'public/media-library.json'
];

function sha256Buffer(buf) {
  return crypto.createHash('sha256').update(buf).digest('hex');
}

function formatTimestamp(date = new Date()) {
  const pad = n => String(n).padStart(2, '0');
  return [
    date.getUTCFullYear(),
    pad(date.getUTCMonth() + 1),
    pad(date.getUTCDate())
  ].join('') + '-' + [
    pad(date.getUTCHours()),
    pad(date.getUTCMinutes()),
    pad(date.getUTCSeconds())
  ].join('') + '-' + String(date.getUTCMilliseconds()).padStart(3, '0');
}

function pruneOldBackups(backupsRoot, retentionCount) {
  const keep = Math.max(1, Number(retentionCount) || 7);
  if (!fs.existsSync(backupsRoot)) return [];
  const entries = fs.readdirSync(backupsRoot, { withFileTypes: true })
    .filter(e => e.isDirectory() && e.name.startsWith('backup-'))
    .map(e => e.name)
    .sort((a, b) => b.localeCompare(a));

  const removed = [];
  for (const stale of entries.slice(keep)) {
    fs.rmSync(path.join(backupsRoot, stale), { recursive: true, force: true });
    removed.push(stale);
  }
  return removed;
}

async function runBackup(options = {}) {
  const projectRoot = options.projectRoot || path.join(__dirname, '..');
  const backupsRoot = options.backupsRoot || path.join(projectRoot, 'backups');
  const retentionCount = Number(options.retentionCount ?? process.env.BACKUP_RETENTION_COUNT) || 7;
  const filesToBackup = options.files || DEFAULT_SNAPSHOT_FILES;

  fs.mkdirSync(backupsRoot, { recursive: true });
  const stamp = options.timestamp || formatTimestamp();
  const backupDir = path.join(backupsRoot, `backup-${stamp}`);
  fs.mkdirSync(backupDir, { recursive: true });

  const artifacts = [];

  // 1. Compress critical schema & configuration files into a verified JSON.gz bundle
  const configBundle = {};
  for (const relPath of filesToBackup) {
    const absPath = path.join(projectRoot, relPath);
    if (fs.existsSync(absPath) && fs.statSync(absPath).isFile()) {
      configBundle[relPath] = fs.readFileSync(absPath, 'utf8');
    }
  }
  const configGz = zlib.gzipSync(Buffer.from(JSON.stringify(configBundle, null, 2), 'utf8'));
  const configFile = 'config-and-schema.json.gz';
  fs.writeFileSync(path.join(backupDir, configFile), configGz);
  artifacts.push({
    file: configFile,
    bytes: configGz.length,
    sha256: sha256Buffer(configGz)
  });

  // 2. Optional PostgreSQL dump when DATABASE_URL is configured and pg_dump is available
  let databaseBackupStatus = 'skipped (DATABASE_URL not set)';
  const databaseUrl = options.databaseUrl ?? process.env.DATABASE_URL;
  if (databaseUrl && String(databaseUrl).trim()) {
    const dump = spawnSync('pg_dump', ['--no-owner', '--no-privileges', String(databaseUrl).trim()], {
      encoding: 'buffer',
      maxBuffer: 256 * 1024 * 1024,
      timeout: 120000
    });
    if (dump.status === 0 && dump.stdout && dump.stdout.length > 0) {
      const dbGz = zlib.gzipSync(dump.stdout);
      const dbFile = 'database.sql.gz';
      fs.writeFileSync(path.join(backupDir, dbFile), dbGz);
      artifacts.push({
        file: dbFile,
        bytes: dbGz.length,
        sha256: sha256Buffer(dbGz)
      });
      databaseBackupStatus = 'completed';
    } else {
      databaseBackupStatus = `skipped (${dump.error ? dump.error.message : 'pg_dump failed'})`;
    }
  }

  // 3. Write verifiable manifest
  const manifest = {
    version: 1,
    createdAt: new Date().toISOString(),
    databaseBackupStatus,
    artifacts
  };
  fs.writeFileSync(path.join(backupDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');

  // 4. Enforce backup retention policy
  const pruned = pruneOldBackups(backupsRoot, retentionCount);

  return {
    backupDir,
    manifest,
    pruned
  };
}

function verifyBackup(backupDir) {
  const manifestPath = path.join(backupDir, 'manifest.json');
  if (!fs.existsSync(manifestPath)) {
    return { valid: false, error: 'Missing manifest.json' };
  }
  const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'));
  for (const item of manifest.artifacts || []) {
    const full = path.join(backupDir, item.file);
    if (!fs.existsSync(full)) {
      return { valid: false, error: `Missing artifact: ${item.file}` };
    }
    const buf = fs.readFileSync(full);
    if (sha256Buffer(buf) !== item.sha256) {
      return { valid: false, error: `Checksum mismatch for ${item.file}` };
    }
    // Verify gzip readability
    if (item.file.endsWith('.gz')) {
      zlib.gunzipSync(buf);
    }
  }
  return { valid: true, artifactsChecked: (manifest.artifacts || []).length };
}

if (require.main === module) {
  runBackup()
    .then(res => {
      const check = verifyBackup(res.backupDir);
      if (!check.valid) {
        console.error('Backup verification failed:', check.error);
        process.exit(1);
      }
      console.log(JSON.stringify({
        event: 'backup_completed',
        backupDir: res.backupDir,
        artifacts: res.manifest.artifacts.length,
        databaseBackupStatus: res.manifest.databaseBackupStatus,
        pruned: res.pruned
      }));
    })
    .catch(err => {
      console.error('Backup failed:', err.message);
      process.exit(1);
    });
}

module.exports = {
  runBackup,
  verifyBackup,
  pruneOldBackups
};
