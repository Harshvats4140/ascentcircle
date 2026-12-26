const express = require('express');
const path = require('path');
const fs = require('fs');
require('dotenv').config();
const cache = require('./cache');
const { createCompressionMiddleware } = require('./compression');
const { verifyPassword, getServerSecret } = require('./lib/security');
const {
  SESSION_COOKIE_NAME,
  signSessionToken,
  setSecureCookie,
  clearSecureCookie,
  shouldUseSecureCookie
} = require('./lib/cookies');
const {
  authenticateRequest,
  requireRole,
  requirePermission
} = require('./lib/rbac');
const { sqlInjectionGuard } = require('./lib/sql-guard');
const { createRateLimiter } = require('./lib/rate-limiter');
const { CircuitBreaker, CircuitOpenError } = require('./lib/circuit-breaker');
const { createIdempotencyMiddleware } = require('./lib/idempotency');
const jobQueue = require('./lib/job-queue');
const { scanPublicMedia, registerDefaultJobs } = require('./lib/jobs');
const { createLogger, createRequestLogger } = require('./lib/logger');
const {
  createTracingMiddleware,
  getActiveContext,
  withSpan,
  getRecentSpans,
  flushOtlpSpans
} = require('./lib/tracing');
const { createApiTimeoutMiddleware } = require('./lib/timeout');
const { createLatencyMonitor } = require('./lib/metrics');
const { createSingleflight } = require('./lib/singleflight');
const dbPool = require('./lib/db-pool');
const {
  validateAuraPayload,
  validateAuthSessionPayload,
  validateJobPayload,
  validateMediaQuery
} = require('./lib/validator');

// Using dynamic node-fetch import for stability
const fetch = (...args) => import('node-fetch').then(({ default: fetch }) => fetch(...args));

const app = express();
const singleflight = createSingleflight();
const PORT = process.env.PORT || 3000;
const REDIS_MEDIA_TTL = Number(process.env.REDIS_MEDIA_TTL) || 300;
const REDIS_AURA_TTL = Number(process.env.REDIS_AURA_TTL) || 1800;
const DEFAULT_MEDIA_LIMIT = 50;
const MAX_MEDIA_LIMIT = 200;

const publicDir = path.join(__dirname, 'public');
const imageAssetsDir = path.join(publicDir, 'assets', 'images');

// Structured JSON logger correlated with OpenTelemetry trace context
const logger = createLogger({
  service: process.env.OTEL_SERVICE_NAME || 'the-ascent-circle',
  getTraceContext: getActiveContext
});

// Real-time p50 / p95 / p99 API latency & error-rate monitor
const latencyMonitor = createLatencyMonitor({
  p95SloMs: Number(process.env.P95_LATENCY_SLO_MS) || 500
});

// Register heavy background jobs (media:reindex, cache:warmup)
registerDefaultJobs({ publicDir, mediaTtl: REDIS_MEDIA_TTL });

// Circuit breaker protecting upstream Groq AI calls against cascading failures
const auraCircuitBreaker = new CircuitBreaker({
  name: 'groq-aura-api',
  failureThreshold: Number(process.env.CIRCUIT_BREAKER_THRESHOLD) || 5,
  resetTimeoutMs: Number(process.env.CIRCUIT_BREAKER_RESET_MS) || 30000,
  halfOpenMaxProbes: 1
});

// Stateless behind Nginx / cloud load balancers
app.disable('x-powered-by');
app.set('trust proxy', 1);

// OpenTelemetry W3C distributed tracing + structured JSON request logging
app.use(createTracingMiddleware());
app.use(createRequestLogger(logger));

// Brotli + Gzip compression
app.use(createCompressionMiddleware({ threshold: 512, brotliQuality: 4 }));

// Hardened security headers
app.use((req, res, next) => {
  const headers = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'SAMEORIGIN',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    'Content-Security-Policy': "base-uri 'self'; frame-ancestors 'self'; object-src 'none'"
  };
  if (shouldUseSecureCookie(req)) {
    headers['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';
  }
  res.set(headers);
  if (req.path.startsWith('/api/')) res.set('Cache-Control', 'no-store');
  next();
});

app.use(express.json({ limit: '96kb' }));
app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Request too large.' });
  if (err.status === 400) return res.status(400).json({ error: 'Invalid request.' });
  next(err);
});

// Load-balancer health & readiness probes (stateless worker observability)
app.get('/healthz', (req, res) => {
  res.set('Cache-Control', 'no-store');
  res.json({
    status: 'ok',
    pid: process.pid,
    uptimeSeconds: Math.floor(process.uptime())
  });
});

app.get('/readyz', async (req, res) => {
  res.set('Cache-Control', 'no-store');
  const queueStats = await jobQueue.getStats();
  const metricsSnap = latencyMonitor.getSnapshot();
  res.json({
    status: 'ready',
    pid: process.pid,
    stateless: true,
    cache: cache.status(),
    dbPool: dbPool.getPoolStats(),
    circuitBreaker: auraCircuitBreaker.getStatus(),
    queue: queueStats,
    slo: {
      p50Ms: metricsSnap.latency.p50Ms,
      p95Ms: metricsSnap.latency.p95Ms,
      p99Ms: metricsSnap.latency.p99Ms,
      p95SloMs: metricsSnap.p95SloMs,
      errorRatePercent: metricsSnap.errorRatePercent,
      sloBreached: metricsSnap.sloBreached
    }
  });
});

// Keep non-site files, including team spreadsheets, out of static responses.
const publicTypes = new Set(['.html', '.js', '.css', '.json', '.svg', '.png', '.jpg', '.jpeg',
  '.gif', '.webp', '.avif', '.heic', '.ico', '.woff', '.woff2', '.webmanifest', '.txt', '.xml']);
app.use((req, res, next) => {
  let file;
  try { file = decodeURIComponent(req.path); } catch { return res.sendStatus(400); }
  const ext = path.extname(file).toLowerCase();
  if (ext && !publicTypes.has(ext)) return res.sendStatus(404);
  next();
});

// Transparently serve WebP twins for converted photo assets when available
app.use((req, res, next) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') return next();
  let reqPath;
  try { reqPath = decodeURIComponent(req.path); } catch { return next(); }
  if (!reqPath.startsWith('/assets/images/')) return next();
  const ext = path.extname(reqPath).toLowerCase();
  if (!['.jpg', '.jpeg', '.png'].includes(ext)) return next();
  if (path.basename(reqPath).toLowerCase() === 'ascentcirclelogo.png') return next();

  const resolvedOriginal = path.resolve(publicDir, reqPath.slice(1));
  if (!resolvedOriginal.startsWith(imageAssetsDir + path.sep)) return next();

  const webpPath = resolvedOriginal.slice(0, -ext.length) + '.webp';
  const acceptsWebp = /\bimage\/webp\b/i.test(req.headers.accept || '');
  if ((acceptsWebp || !fs.existsSync(resolvedOriginal)) && fs.existsSync(webpPath)) {
    res.set({
      'Vary': 'Accept',
      'Cache-Control': 'public, max-age=604800'
    });
    return res.sendFile(webpPath);
  }
  next();
});

// Serve static files from public directory
app.use(express.static(publicDir, {
  extensions: ['html', 'js', 'css', 'json', 'png', 'jpg', 'gif', 'svg', 'webp', 'woff', 'woff2'],
  setHeaders(res, filePath) {
    if (filePath.startsWith(imageAssetsDir + path.sep)) {
      res.setHeader('Cache-Control', 'public, max-age=604800');
    }
  }
}));

// Apply SQL injection guard, stateless RBAC authentication, and distributed rate limiting to /api/*
const apiLimiter = createRateLimiter({
  keyPrefix: 'ac:rl:api',
  windowSeconds: 60,
  max: Number(process.env.RATE_LIMIT_API_MAX) || 120
});
const auraLimiter = createRateLimiter({
  keyPrefix: 'ac:rl:aura',
  windowSeconds: 60,
  max: Number(process.env.RATE_LIMIT_AURA_MAX) || 20
});
const authLimiter = createRateLimiter({
  keyPrefix: 'ac:rl:auth',
  windowSeconds: 900,
  max: Number(process.env.RATE_LIMIT_AUTH_MAX) || 15
});
const idempotency = createIdempotencyMiddleware({ ttlSeconds: 86400 });

const apiTimeout = createApiTimeoutMiddleware({
  timeoutMs: Number(process.env.API_TIMEOUT_MS) || 15000,
  routeOverrides: {
    '/api/aura': Number(process.env.AURA_TIMEOUT_MS) || 28000
  }
});

app.use('/api', latencyMonitor.middleware, apiTimeout, sqlInjectionGuard, authenticateRequest, apiLimiter);

// Public non-secret server capability flags (API keys remain strictly on the server)
app.get('/api/config', (req, res) => {
  res.json({
    auraEnabled: Boolean(getServerSecret('GROQ_API_KEY')),
    cacheBackend: cache.status().backend,
    features: {
      brotli: true,
      pagination: true,
      rbac: true,
      rateLimiting: true,
      circuitBreaker: true,
      idempotency: true,
      jobQueue: true,
      tracing: true,
      p95Monitoring: true
    }
  });
});

app.get('/api/metrics', requireRole('admin'), (req, res) => {
  res.json(latencyMonitor.getSnapshot());
});

app.get('/api/metrics/prometheus', requireRole('admin'), (req, res) => {
  res.type('text/plain; version=0.0.4; charset=utf-8').send(latencyMonitor.toPrometheusText());
});

app.get('/api/metrics/traces', requireRole('admin'), (req, res) => {
  res.json({ spans: getRecentSpans(req.query.limit || 50) });
});

app.get('/api/cache/status', (req, res) => {
  res.json(cache.status());
});

// ── STATELESS AUTH & SECURE COOKIE ENDPOINTS ────────────────────────────
app.get('/api/auth/me', (req, res) => {
  res.json({
    authenticated: req.auth.authenticated,
    sub: req.auth.sub,
    role: req.auth.role,
    permissions: req.auth.permissions
  });
});

app.post('/api/auth/session', authLimiter, async (req, res) => {
  if (!req.is('application/json')) return res.status(415).json({ error: 'JSON required.' });
  const adminEmail = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const adminHash = getServerSecret('ADMIN_PASSWORD_HASH');

  if (!adminEmail || !adminHash) {
    return res.status(503).json({ error: 'Server password login is not configured.' });
  }
  const checked = validateAuthSessionPayload(req.body);
  if (!checked.ok) {
    return res.status(400).json({ error: checked.errors[0], details: checked.errors });
  }
  const { email, password } = checked.data;

  const emailMatches = email === adminEmail;
  const passwordValid = await verifyPassword(password, adminHash);
  if (!emailMatches || !passwordValid) {
    return res.status(401).json({ error: 'Invalid credentials.' });
  }

  const token = signSessionToken({ sub: 'admin-root', email: adminEmail, role: 'admin' }, 86400);
  setSecureCookie(req, res, SESSION_COOKIE_NAME, token, { maxAge: 86400, sameSite: 'Lax' });
  res.json({ authenticated: true, role: 'admin' });
});

app.post('/api/auth/logout', (req, res) => {
  clearSecureCookie(req, res, SESSION_COOKIE_NAME);
  res.json({ authenticated: false });
});

// ── RBAC-PROTECTED ADMIN / OPERATIONS ENDPOINTS ─────────────────────────
app.post('/api/admin/cache/invalidate', requireRole('admin'), idempotency, async (req, res) => {
  await cache.del('ac:media:list');
  res.json({ invalidated: ['ac:media:list'] });
});

app.get('/api/circuit-breaker/status', requireRole('admin'), (req, res) => {
  res.json(auraCircuitBreaker.getStatus());
});

// ── ASYNC JOB QUEUE ENDPOINTS (RBAC + IDEMPOTENCY) ──────────────────────
app.post('/api/jobs', requirePermission('jobs:enqueue'), idempotency, async (req, res) => {
  if (!req.is('application/json')) return res.status(415).json({ error: 'JSON required.' });
  const checked = validateJobPayload(req.body);
  if (!checked.ok) {
    return res.status(400).json({ error: checked.errors[0], details: checked.errors });
  }
  const { type, payload } = checked.data;

  const job = await jobQueue.enqueue(type, payload, { requestedBy: req.auth.sub });
  res.status(202).json({ job });
});

app.get('/api/jobs/:id', requirePermission('jobs:inspect'), async (req, res) => {
  const job = await jobQueue.getJob(req.params.id);
  if (!job) return res.status(404).json({ error: 'Job not found.' });
  res.json({ job });
});

// Return paginated image assets for admin media pickers without exposing arbitrary files.
app.get('/api/media', async (req, res) => {
  const checkedQuery = validateMediaQuery(req.query, {
    defaultLimit: DEFAULT_MEDIA_LIMIT,
    maxLimit: MAX_MEDIA_LIMIT
  });
  if (!checkedQuery.ok) {
    return res.status(400).json({ error: checkedQuery.errors[0], details: checkedQuery.errors });
  }

  const cacheKey = 'ac:media:list';
  let allImages = null;
  let cacheStatus = 'MISS';
  let cacheBackend = 'memory';

  const cached = await cache.get(cacheKey);
  if (cached.hit && Array.isArray(cached.value)) {
    allImages = cached.value;
    cacheStatus = 'HIT';
    cacheBackend = cached.backend;
  } else {
    try {
      const sf = await singleflight.run(cacheKey, async () => {
        const scanned = await withSpan('media.scan_assets', { 'media.root': 'public/assets' }, () => scanPublicMedia(publicDir));
        const backend = await cache.set(cacheKey, scanned, REDIS_MEDIA_TTL);
        return { scanned, backend };
      });
      allImages = sf.value.scanned;
      cacheBackend = sf.value.backend;
      if (sf.coalesced) res.set('X-Coalesced', 'true');
    } catch (error) {
      logger.error('media_library_scan_failed', { error });
      return res.status(500).json({ error: 'Unable to load the media library.' });
    }
  }

  const { folder, search, page: requestedPage, limit } = checkedQuery.data;
  let filtered = allImages;
  if (folder) {
    const prefix = `/assets/images/${folder.toLowerCase()}/`;
    filtered = filtered.filter(img => img.toLowerCase().startsWith(prefix));
  }
  if (search) {
    filtered = filtered.filter(img => img.toLowerCase().includes(search));
  }

  const total = filtered.length;
  const totalPages = Math.max(1, Math.ceil(total / limit));
  const page = Math.min(requestedPage, totalPages);
  const offset = (page - 1) * limit;
  const paginatedImages = filtered.slice(offset, offset + limit);

  res.set({
    'X-Cache': cacheStatus,
    'X-Cache-Backend': cacheBackend,
    'X-Total-Count': String(total),
    'X-Page': String(page),
    'X-Per-Page': String(limit),
    'X-Total-Pages': String(totalPages)
  });

  res.json({
    images: paginatedImages,
    pagination: {
      page,
      limit,
      total,
      totalPages,
      hasNext: page < totalPages,
      hasPrev: page > 1,
      nextPage: page < totalPages ? page + 1 : null,
      prevPage: page > 1 ? page - 1 : null
    }
  });
});

// Aura AI Smart Guide endpoint powered by Groq API (Rate Limited + Idempotent + Circuit Breaker + Cached)
app.post('/api/aura', auraLimiter, idempotency, async (req, res) => {
  if (!req.is('application/json')) return res.status(415).json({ error: 'JSON required.' });
  const checked = validateAuraPayload(req.body);
  if (!checked.ok) {
    return res.status(400).json({ error: 'Invalid message or conversation history.', details: checked.errors });
  }
  const { message, history } = checked.data;
  const apiKey = getServerSecret('GROQ_API_KEY');

  if (!apiKey) {
    return res.status(503).json({ error: 'Aura is temporarily unavailable.' });
  }

  const isCacheable = history.length === 0;
  const auraCacheKey = isCacheable ? cache.hashKey('ac:aura', message.trim().toLowerCase()) : '';
  if (isCacheable) {
    const cachedReply = await cache.get(auraCacheKey);
    if (cachedReply.hit && cachedReply.value) {
      res.set({
        'X-Cache': 'HIT',
        'X-Cache-Backend': cachedReply.backend,
        'X-Circuit-State': auraCircuitBreaker.state
      });
      return res.json(cachedReply.value);
    }
  }

  try {
    const systemPrompt = `You are Aura, the brilliant, friendly, and ultra-knowledgeable AI Student Guide for "The Ascent Circle" platform. 
"The Ascent Circle" is a student-led ecosystem designed to bridge the gap between learning and doing.

Here is the platform details and structure you can guide users about:
- 📚 Notes Library (notes.html) — Has 150+ academic resources, past year papers, lab manuals, and handouts organized by Year and Subject. Students earn +10 points for sharing notes.
- 💬 Discussion Hub (forum.html) — Q&A forum where students ask academic questions, discuss subjects, and help each other.
- 🚀 Project Incubator (project.html) — A place to share project ideas, build teams, search for teammates, and collaborate.
- 📊 GPA Calculator (dashboard.html) — Seamless SGPA/CGPA tracker tailored for the CU grading system.
- 🏆 Wall of Fame (walloffame.html) — Gamified leaderboard showcasing top contributors and earners of Aura points (XP).
- 🗓️ Events Calendar (events.html) — Lists workshops, webinars, and hackathons.
- 👥 Team Page (team.html) — Meet the creators/owners (Harsh Vats, Brahamjeet, Atishay).
- 📞 Contact Page (contact.html) — Form for suggestions or reporting bugs.

Guidelines for your responses:
1. Always be extremely supportive, friendly, and speak with a highly professional yet conversational student-mentor tone.
2. Use formatting: structured bullet points, markdown bold text, and appropriate emojis to make responses readable and modern.
3. Keep your answers concise, accurate, and direct (do not write overly long essays).
4. Do not mention API keys, servers, or any backend technicalities. Just act as the living voice of Aura.`;

    const messages = [{ role: 'system', content: systemPrompt }];
    if (history && Array.isArray(history)) {
      history.forEach(item => {
        messages.push({ role: item.sender === 'bot' ? 'assistant' : 'user', content: item.text });
      });
    }
    messages.push({ role: 'user', content: message });

    const fetchGroq = () => withSpan('groq.chat_completions', { 'ai.model': 'llama-3.3-70b-versatile' }, () =>
      auraCircuitBreaker.execute(async () => {
        const timeoutSignal = AbortSignal.timeout(25000);
        const combinedSignal = req.abortSignal && typeof AbortSignal.any === 'function'
          ? AbortSignal.any([req.abortSignal, timeoutSignal])
          : timeoutSignal;
        const response = await fetch('https://api.groq.com/openai/v1/chat/completions', {
          method: 'POST',
          signal: combinedSignal,
          headers: {
            'Authorization': `Bearer ${apiKey}`,
            'Content-Type': 'application/json'
          },
          body: JSON.stringify({
            model: 'llama-3.3-70b-versatile',
            messages,
            temperature: 0.7,
            max_tokens: 800
          })
        });

        if (!response.ok) {
          throw new Error(`Upstream service returned ${response.status}`);
        }
        return response.json();
      })
    );

    let data;
    if (isCacheable) {
      const sf = await singleflight.run(auraCacheKey, fetchGroq);
      data = sf.value;
      if (sf.coalesced) res.set('X-Coalesced', 'true');
    } else {
      data = await fetchGroq();
    }

    const reply = data.choices[0].message.content;

    // Generate context-aware suggestions
    let suggestions = ['Show all features', 'Browse Notes', 'Join a Project'];
    const lowercaseReply = reply.toLowerCase();
    if (lowercaseReply.includes('note') || lowercaseReply.includes('study') || lowercaseReply.includes('paper')) {
      suggestions = ['Browse Notes', 'How to submit notes?', 'Earn points'];
    } else if (lowercaseReply.includes('project') || lowercaseReply.includes('team') || lowercaseReply.includes('incubator')) {
      suggestions = ['Post a project', 'Browse projects', 'Find teammates'];
    } else if (lowercaseReply.includes('gpa') || lowercaseReply.includes('score') || lowercaseReply.includes('calculator')) {
      suggestions = ['Go to Dashboard', 'GPA Calculator', 'Points system'];
    } else if (lowercaseReply.includes('forum') || lowercaseReply.includes('question') || lowercaseReply.includes('discuss')) {
      suggestions = ['Discussion Hub', 'Ask a question', 'Meet the Team'];
    } else if (lowercaseReply.includes('event') || lowercaseReply.includes('workshop') || lowercaseReply.includes('hackathon')) {
      suggestions = ['View latest events', 'Upcoming hackathons', 'Host an event'];
    }

    const payload = { response: reply, suggestions };
    if (isCacheable) {
      const backend = await cache.set(auraCacheKey, payload, REDIS_AURA_TTL);
      res.set({ 'X-Cache': 'MISS', 'X-Cache-Backend': backend });
    } else {
      res.set({ 'X-Cache': 'BYPASS', 'X-Cache-Backend': cache.status().backend });
    }
    res.set('X-Circuit-State', auraCircuitBreaker.state);
    res.json(payload);
  } catch (err) {
    if (err instanceof CircuitOpenError) {
      res.set({
        'X-Circuit-State': 'OPEN',
        'Retry-After': String(err.retryAfterSeconds)
      });
      return res.status(503).json({ error: 'Aura is temporarily unavailable. Please retry shortly.' });
    }
    res.set('X-Circuit-State', auraCircuitBreaker.state);
    res.status(err.name === 'AbortError' ? 504 : 502).json({ error: 'Aura is temporarily unavailable.' });
  }
});

// Unknown API and asset routes return 404 text/JSON; browser page navigations receive custom 404.html.
const notFoundPage = path.join(publicDir, '404.html');
app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ error: 'Not found' });
  }
  const ext = path.extname(req.path).toLowerCase();
  if (req.method === 'GET' && (!ext || ext === '.html') && req.accepts('html') && fs.existsSync(notFoundPage)) {
    return res.status(404).sendFile(notFoundPage);
  }
  res.status(404).type('text').send('Not found');
});

app.closeCache = async () => {
  jobQueue.stopWorkerLoop();
  await flushOtlpSpans();
  await dbPool.closePool();
  await cache.close();
};
app.dbPool = dbPool;
app.circuitBreaker = auraCircuitBreaker;
app.jobQueue = jobQueue;
app.latencyMonitor = latencyMonitor;
app.logger = logger;

module.exports = app;
if (require.main === module) {
  if (process.env.INLINE_JOB_WORKER === 'true') {
    jobQueue.startWorkerLoop(500);
  }
  const srv = app.listen(PORT, () => {
    console.log(`🚀 Stateless server worker (PID ${process.pid}) listening at http://localhost:${PORT}`);
  });
  const shutdown = async () => {
    await app.closeCache();
    srv.close(() => process.exit(0));
  };
  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
}
