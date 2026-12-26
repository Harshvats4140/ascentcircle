const crypto = require('crypto');

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');
const SESSION_COOKIE_NAME = 'ac_session';

function getSessionSecret() {
  if (process.env.SESSION_SECRET && process.env.SESSION_SECRET.trim().length >= 16) {
    return process.env.SESSION_SECRET.trim();
  }
  return EPHEMERAL_FALLBACK_SECRET;
}

function base64UrlEncode(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlDecode(str) {
  const b64 = String(str).replace(/-/g, '+').replace(/_/g, '/');
  const pad = (4 - (b64.length % 4)) % 4;
  return Buffer.from(b64 + '='.repeat(pad), 'base64');
}

/**
 * Create a stateless HMAC-SHA256 signed token (JWT-like compact format)
 * so any horizontally scaled server replica can verify sessions without sticky state.
 */
function signSessionToken(payload, ttlSeconds = 86400) {
  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'HS256', typ: 'JWT' }));
  const claims = {
    ...payload,
    iat: now,
    exp: now + Math.max(60, Number(ttlSeconds) || 86400)
  };
  const body = base64UrlEncode(JSON.stringify(claims));
  const signature = base64UrlEncode(
    crypto.createHmac('sha256', getSessionSecret()).update(`${header}.${body}`).digest()
  );
  return `${header}.${body}.${signature}`;
}

function verifySessionToken(token) {
  if (typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  const [header, body, sig] = parts;
  if (!header || !body || !sig) return null;

  const expectedSig = base64UrlEncode(
    crypto.createHmac('sha256', getSessionSecret()).update(`${header}.${body}`).digest()
  );
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const claims = JSON.parse(base64UrlDecode(body).toString('utf8'));
    if (!claims || typeof claims !== 'object') return null;
    if (typeof claims.exp !== 'number' || claims.exp <= Math.floor(Date.now() / 1000)) {
      return null;
    }
    return claims;
  } catch {
    return null;
  }
}

function parseCookies(req) {
  const header = req?.headers?.cookie;
  const out = Object.create(null);
  if (!header || typeof header !== 'string') return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      out[key] = decodeURIComponent(val);
    } catch {
      out[key] = val;
    }
  }
  return out;
}

function shouldUseSecureCookie(req) {
  if (process.env.COOKIE_SECURE === 'true') return true;
  if (process.env.COOKIE_SECURE === 'false') return false;
  if (process.env.NODE_ENV === 'production') return true;
  if (req?.secure) return true;
  const proto = String(req?.headers?.['x-forwarded-proto'] || '').toLowerCase();
  return proto === 'https';
}

function serializeCookie(name, value, options = {}) {
  const parts = [`${name}=${encodeURIComponent(value)}`];
  parts.push(`Path=${options.path || '/'}`);
  if (Number.isFinite(options.maxAge)) parts.push(`Max-Age=${Math.max(0, Math.floor(options.maxAge))}`);
  if (options.httpOnly !== false) parts.push('HttpOnly');
  parts.push(`SameSite=${options.sameSite || 'Lax'}`);
  if (options.secure) parts.push('Secure');
  return parts.join('; ');
}

function setSecureCookie(req, res, name, value, options = {}) {
  const secure = options.secure !== undefined ? options.secure : shouldUseSecureCookie(req);
  const cookieHeader = serializeCookie(name, value, {
    path: options.path || '/',
    maxAge: options.maxAge !== undefined ? options.maxAge : 86400,
    httpOnly: true,
    sameSite: options.sameSite || 'Lax',
    secure
  });
  res.append('Set-Cookie', cookieHeader);
}

function clearSecureCookie(req, res, name = SESSION_COOKIE_NAME) {
  setSecureCookie(req, res, name, '', { maxAge: 0 });
}

module.exports = {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
  parseCookies,
  shouldUseSecureCookie,
  serializeCookie,
  setSecureCookie,
  clearSecureCookie
};
