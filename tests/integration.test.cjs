const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const express = require('express');

const { hashPassword } = require('../lib/security.js');
const { createLogger } = require('../lib/logger.js');
const { createApiTimeoutMiddleware } = require('../lib/timeout.js');
const { runBackup, verifyBackup } = require('../scripts/backup.js');
const { verifyDeployment } = require('../scripts/rollback.js');

let app, server, base, adminCookie;

before(async () => {
  process.env.NODE_ENV = 'test';
  process.env.LOG_LEVEL = 'silent';
  process.env.GROQ_API_KEY = '';
  process.env.REDIS_URL = '';
  process.env.ADMIN_EMAIL = 'sre-admin@ascentcircle.test';
  process.env.ADMIN_PASSWORD_HASH = await hashPassword('SreAdminPass#2026', {
    memory: 16384,
    passes: 2,
    parallelism: 1
  });

  app = require('../server.js');
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port;
});

after(async () => {
  await app?.closeCache?.();
  server?.close();
});

test('E2E Auth + Secure Cookie + RBAC + Job Queue lifecycle', async () => {
  const loginRes = await fetch(base + '/api/auth/session', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'sre-admin@ascentcircle.test', password: 'SreAdminPass#2026' })
  });
  assert.equal(loginRes.status, 200);
  const setCookie = loginRes.headers.get('set-cookie') || '';
  assert.match(setCookie, /ac_session=/);
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=Lax/i);
  adminCookie = setCookie.split(';')[0];

  const meRes = await fetch(base + '/api/auth/me', { headers: { Cookie: adminCookie } });
  assert.equal(meRes.status, 200);
  const me = await meRes.json();
  assert.equal(me.authenticated, true);
  assert.equal(me.role, 'admin');

  const enqueueRes = await fetch(base + '/api/jobs', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': 'integration-job-key-001',
      Cookie: adminCookie
    },
    body: JSON.stringify({ type: 'cache:warmup', payload: {} })
  });
  assert.equal(enqueueRes.status, 202);
  const { job } = await enqueueRes.json();
  assert.equal(job.status, 'queued');

  const drained = await app.jobQueue.processNext();
  assert.equal(drained.id, job.id);
  assert.equal(drained.status, 'completed');

  const statusRes = await fetch(base + `/api/jobs/${job.id}`, { headers: { Cookie: adminCookie } });
  assert.equal(statusRes.status, 200);
  const statusBody = await statusRes.json();
  assert.equal(statusBody.job.status, 'completed');
});

test('OpenTelemetry W3C traceparent propagates end-to-end and records spans', async () => {
  const incomingTraceId = '4bf92f3577b34da6a3ce929d0e0e4736';
  const incomingParent = '00f067aa0ba902b7';
  const res = await fetch(base + '/api/media?page=1&limit=5', {
    headers: {
      traceparent: `00-${incomingTraceId}-${incomingParent}-01`
    }
  });
  assert.equal(res.status, 200);
  assert.equal(res.headers.get('x-trace-id'), incomingTraceId);
  const outTraceparent = res.headers.get('traceparent') || '';
  assert.match(outTraceparent, new RegExp(`^00-${incomingTraceId}-[0-9a-f]{16}-01$`));

  const tracesRes = await fetch(base + '/api/metrics/traces?limit=25', {
    headers: { Cookie: adminCookie }
  });
  assert.equal(tracesRes.status, 200);
  const { spans } = await tracesRes.json();
  assert.ok(spans.some(s => s.traceId === incomingTraceId));
});

test('structured JSON logger emits trace context and redacts sensitive fields', () => {
  const lines = [];
  const logger = createLogger({
    service: 'ascent-test',
    level: 'debug',
    sink: line => lines.push(line),
    getTraceContext: () => ({ traceId: 'abc123', spanId: 'def456' })
  });

  logger.info('user_login_attempt', {
    email: 'student@example.com',
    password: 'super-secret-password',
    headers: {
      authorization: 'Bearer secret-token',
      cookie: 'ac_session=xyz'
    },
    apiKey: 'gsk_123456'
  });

  assert.equal(lines.length, 1);
  const parsed = JSON.parse(lines[0]);
  assert.equal(parsed.service, 'ascent-test');
  assert.equal(parsed.traceId, 'abc123');
  assert.equal(parsed.spanId, 'def456');
  assert.equal(parsed.email, 'student@example.com');
  assert.equal(parsed.password, '[REDACTED]');
  assert.equal(parsed.headers.authorization, '[REDACTED]');
  assert.equal(parsed.headers.cookie, '[REDACTED]');
  assert.equal(parsed.apiKey, '[REDACTED]');
});

test('API timeout middleware aborts slow requests with 504 Gateway Timeout', async () => {
  const slowApp = express();
  let aborted = false;
  slowApp.use('/api', createApiTimeoutMiddleware({ timeoutMs: 120 }));
  slowApp.get('/api/slow', (req, res) => {
    req.abortSignal.addEventListener('abort', () => { aborted = true; });
    setTimeout(() => {
      if (!res.headersSent) res.json({ ok: true });
    }, 600).unref();
  });

  const slowSrv = slowApp.listen(0, '127.0.0.1');
  await once(slowSrv, 'listening');
  try {
    const slowBase = 'http://127.0.0.1:' + slowSrv.address().port;
    const res = await fetch(slowBase + '/api/slow');
    assert.equal(res.status, 504);
    assert.equal(res.headers.get('x-timeout-ms'), '120');
    const body = await res.json();
    assert.equal(body.error, 'Request timed out.');
    assert.equal(aborted, true);
  } finally {
    slowSrv.close();
  }
});

test('p95 API latency monitor tracks percentiles, Server-Timing, Prometheus, and /readyz SLO', async () => {
  for (let i = 0; i < 10; i++) {
    const r = await fetch(base + '/api/media?page=1&limit=5');
    assert.equal(r.status, 200);
    assert.match(r.headers.get('server-timing') || '', /^app;dur=\d+(\.\d+)?$/);
  }

  const metricsRes = await fetch(base + '/api/metrics', { headers: { Cookie: adminCookie } });
  assert.equal(metricsRes.status, 200);
  const metrics = await metricsRes.json();
  assert.ok(metrics.totalRequests >= 10);
  assert.ok(metrics.latency.p95Ms >= metrics.latency.p50Ms);
  assert.ok(metrics.latency.p99Ms >= metrics.latency.p95Ms);
  assert.ok(metrics.byRoute['GET /api/media']);

  const promRes = await fetch(base + '/api/metrics/prometheus', { headers: { Cookie: adminCookie } });
  assert.equal(promRes.status, 200);
  const promText = await promRes.text();
  assert.match(promText, /http_api_request_duration_ms\{quantile="0\.95"\}/);

  const readyz = await (await fetch(base + '/readyz')).json();
  assert.equal(typeof readyz.slo.p95Ms, 'number');
  assert.equal(typeof readyz.slo.sloBreached, 'boolean');
});

test('automated backup creates verified gzipped snapshots and enforces retention pruning', async () => {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'ac-backup-test-'));
  try {
    const b1 = await runBackup({ backupsRoot: tmpDir, timestamp: '20261226-010000-001', retentionCount: 2, databaseUrl: '' });
    const b2 = await runBackup({ backupsRoot: tmpDir, timestamp: '20261226-020000-001', retentionCount: 2, databaseUrl: '' });
    const b3 = await runBackup({ backupsRoot: tmpDir, timestamp: '20261226-030000-001', retentionCount: 2, databaseUrl: '' });

    assert.equal(verifyBackup(b3.backupDir).valid, true);
    assert.equal(fs.existsSync(b1.backupDir), false); // pruned by retentionCount: 2
    assert.equal(fs.existsSync(b2.backupDir), true);
    assert.equal(fs.existsSync(b3.backupDir), true);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
});

test('automated rollback gate passes healthy server and triggers rollback on failures', async () => {
  const passReport = await verifyDeployment({
    baseUrl: base,
    maxP95Ms: 2000,
    samples: 5
  });
  assert.equal(passReport.healthy, true);
  assert.equal(passReport.rolledBack, false);
  assert.ok(passReport.p95Ms >= 0);

  let rollbackTriggered = false;
  let capturedReasons = [];
  const failReport = await verifyDeployment({
    baseUrl: 'http://127.0.0.1:1',
    samples: 3,
    fetch: async () => ({ ok: false, status: 503, json: async () => ({}) }),
    onRollback: async reasons => {
      rollbackTriggered = true;
      capturedReasons = reasons;
      return { revertedTo: 'prev-release-sha' };
    }
  });
  assert.equal(failReport.healthy, false);
  assert.equal(failReport.rolledBack, true);
  assert.equal(rollbackTriggered, true);
  assert.ok(capturedReasons.length > 0);
});
