const cache = require('../cache');

function getClientIp(req) {
  return String(req.ip || req.socket?.remoteAddress || 'unknown').replace(/^::ffff:/, '');
}

/**
 * Distributed Redis-backed rate limiter (with automatic in-memory fallback via cache.js).
 * Stateless across horizontally scaled Node.js instances when Redis is connected.
 */
function createRateLimiter(options = {}) {
  const windowSeconds = Math.max(1, Number(options.windowSeconds) || 60);
  const maxRequests = Math.max(1, Number(options.max) || 120);
  const keyPrefix = options.keyPrefix || 'ac:rl:api';

  return async function rateLimitMiddleware(req, res, next) {
    if (options.skip && options.skip(req)) return next();

    const identifier = options.keyGenerator ? options.keyGenerator(req) : getClientIp(req);
    const key = cache.hashKey(keyPrefix, identifier);

    try {
      const { count, resetInSeconds } = await cache.incrWithTtl(key, windowSeconds);
      const remaining = Math.max(0, maxRequests - count);

      res.set({
        'RateLimit-Limit': String(maxRequests),
        'RateLimit-Remaining': String(remaining),
        'RateLimit-Reset': String(resetInSeconds)
      });

      if (count > maxRequests) {
        res.set('Retry-After', String(resetInSeconds));
        return res.status(429).json({
          error: 'Too many requests. Please slow down and try again shortly.',
          retryAfter: resetInSeconds
        });
      }

      next();
    } catch {
      // Fail open if rate limiter store unexpectedly errors
      next();
    }
  };
}

module.exports = {
  createRateLimiter,
  getClientIp
};
