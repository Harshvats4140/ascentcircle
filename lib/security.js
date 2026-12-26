const crypto = require('crypto');

// OWASP-recommended Argon2id baseline parameters
const ARGON2_DEFAULTS = Object.freeze({
  memory: 65536,     // 64 MiB
  passes: 3,         // 3 iterations
  parallelism: 1,    // 1 lane
  tagLength: 32,     // 256-bit derived key
  saltLength: 16     // 128-bit random salt
});

let externalArgon2 = null;
if (typeof crypto.argon2 !== 'function') {
  try {
    externalArgon2 = require('argon2');
  } catch {
    externalArgon2 = null;
  }
}

function deriveArgon2id(password, nonce, params) {
  return new Promise((resolve, reject) => {
    crypto.argon2(
      'argon2id',
      {
        message: password,
        nonce,
        memory: params.memory,
        passes: params.passes,
        parallelism: params.parallelism,
        tagLength: params.tagLength
      },
      (err, derivedKey) => {
        if (err) return reject(err);
        resolve(derivedKey);
      }
    );
  });
}

function toUnpaddedBase64(buf) {
  return buf.toString('base64').replace(/=+$/g, '');
}

function fromUnpaddedBase64(str) {
  const pad = (4 - (str.length % 4)) % 4;
  return Buffer.from(str + '='.repeat(pad), 'base64');
}

/**
 * Hash a plaintext password using Argon2id and return a standard PHC string:
 * $argon2id$v=19$m=65536,t=3,p=1$<salt>$<hash>
 */
async function hashPassword(password, options = {}) {
  if (typeof password !== 'string' || password.length < 1) {
    throw new Error('Password must be a non-empty string.');
  }
  if (password.length > 1024) {
    throw new Error('Password exceeds maximum allowed length.');
  }

  const params = {
    memory: Number(options.memory) || ARGON2_DEFAULTS.memory,
    passes: Number(options.passes) || ARGON2_DEFAULTS.passes,
    parallelism: Number(options.parallelism) || ARGON2_DEFAULTS.parallelism,
    tagLength: Number(options.tagLength) || ARGON2_DEFAULTS.tagLength,
    saltLength: Number(options.saltLength) || ARGON2_DEFAULTS.saltLength
  };

  if (typeof crypto.argon2 === 'function') {
    const salt = crypto.randomBytes(params.saltLength);
    const derived = await deriveArgon2id(password, salt, params);
    return `$argon2id$v=19$m=${params.memory},t=${params.passes},p=${params.parallelism}$${toUnpaddedBase64(salt)}$${toUnpaddedBase64(derived)}`;
  }

  if (externalArgon2) {
    return externalArgon2.hash(password, {
      type: externalArgon2.argon2id,
      memoryCost: params.memory,
      timeCost: params.passes,
      parallelism: params.parallelism,
      hashLength: params.tagLength
    });
  }

  throw new Error('Argon2id is unavailable in this Node.js runtime.');
}

/**
 * Verify a plaintext password against a PHC-formatted Argon2id hash
 * using constant-time comparison.
 */
async function verifyPassword(password, encodedHash) {
  if (typeof password !== 'string' || typeof encodedHash !== 'string') return false;
  if (!encodedHash.startsWith('$argon2id$')) return false;

  if (typeof crypto.argon2 === 'function') {
    const parts = encodedHash.split('$');
    // ['', 'argon2id', 'v=19', 'm=...,t=...,p=...', '<salt>', '<hash>']
    if (parts.length !== 6) return false;
    const paramMap = Object.create(null);
    for (const pair of parts[3].split(',')) {
      const [k, v] = pair.split('=');
      paramMap[k] = Number(v);
    }
    const memory = paramMap.m;
    const passes = paramMap.t;
    const parallelism = paramMap.p;
    if (!Number.isInteger(memory) || !Number.isInteger(passes) || !Number.isInteger(parallelism)) {
      return false;
    }
    const salt = fromUnpaddedBase64(parts[4]);
    const expected = fromUnpaddedBase64(parts[5]);
    if (!salt.length || !expected.length) return false;

    const derived = await deriveArgon2id(password, salt, {
      memory,
      passes,
      parallelism,
      tagLength: expected.length
    });
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  }

  if (externalArgon2) {
    try {
      return await externalArgon2.verify(encodedHash, password);
    } catch {
      return false;
    }
  }

  return false;
}

function needsRehash(encodedHash) {
  if (typeof encodedHash !== 'string' || !encodedHash.startsWith('$argon2id$')) return true;
  const parts = encodedHash.split('$');
  if (parts.length !== 6) return true;
  const paramMap = Object.create(null);
  for (const pair of parts[3].split(',')) {
    const [k, v] = pair.split('=');
    paramMap[k] = Number(v);
  }
  return (
    (paramMap.m || 0) < ARGON2_DEFAULTS.memory ||
    (paramMap.t || 0) < ARGON2_DEFAULTS.passes ||
    (paramMap.p || 0) < ARGON2_DEFAULTS.parallelism
  );
}

/**
 * Retrieve a server-only secret strictly from process.env.
 * Never pass these values to browser HTML/JS responses.
 */
function getServerSecret(envKey) {
  const val = process.env[envKey];
  return typeof val === 'string' && val.trim() ? val.trim() : '';
}

module.exports = {
  ARGON2_DEFAULTS,
  hashPassword,
  verifyPassword,
  needsRehash,
  getServerSecret
};
