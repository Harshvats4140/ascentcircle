const crypto = require('crypto');
const { AsyncLocalStorage } = require('async_hooks');

const TRACEPARENT_RE = /^([0-9a-f]{2})-([0-9a-f]{32})-([0-9a-f]{16})-([0-9a-f]{2})$/i;
const MAX_RETAINED_SPANS = 100;

const traceStorage = new AsyncLocalStorage();
const recentSpans = [];
const exportQueue = [];

function randomHex(bytes) {
  return crypto.randomBytes(bytes).toString('hex');
}

function parseTraceparent(header) {
  if (typeof header !== 'string') return null;
  const match = header.trim().match(TRACEPARENT_RE);
  if (!match) return null;
  const [, version, traceId, parentSpanId, flags] = match;
  if (/^0+$/.test(traceId) || /^0+$/.test(parentSpanId)) return null;
  return {
    version: version.toLowerCase(),
    traceId: traceId.toLowerCase(),
    parentSpanId: parentSpanId.toLowerCase(),
    traceFlags: flags.toLowerCase()
  };
}

function formatTraceparent(traceId, spanId, traceFlags = '01') {
  return `00-${traceId}-${spanId}-${traceFlags}`;
}

function getActiveContext() {
  return traceStorage.getStore() || null;
}

function toOtlpAttributes(attrs) {
  return Object.entries(attrs || {})
    .filter(([, v]) => v !== undefined && v !== null)
    .map(([key, value]) => {
      if (typeof value === 'number' && Number.isInteger(value)) {
        return { key, value: { intValue: String(value) } };
      }
      if (typeof value === 'number') {
        return { key, value: { doubleValue: value } };
      }
      if (typeof value === 'boolean') {
        return { key, value: { boolValue: value } };
      }
      return { key, value: { stringValue: String(value) } };
    });
}

function recordCompletedSpan(span) {
  recentSpans.push(span);
  if (recentSpans.length > MAX_RETAINED_SPANS) {
    recentSpans.shift();
  }
  if (process.env.OTEL_EXPORTER_OTLP_ENDPOINT) {
    exportQueue.push(span);
    if (exportQueue.length >= 20) {
      flushOtlpSpans().catch(() => {});
    }
  }
}

async function flushOtlpSpans() {
  const endpoint = (process.env.OTEL_EXPORTER_OTLP_ENDPOINT || '').trim();
  if (!endpoint || !exportQueue.length) return 0;

  const batch = exportQueue.splice(0, exportQueue.length);
  const serviceName = process.env.OTEL_SERVICE_NAME || 'the-ascent-circle';
  const payload = {
    resourceSpans: [
      {
        resource: {
          attributes: toOtlpAttributes({
            'service.name': serviceName,
            'service.version': '1.0.0'
          })
        },
        scopeSpans: [
          {
            scope: { name: 'ascent-circle-otel', version: '1.0.0' },
            spans: batch.map(s => ({
              traceId: s.traceId,
              spanId: s.spanId,
              parentSpanId: s.parentSpanId || undefined,
              name: s.name,
              kind: s.kind,
              startTimeUnixNano: String(s.startTimeUnixNano),
              endTimeUnixNano: String(s.endTimeUnixNano),
              attributes: toOtlpAttributes(s.attributes),
              status: s.status
            }))
          }
        ]
      }
    ]
  };

  const url = endpoint.endsWith('/v1/traces') ? endpoint : `${endpoint.replace(/\/+$/, '')}/v1/traces`;
  const headers = { 'Content-Type': 'application/json' };
  if (process.env.OTEL_EXPORTER_OTLP_HEADERS) {
    for (const pair of process.env.OTEL_EXPORTER_OTLP_HEADERS.split(',')) {
      const idx = pair.indexOf('=');
      if (idx > 0) headers[pair.slice(0, idx).trim()] = pair.slice(idx + 1).trim();
    }
  }

  try {
    await fetch(url, {
      method: 'POST',
      signal: AbortSignal.timeout(4000),
      headers,
      body: JSON.stringify(payload)
    });
    return batch.length;
  } catch {
    return 0;
  }
}

function startSpan(name, attributes = {}, options = {}) {
  const parent = getActiveContext();
  const traceId = options.traceId || parent?.traceId || randomHex(16);
  const parentSpanId = options.parentSpanId !== undefined ? options.parentSpanId : (parent?.spanId || null);
  const spanId = randomHex(8);
  const startWallMs = Date.now();
  const startHr = process.hrtime.bigint();
  const startTimeUnixNano = BigInt(startWallMs) * 1000000n;
  let ended = false;

  const spanRecord = {
    traceId,
    spanId,
    parentSpanId,
    name,
    kind: options.kind || 1, // 1=INTERNAL, 2=SERVER, 3=CLIENT
    startTimeUnixNano,
    endTimeUnixNano: startTimeUnixNano,
    durationMs: 0,
    attributes: { ...attributes },
    status: { code: 1 } // 1=OK, 2=ERROR
  };

  return {
    traceId,
    spanId,
    parentSpanId,
    setAttribute(key, value) {
      spanRecord.attributes[key] = value;
    },
    recordException(err) {
      spanRecord.status = { code: 2, message: err?.message || 'Error' };
      spanRecord.attributes['error.type'] = err?.name || 'Error';
      spanRecord.attributes['error.message'] = err?.message || String(err);
    },
    end(statusCode) {
      if (ended) return spanRecord;
      ended = true;
      const elapsedNs = process.hrtime.bigint() - startHr;
      spanRecord.endTimeUnixNano = startTimeUnixNano + elapsedNs;
      spanRecord.durationMs = Number(elapsedNs) / 1e6;
      if (typeof statusCode === 'number' && statusCode >= 500) {
        spanRecord.status = { code: 2, message: `HTTP ${statusCode}` };
      }
      recordCompletedSpan(spanRecord);
      return spanRecord;
    }
  };
}

async function withSpan(name, attributes, fn) {
  const span = startSpan(name, attributes);
  const ctx = { traceId: span.traceId, spanId: span.spanId, parentSpanId: span.parentSpanId };
  return traceStorage.run(ctx, async () => {
    try {
      const res = await fn(span);
      span.end();
      return res;
    } catch (err) {
      span.recordException(err);
      span.end();
      throw err;
    }
  });
}

function createTracingMiddleware() {
  return function otelTracingMiddleware(req, res, next) {
    const incoming = parseTraceparent(req.headers.traceparent);
    const traceId = incoming ? incoming.traceId : randomHex(16);
    const parentSpanId = incoming ? incoming.parentSpanId : null;
    const traceFlags = incoming ? incoming.traceFlags : '01';

    const span = startSpan(`${req.method} ${req.path}`, {
      'http.method': req.method,
      'http.target': req.originalUrl || req.url,
      'net.peer.ip': String(req.ip || req.socket?.remoteAddress || '').replace(/^::ffff:/, '')
    }, { traceId, parentSpanId, kind: 2 });

    req.trace = { traceId: span.traceId, spanId: span.spanId, parentSpanId: span.parentSpanId };
    res.set({
      'traceparent': formatTraceparent(span.traceId, span.spanId, traceFlags),
      'X-Trace-Id': span.traceId
    });

    res.on('finish', () => {
      span.setAttribute('http.status_code', res.statusCode);
      if (req.route?.path) {
        span.setAttribute('http.route', `${req.baseUrl || ''}${req.route.path}`);
      }
      span.end(res.statusCode);
    });

    traceStorage.run(req.trace, () => next());
  };
}

function getRecentSpans(limit = 50) {
  const n = Math.max(1, Math.min(MAX_RETAINED_SPANS, Number(limit) || 50));
  return recentSpans.slice(-n).map(s => ({
    traceId: s.traceId,
    spanId: s.spanId,
    parentSpanId: s.parentSpanId,
    name: s.name,
    kind: s.kind,
    durationMs: Number(s.durationMs.toFixed(2)),
    attributes: s.attributes,
    status: s.status
  }));
}

module.exports = {
  parseTraceparent,
  formatTraceparent,
  getActiveContext,
  startSpan,
  withSpan,
  createTracingMiddleware,
  getRecentSpans,
  flushOtlpSpans
};
