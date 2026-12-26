const crypto = require('crypto');
const cache = require('../cache');

const IDEMPOTENCY_KEY_RE = /^[a-zA-Z0-9._:-]{8,128}$/;

function stableFingerprint(req) {
  const payload = JSON.stringify({
    method: req.method,
    path: req.baseUrl + req.path,
    body: req.body ?? null
  });
  return crypto.createHash('sha256').update(payload).digest('hex');
}

/**
 * Stateless Redis-backed Idempotency-Key middleware.
 * Deduplicates retried POST/PUT/PATCH requests across horizontally scaled instances.
 */
function createIdempotencyMiddleware(options = {}) {
  const ttlSeconds = Math.max(60, Number(options.ttlSeconds) || 86400);
  const lockTtlSeconds = Math.max(5, Number(options.lockTtlSeconds) || 30);
  const required = Boolean(options.required);

  return async function idempotencyMiddleware(req, res, next) {
    const rawKey = req.get('Idempotency-Key') || req.get('X-Idempotency-Key') || '';
    if (!rawKey) {
      if (required) {
        return res.status(400).json({ error: 'Idempotency-Key header is required.' });
      }
      return next();
    }

    const trimmedKey = rawKey.trim();
    if (!IDEMPOTENCY_KEY_RE.test(trimmedKey)) {
      return res.status(400).json({ error: 'Invalid Idempotency-Key format (expected 8-128 alphanumeric/.-_: characters).' });
    }

    const scope = `${req.method}:${req.baseUrl}${req.path}:${req.auth?.sub || 'anon'}:${trimmedKey}`;
    const storeKey = cache.hashKey('ac:idem', scope);
    const fingerprint = stableFingerprint(req);

    const existing = await cache.get(storeKey);
    if (existing.hit && existing.value) {
      if (existing.value.fingerprint !== fingerprint) {
        return res.status(422).json({
          error: 'Idempotency-Key was already used with a different request payload.'
        });
      }
      if (existing.value.state === 'in_progress') {
        return res.status(409).json({
          error: 'A request with this Idempotency-Key is already in progress.'
        });
      }
      res.set({
        'X-Idempotency-Replayed': 'true',
        'Idempotency-Key': trimmedKey
      });
      return res.status(existing.value.status).json(existing.value.body);
    }

    // Mark in-flight
    await cache.set(storeKey, { state: 'in_progress', fingerprint }, lockTtlSeconds);

    const origJson = res.json.bind(res);
    let saved = false;

    res.json = function interceptedJson(body) {
      if (!saved) {
        saved = true;
        const statusCode = res.statusCode || 200;
        if (statusCode >= 500) {
          // Allow client retries after transient 5xx failures
          cache.del(storeKey).catch(() => {});
        } else {
          cache.set(storeKey, {
            state: 'completed',
            fingerprint,
            status: statusCode,
            body
          }, ttlSeconds).catch(() => {});
        }
        res.set('Idempotency-Key', trimmedKey);
      }
      return origJson(body);
    };

    res.on('close', () => {
      if (!saved) {
        cache.del(storeKey).catch(() => {});
      }
    });

    next();
  };
}

module.exports = {
  createIdempotencyMiddleware,
  IDEMPOTENCY_KEY_RE
};
