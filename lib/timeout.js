/**
 * Express API timeout middleware with AbortController propagation.
 * Responds with 504 Gateway Timeout if a handler exceeds its deadline.
 */
function createApiTimeoutMiddleware(options = {}) {
  const defaultTimeoutMs = Math.max(100, Number(options.timeoutMs) || Number(process.env.API_TIMEOUT_MS) || 15000);
  const routeOverrides = options.routeOverrides || {};

  return function apiTimeoutMiddleware(req, res, next) {
    const fullPath = `${req.baseUrl || ''}${req.path || ''}`;
    const timeoutMs = Number(routeOverrides[fullPath]) || defaultTimeoutMs;
    const controller = new AbortController();

    req.abortController = controller;
    req.abortSignal = controller.signal;
    req.timedOut = false;
    res.set('X-Timeout-Ms', String(timeoutMs));

    const timer = setTimeout(() => {
      req.timedOut = true;
      controller.abort(new Error(`API request exceeded ${timeoutMs}ms timeout`));
      if (!res.headersSent && !res.writableEnded) {
        res.status(504).json({
          error: 'Request timed out.',
          timeoutMs
        });
      }
    }, timeoutMs);

    if (typeof timer.unref === 'function') timer.unref();

    const cleanup = () => clearTimeout(timer);
    res.on('finish', cleanup);
    res.on('close', cleanup);

    next();
  };
}

module.exports = {
  createApiTimeoutMiddleware
};
