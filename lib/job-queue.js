const crypto = require('crypto');
const cache = require('../cache');

const QUEUE_LIST_KEY = 'ac:jobs:queue';
const JOB_TTL_SECONDS = 86400;

const memoryQueue = [];
const handlers = new Map();
let workerTimer = null;
let processing = false;

function jobKey(id) {
  return `ac:jobs:item:${id}`;
}

function registerHandler(type, handlerFn) {
  if (typeof type !== 'string' || typeof handlerFn !== 'function') {
    throw new Error('Job handler requires a type string and function.');
  }
  handlers.set(type, handlerFn);
}

async function saveJob(job) {
  await cache.set(jobKey(job.id), job, JOB_TTL_SECONDS);
}

async function getJob(id) {
  if (typeof id !== 'string' || !/^[a-zA-Z0-9_-]{8,64}$/.test(id)) return null;
  const res = await cache.get(jobKey(id));
  return res.hit ? res.value : null;
}

/**
 * Enqueue heavy work asynchronously onto the Redis-backed job queue
 * (falls back to an in-process queue when Redis is not connected).
 */
async function enqueue(type, payload = {}, meta = {}) {
  if (!handlers.has(type)) {
    throw new Error(`Unknown job type: ${type}`);
  }
  const job = {
    id: crypto.randomBytes(12).toString('hex'),
    type,
    payload,
    requestedBy: meta.requestedBy || 'system',
    status: 'queued',
    attempts: 0,
    maxAttempts: Math.max(1, Number(meta.maxAttempts) || 3),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    result: null,
    error: null
  };

  await saveJob(job);

  const client = await cache.getClient();
  if (client) {
    try {
      await client.rPush(QUEUE_LIST_KEY, job.id);
      return job;
    } catch {
      // Fall through to memory queue if Redis push fails
    }
  }

  memoryQueue.push(job.id);
  return job;
}

async function popNextJobId() {
  const client = await cache.getClient();
  if (client) {
    try {
      const id = await client.lPop(QUEUE_LIST_KEY);
      if (id) return id;
    } catch {
      // Fallback to memoryQueue
    }
  }
  return memoryQueue.length ? memoryQueue.shift() : null;
}

async function processNext() {
  if (processing) return null;
  const id = await popNextJobId();
  if (!id) return null;

  processing = true;
  try {
    const job = await getJob(id);
    if (!job) return null;

    const handler = handlers.get(job.type);
    if (!handler) {
      job.status = 'failed';
      job.error = `No handler registered for ${job.type}`;
      job.updatedAt = new Date().toISOString();
      await saveJob(job);
      return job;
    }

    job.status = 'processing';
    job.attempts += 1;
    job.updatedAt = new Date().toISOString();
    await saveJob(job);

    try {
      const result = await handler(job.payload, job);
      job.status = 'completed';
      job.result = result ?? { ok: true };
      job.error = null;
      job.completedAt = new Date().toISOString();
      job.updatedAt = job.completedAt;
      await saveJob(job);
      return job;
    } catch (err) {
      job.error = err?.message || 'Job execution failed';
      job.updatedAt = new Date().toISOString();
      if (job.attempts < job.maxAttempts) {
        job.status = 'queued';
        await saveJob(job);
        const client = await cache.getClient();
        if (client) {
          try { await client.rPush(QUEUE_LIST_KEY, job.id); } catch { memoryQueue.push(job.id); }
        } else {
          memoryQueue.push(job.id);
        }
      } else {
        job.status = 'failed';
        await saveJob(job);
      }
      return job;
    }
  } finally {
    processing = false;
  }
}

async function getStats() {
  let queued = memoryQueue.length;
  const client = await cache.getClient();
  if (client) {
    try {
      queued = await client.lLen(QUEUE_LIST_KEY);
    } catch {}
  }
  return {
    queued,
    processing,
    registeredHandlers: Array.from(handlers.keys())
  };
}

function startWorkerLoop(intervalMs = 500) {
  if (workerTimer) return;
  workerTimer = setInterval(() => {
    processNext().catch(err => console.error('Worker job error:', err.message));
  }, Math.max(100, Number(intervalMs) || 500));
  if (typeof workerTimer.unref === 'function') workerTimer.unref();
}

function stopWorkerLoop() {
  if (workerTimer) {
    clearInterval(workerTimer);
    workerTimer = null;
  }
}

module.exports = {
  registerHandler,
  enqueue,
  getJob,
  processNext,
  getStats,
  startWorkerLoop,
  stopWorkerLoop
};
