const { SESSION_COOKIE_NAME, parseCookies, verifySessionToken } = require('./cookies');

const ROLE_LEVEL = Object.freeze({
  guest: 0,
  user: 1,
  team: 2,
  admin: 3
});

const ROLE_PERMISSIONS = Object.freeze({
  guest: Object.freeze(['public:read', 'aura:chat']),
  user: Object.freeze(['public:read', 'aura:chat', 'content:create', 'profile:update']),
  team: Object.freeze([
    'public:read',
    'aura:chat',
    'content:create',
    'profile:update',
    'queries:manage',
    'forum:moderate',
    'proposals:create',
    'jobs:enqueue'
  ]),
  admin: Object.freeze([
    'public:read',
    'aura:chat',
    'content:create',
    'profile:update',
    'queries:manage',
    'forum:moderate',
    'proposals:create',
    'jobs:enqueue',
    'jobs:inspect',
    'media:manage',
    'cache:invalidate',
    'users:manage',
    'system:inspect'
  ])
});

function normalizeRole(role) {
  const r = String(role || 'guest').toLowerCase().trim();
  return Object.prototype.hasOwnProperty.call(ROLE_LEVEL, r) ? r : 'guest';
}

function hasRole(userRole, requiredRole) {
  return ROLE_LEVEL[normalizeRole(userRole)] >= ROLE_LEVEL[normalizeRole(requiredRole)];
}

function hasPermission(userRole, permission) {
  const perms = ROLE_PERMISSIONS[normalizeRole(userRole)] || [];
  return perms.includes(permission);
}

/**
 * Stateless authentication middleware:
 * Reads signed HttpOnly session cookie or Bearer token and attaches req.auth.
 */
function authenticateRequest(req, res, next) {
  const cookies = parseCookies(req);
  let token = cookies[SESSION_COOKIE_NAME] || '';

  if (!token) {
    const authHeader = req.headers.authorization || '';
    if (authHeader.startsWith('Bearer ')) {
      token = authHeader.slice(7).trim();
    }
  }

  const claims = token ? verifySessionToken(token) : null;
  if (claims && claims.sub) {
    const role = normalizeRole(claims.role || 'user');
    req.auth = {
      authenticated: true,
      sub: String(claims.sub),
      email: claims.email ? String(claims.email) : '',
      role,
      permissions: ROLE_PERMISSIONS[role]
    };
  } else {
    req.auth = {
      authenticated: false,
      sub: null,
      email: '',
      role: 'guest',
      permissions: ROLE_PERMISSIONS.guest
    };
  }
  next();
}

function requireAuth() {
  return (req, res, next) => {
    if (!req.auth || !req.auth.authenticated) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    next();
  };
}

function requireRole(minRole) {
  return (req, res, next) => {
    if (!req.auth || !req.auth.authenticated) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!hasRole(req.auth.role, minRole)) {
      return res.status(403).json({ error: 'Insufficient role permissions.' });
    }
    next();
  };
}

function requirePermission(permission) {
  return (req, res, next) => {
    if (!req.auth || !req.auth.authenticated) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    if (!hasPermission(req.auth.role, permission)) {
      return res.status(403).json({ error: `Missing required permission: ${permission}` });
    }
    next();
  };
}

module.exports = {
  ROLE_LEVEL,
  ROLE_PERMISSIONS,
  normalizeRole,
  hasRole,
  hasPermission,
  authenticateRequest,
  requireAuth,
  requireRole,
  requirePermission
};
