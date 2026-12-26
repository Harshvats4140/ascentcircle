const { createParameterizedQuery } = require('./sql-guard');

let PgPool = null;
try {
  ({ Pool: PgPool } = require('pg'));
} catch {
  PgPool = null;
}

let pool = null;

function getDatabaseUrl(env = process.env) {
  const raw = env.DATABASE_POOL_URL || env.DATABASE_URL || '';
  return typeof raw === 'string' && raw.trim() ? raw.trim() : '';
}

function getPoolConfig(env = process.env) {
  const connectionString = getDatabaseUrl(env);
  if (!connectionString) return null;

  const isLocal = /localhost|127\.0\.0\.1/i.test(connectionString);
  return {
    connectionString,
    max: Math.max(2, Number(env.PG_POOL_MAX) || 20),
    min: Math.max(0, Number(env.PG_POOL_MIN) || 2),
    idleTimeoutMillis: Math.max(5000, Number(env.PG_IDLE_TIMEOUT_MS) || 30000),
    connectionTimeoutMillis: Math.max(1000, Number(env.PG_CONNECT_TIMEOUT_MS || env.PG_CONNECTION_TIMEOUT_MS) || 5000),
    statement_timeout: Math.max(1000, Number(env.PG_STATEMENT_TIMEOUT_MS) || 10000),
    ssl: isLocal ? false : { rejectUnauthorized: env.PG_SSL_REJECT_UNAUTHORIZED === 'true' }
  };
}

function getPool() {
  if (pool) return pool;
  const config = getPoolConfig();
  if (!config || !PgPool) return null;

  pool = new PgPool(config);
  pool.on('error', err => {
    console.warn(`PostgreSQL pool idle client error: ${err.message}`);
  });
  return pool;
}

/**
 * Execute a strictly parameterized SQL query through the shared connection pool.
 */
async function query(text, values = []) {
  const activePool = getPool();
  if (!activePool) {
    throw new Error('PostgreSQL connection pool is not configured (set DATABASE_URL or DATABASE_POOL_URL).');
  }
  const stmt = createParameterizedQuery(text, values);
  return activePool.query(stmt.text, stmt.values);
}

function getPoolStats() {
  const configured = Boolean(getDatabaseUrl());
  const config = getPoolConfig();
  return {
    configured,
    driverAvailable: Boolean(PgPool),
    initialized: Boolean(pool),
    max: config ? config.max : Number(process.env.PG_POOL_MAX) || 20,
    totalCount: pool ? pool.totalCount : 0,
    idleCount: pool ? pool.idleCount : 0,
    waitingCount: pool ? pool.waitingCount : 0
  };
}

async function closePool() {
  if (!pool) return;
  const active = pool;
  pool = null;
  await active.end();
}

module.exports = {
  getPool,
  getPoolConfig,
  query,
  getPoolStats,
  closePool
};
