const crypto = require('crypto');

let createRedisClient = null;
try {
  ({ createClient: createRedisClient } = require('redis'));
} catch {
  createRedisClient = null;
}

const MAX_MEMORY_ENTRIES = 250;
const memoryStore = new Map();

let redisClient = null;
let redisReady = false;
let redisConnecting = null;
let loggedFallback = false;

function getRedisUrl() {
  if (process.env.REDIS_URL && process.env.REDIS_URL.trim()) {
    return process.env.REDIS_URL.trim();
  }
  if (process.env.REDIS_ENABLED === 'true') {
    return 'redis://127.0.0.1:6379';
  }
  return '';
}

function pruneMemoryStore() {
  const now = Date.now();
  for (const [key, entry] of memoryStore.entries()) {
    if (entry.expiresAt <= now) memoryStore.delete(key);
  }
  while (memoryStore.size > MAX_MEMORY_ENTRIES) {
    const oldestKey = memoryStore.keys().next().value;
    if (oldestKey === undefined) break;
    memoryStore.delete(oldestKey);
  }
}

async function ensureRedis() {
  const url = getRedisUrl();
  if (!url || !createRedisClient) return null;
  if (redisReady && redisClient) return redisClient;
  if (redisConnecting) return redisConnecting;

  redisConnecting = (async () => {
    try {
      const client = createRedisClient({
        url,
        socket: {
          connectTimeout: Number(process.env.REDIS_CONNECT_TIMEOUT_MS) || 1500,
          reconnectStrategy: retries => (retries > 3 ? false : Math.min(retries * 200, 1000))
        }
      });

      client.on('ready', () => {
        redisReady = true;
        loggedFallback = false;
      });
      client.on('end', () => {
        redisReady = false;
      });
      client.on('error', err => {
        redisReady = false;
        if (!loggedFallback) {
          loggedFallback = true;
          console.warn(`Redis unavailable (${err.message}); using in-memory cache fallback.`);
        }
      });

      await client.connect();
      redisClient = client;
      redisReady = true;
      return client;
    } catch (err) {
      redisReady = false;
      if (!loggedFallback) {
        loggedFallback = true;
        console.warn(`Redis connection skipped (${err.message}); using in-memory cache fallback.`);
      }
      return null;
    } finally {
      redisConnecting = null;
    }
  })();

  return redisConnecting;
}

function hashKey(prefix, raw) {
  const digest = crypto.createHash('sha256').update(String(raw)).digest('hex').slice(0, 24);
  return `${prefix}:${digest}`;
}

async function get(key) {
  const client = await ensureRedis();
  if (client && redisReady) {
    try {
      const raw = await client.get(key);
      if (raw !== null) {
        return { hit: true, value: JSON.parse(raw), backend: 'redis' };
      }
      return { hit: false, value: null, backend: 'redis' };
    } catch {
      redisReady = false;
    }
  }

  pruneMemoryStore();
  const entry = memoryStore.get(key);
  if (entry && entry.expiresAt > Date.now()) {
    return { hit: true, value: entry.value, backend: 'memory' };
  }
  return { hit: false, value: null, backend: 'memory' };
}

async function set(key, value, ttlSeconds = 300) {
  const ttl = Math.max(1, Number(ttlSeconds) || 300);
  const client = await ensureRedis();
  if (client && redisReady) {
    try {
      await client.set(key, JSON.stringify(value), { EX: ttl });
      return 'redis';
    } catch {
      redisReady = false;
    }
  }

  pruneMemoryStore();
  memoryStore.set(key, {
    value,
    expiresAt: Date.now() + ttl * 1000
  });
  return 'memory';
}

async function del(key) {
  memoryStore.delete(key);
  const client = await ensureRedis();
  if (client && redisReady) {
    try {
      await client.del(key);
    } catch {
      redisReady = false;
    }
  }
}

async function getClient() {
  const client = await ensureRedis();
  return client && redisReady ? client : null;
}

async function incrWithTtl(key, windowSeconds = 60) {
  const ttl = Math.max(1, Number(windowSeconds) || 60);
  const client = await ensureRedis();
  if (client && redisReady) {
    try {
      const count = await client.incr(key);
      if (count === 1) await client.expire(key, ttl);
      const remainingTtl = await client.ttl(key);
      return { count, resetInSeconds: remainingTtl > 0 ? remainingTtl : ttl, backend: 'redis' };
    } catch {
      redisReady = false;
    }
  }

  pruneMemoryStore();
  const now = Date.now();
  const existing = memoryStore.get(key);
  if (existing && existing.expiresAt > now) {
    existing.value = (Number(existing.value) || 0) + 1;
    return {
      count: existing.value,
      resetInSeconds: Math.max(1, Math.ceil((existing.expiresAt - now) / 1000)),
      backend: 'memory'
    };
  }
  const expiresAt = now + ttl * 1000;
  memoryStore.set(key, { value: 1, expiresAt });
  return { count: 1, resetInSeconds: ttl, backend: 'memory' };
}

function status() {
  pruneMemoryStore();
  const configured = Boolean(getRedisUrl());
  return {
    configured,
    connected: Boolean(redisReady && redisClient),
    backend: redisReady && redisClient ? 'redis' : 'memory',
    memoryEntries: memoryStore.size
  };
}

async function close() {
  memoryStore.clear();
  if (redisClient) {
    const client = redisClient;
    redisClient = null;
    redisReady = false;
    try {
      await client.quit();
    } catch {
      try { client.disconnect(); } catch {}
    }
  }
}

module.exports = {
  get,
  set,
  del,
  getClient,
  incrWithTtl,
  hashKey,
  status,
  close
};
