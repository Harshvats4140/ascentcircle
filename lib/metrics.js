const MAX_WINDOW_SAMPLES = 1000;

function percentile(sortedValues, p) {
  if (!sortedValues.length) return 0;
  const rank = Math.ceil((p / 100) * sortedValues.length) - 1;
  const idx = Math.max(0, Math.min(sortedValues.length - 1, rank));
  return Number(sortedValues[idx].toFixed(2));
}

function summarizeSamples(samples) {
  if (!samples.length) {
    return { count: 0, minMs: 0, avgMs: 0, p50Ms: 0, p95Ms: 0, p99Ms: 0, maxMs: 0 };
  }
  const sorted = samples.slice().sort((a, b) => a - b);
  const sum = sorted.reduce((acc, v) => acc + v, 0);
  return {
    count: sorted.length,
    minMs: Number(sorted[0].toFixed(2)),
    avgMs: Number((sum / sorted.length).toFixed(2)),
    p50Ms: percentile(sorted, 50),
    p95Ms: percentile(sorted, 95),
    p99Ms: percentile(sorted, 99),
    maxMs: Number(sorted[sorted.length - 1].toFixed(2))
  };
}

function createLatencyMonitor(options = {}) {
  const maxSamples = Math.max(50, Number(options.maxSamples) || MAX_WINDOW_SAMPLES);
  const p95SloMs = Math.max(10, Number(options.p95SloMs) || Number(process.env.P95_LATENCY_SLO_MS) || 500);

  const globalSamples = [];
  const routeSamples = new Map();
  let totalRequests = 0;
  let total4xx = 0;
  let total5xx = 0;

  function record(routeKey, statusCode, durationMs) {
    totalRequests += 1;
    if (statusCode >= 500) total5xx += 1;
    else if (statusCode >= 400) total4xx += 1;

    globalSamples.push(durationMs);
    if (globalSamples.length > maxSamples) globalSamples.shift();

    if (!routeSamples.has(routeKey)) routeSamples.set(routeKey, []);
    const bucket = routeSamples.get(routeKey);
    bucket.push(durationMs);
    if (bucket.length > 250) bucket.shift();
  }

  function middleware(req, res, next) {
    const startNs = process.hrtime.bigint();
    const origWriteHead = res.writeHead.bind(res);
    let recordedTimingHeader = false;

    res.writeHead = function wrappedWriteHead(...args) {
      if (!recordedTimingHeader && !res.headersSent) {
        recordedTimingHeader = true;
        const durMs = (Number(process.hrtime.bigint() - startNs) / 1e6).toFixed(2);
        res.setHeader('Server-Timing', `app;dur=${durMs}`);
      }
      return origWriteHead(...args);
    };

    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - startNs) / 1e6;
      const routePath = req.route?.path ? `${req.baseUrl || ''}${req.route.path}` : (req.path || '/');
      const routeKey = `${req.method} ${routePath}`;
      record(routeKey, res.statusCode, durationMs);
    });

    next();
  }

  function getSnapshot() {
    const summary = summarizeSamples(globalSamples);
    const errorRate = totalRequests > 0 ? Number(((total5xx / totalRequests) * 100).toFixed(2)) : 0;
    const byRoute = {};
    for (const [key, list] of routeSamples.entries()) {
      byRoute[key] = summarizeSamples(list);
    }
    return {
      totalRequests,
      total4xx,
      total5xx,
      errorRatePercent: errorRate,
      p95SloMs,
      sloBreached: summary.count > 0 && summary.p95Ms > p95SloMs,
      latency: summary,
      byRoute
    };
  }

  function toPrometheusText() {
    const snap = getSnapshot();
    const lines = [
      '# HELP http_api_requests_total Total number of API HTTP requests processed',
      '# TYPE http_api_requests_total counter',
      `http_api_requests_total ${snap.totalRequests}`,
      '# HELP http_api_errors_total Total number of 5xx API errors',
      '# TYPE http_api_errors_total counter',
      `http_api_errors_total ${snap.total5xx}`,
      '# HELP http_api_request_duration_ms API request latency quantiles in milliseconds',
      '# TYPE http_api_request_duration_ms summary',
      `http_api_request_duration_ms{quantile="0.5"} ${snap.latency.p50Ms}`,
      `http_api_request_duration_ms{quantile="0.95"} ${snap.latency.p95Ms}`,
      `http_api_request_duration_ms{quantile="0.99"} ${snap.latency.p99Ms}`,
      `http_api_request_duration_ms_count ${snap.latency.count}`,
      '# HELP http_api_p95_slo_breached Whether current p95 latency exceeds configured SLO (1=yes, 0=no)',
      '# TYPE http_api_p95_slo_breached gauge',
      `http_api_p95_slo_breached ${snap.sloBreached ? 1 : 0}`
    ];
    return lines.join('\n') + '\n';
  }

  function reset() {
    globalSamples.length = 0;
    routeSamples.clear();
    totalRequests = 0;
    total4xx = 0;
    total5xx = 0;
  }

  return {
    middleware,
    record,
    getSnapshot,
    toPrometheusText,
    reset
  };
}

module.exports = {
  percentile,
  summarizeSamples,
  createLatencyMonitor
};
