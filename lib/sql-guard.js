const SAFE_IDENTIFIER_RE = /^[a-zA-Z_][a-zA-Z0-9_-]{0,63}$/;

// Patterns indicating raw SQL injection probes on structured query/route parameters
const SQLI_PATTERNS = [
  /(\bunion\b[\s\S]{0,20}\bselect\b)/i,
  /(\bselect\b[\s\S]{0,30}\bfrom\b)/i,
  /(;\s*(drop|alter|truncate|delete|insert|update|create|grant|revoke)\b)/i,
  /(['"]\s*(or|and)\s*['"]?\d+['"]?\s*=\s*['"]?\d+)/i,
  /(\b(pg_sleep|sleep|benchmark|waitfor\s+delay|xp_cmdshell)\s*\()/i,
  /(--|\/\*|\*\/|\x00)/
];

function containsSqlInjection(value) {
  if (typeof value !== 'string') return false;
  if (value.length > 2000) return true;
  return SQLI_PATTERNS.some(pattern => pattern.test(value));
}

function assertSafeIdentifier(identifier, allowlist = null) {
  if (typeof identifier !== 'string' || !SAFE_IDENTIFIER_RE.test(identifier)) {
    throw new Error(`Unsafe SQL identifier rejected: ${String(identifier)}`);
  }
  if (Array.isArray(allowlist) && !allowlist.includes(identifier)) {
    throw new Error(`Disallowed SQL identifier: ${identifier}`);
  }
  return identifier;
}

/**
 * Helper enforcing strictly parameterized SQL statements ($1, $2, ...).
 */
function createParameterizedQuery(text, values = []) {
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('SQL query text must be a non-empty string.');
  }
  if (!Array.isArray(values)) {
    throw new Error('SQL parameters must be passed as an array.');
  }
  return { text, values: values.slice() };
}

/**
 * Express middleware blocking SQL injection payloads in structured URL query/route params.
 */
function sqlInjectionGuard(req, res, next) {
  const buckets = [req.query, req.params];
  for (const bucket of buckets) {
    if (!bucket || typeof bucket !== 'object') continue;
    for (const [key, rawVal] of Object.entries(bucket)) {
      if (containsSqlInjection(key)) {
        return res.status(400).json({ error: 'Invalid request parameter.' });
      }
      const values = Array.isArray(rawVal) ? rawVal : [rawVal];
      for (const val of values) {
        if (typeof val === 'string' && containsSqlInjection(val)) {
          return res.status(400).json({ error: 'Invalid request parameter.' });
        }
      }
    }
  }
  next();
}

module.exports = {
  containsSqlInjection,
  assertSafeIdentifier,
  createParameterizedQuery,
  sqlInjectionGuard
};
