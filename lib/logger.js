const LEVELS = Object.freeze({
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
  silent: 100
});

const SENSITIVE_KEY_RE = /(pass(word)?|secret|token|authorization|cookie|api[-_]?key|private[-_]?key|service[-_]?role)/i;

function redact(value, depth = 0) {
  if (depth > 5 || value === null || value === undefined) return value;
  if (typeof value !== 'object') return value;
  if (value instanceof Error) {
    return { name: value.name, message: value.message };
  }
  if (Array.isArray(value)) {
    return value.map(item => redact(item, depth + 1));
  }
  const clean = {};
  for (const [k, v] of Object.entries(value)) {
    clean[k] = SENSITIVE_KEY_RE.test(k) ? '[REDACTED]' : redact(v, depth + 1);
  }
  return clean;
}

function getMinLevel() {
  const configured = String(process.env.LOG_LEVEL || (process.env.NODE_ENV === 'test' ? 'silent' : 'info')).toLowerCase();
  return LEVELS[configured] ?? LEVELS.info;
}

function createLogger(options = {}) {
  const service = options.service || 'the-ascent-circle';
  const sink = typeof options.sink === 'function'
    ? options.sink
    : (line, level) => {
        if (level === 'error') process.stderr.write(line + '\n');
        else process.stdout.write(line + '\n');
      };
  const getTraceContext = typeof options.getTraceContext === 'function' ? options.getTraceContext : () => null;

  function emit(level, msg, meta = {}) {
    const levelNum = LEVELS[level] ?? LEVELS.info;
    const minLevel = options.level ? (LEVELS[options.level] ?? LEVELS.info) : getMinLevel();
    if (levelNum < minLevel) return null;

    const trace = getTraceContext();
    const record = {
      timestamp: new Date().toISOString(),
      level,
      service,
      pid: process.pid,
      msg: String(msg),
      ...(trace && trace.traceId ? { traceId: trace.traceId, spanId: trace.spanId } : {}),
      ...redact(meta)
    };
    const serialized = JSON.stringify(record);
    sink(serialized, level);
    return record;
  }

  return {
    debug: (msg, meta) => emit('debug', msg, meta),
    info: (msg, meta) => emit('info', msg, meta),
    warn: (msg, meta) => emit('warn', msg, meta),
    error: (msg, meta) => emit('error', msg, meta),
    redact
  };
}

function createRequestLogger(logger) {
  return function structuredRequestLogger(req, res, next) {
    const startNs = process.hrtime.bigint();
    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
      const level = res.statusCode >= 500 ? 'error' : res.statusCode >= 400 ? 'warn' : 'info';
      logger[level]('http_request', {
        method: req.method,
        path: req.originalUrl || req.url,
        statusCode: res.statusCode,
        durationMs: Number(durationMs.toFixed(2)),
        ip: String(req.ip || req.socket?.remoteAddress || '').replace(/^::ffff:/, ''),
        role: req.auth?.role || 'guest',
        cache: res.getHeader('X-Cache') || undefined
      });
    });
    next();
  };
}

module.exports = {
  LEVELS,
  redact,
  createLogger,
  createRequestLogger
};
