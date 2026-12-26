const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const SAFE_FOLDER_RE = /^[a-z0-9/_-]{1,64}$/i;
const ALLOWED_JOB_TYPES = new Set(['media:reindex', 'cache:warmup']);

function validateAuraPayload(body) {
  const { message, history = [] } = body || {};
  const errors = [];

  if (typeof message !== 'string' || !message.trim()) {
    errors.push('message must be a non-empty string.');
  } else if (message.length > 4000) {
    errors.push('message exceeds maximum length of 4000 characters.');
  }

  if (!Array.isArray(history)) {
    errors.push('history must be an array.');
  } else if (history.length > 10) {
    errors.push('history cannot exceed 10 items.');
  } else {
    for (let i = 0; i < history.length; i++) {
      const item = history[i];
      if (!item || !['user', 'bot'].includes(item.sender) || typeof item.text !== 'string' || item.text.length > 8000) {
        errors.push(`history[${i}] must have sender ("user"|"bot") and text (<= 8000 chars).`);
        break;
      }
    }
  }

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    data: {
      message: message.trim(),
      history
    }
  };
}

function validateAuthSessionPayload(body) {
  const { email = '', password = '' } = body || {};
  const errors = [];

  if (typeof email !== 'string' || !EMAIL_RE.test(email.trim()) || email.trim().length > 254) {
    errors.push('A valid email address is required.');
  }
  if (typeof password !== 'string' || password.length < 8 || password.length > 1024) {
    errors.push('Password must be between 8 and 1024 characters.');
  }

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    data: {
      email: email.trim().toLowerCase(),
      password
    }
  };
}

function validateJobPayload(body) {
  const { type, payload = {} } = body || {};
  const errors = [];

  if (typeof type !== 'string' || !ALLOWED_JOB_TYPES.has(type)) {
    errors.push('Unsupported job type.');
  }
  if (payload !== null && (typeof payload !== 'object' || Array.isArray(payload))) {
    errors.push('Job payload must be a plain object.');
  }

  if (errors.length) return { ok: false, errors };
  return {
    ok: true,
    data: {
      type,
      payload: payload || {}
    }
  };
}

function validateMediaQuery(query = {}, defaults = { defaultLimit: 50, maxLimit: 200 }) {
  const errors = [];
  const rawFolder = typeof query.folder === 'string' ? query.folder.trim().replace(/^\/+|\/+$/g, '') : '';
  const rawSearch = typeof query.search === 'string' ? query.search.trim() : '';

  if (rawFolder && !SAFE_FOLDER_RE.test(rawFolder)) {
    errors.push('folder contains invalid characters.');
  }
  if (rawSearch.length > 120) {
    errors.push('search query exceeds 120 characters.');
  }
  if (query.page !== undefined && query.page !== '' && (!/^\d+$/.test(String(query.page)) || Number(query.page) < 1)) {
    errors.push('page must be a positive integer.');
  }
  if (query.limit !== undefined && query.limit !== '' && (!/^\d+$/.test(String(query.limit)) || Number(query.limit) < 1)) {
    errors.push('limit must be a positive integer.');
  }

  if (errors.length) return { ok: false, errors };

  const rawPage = Number.parseInt(query.page, 10);
  const rawLimit = Number.parseInt(query.limit, 10);
  return {
    ok: true,
    data: {
      folder: rawFolder,
      search: rawSearch.toLowerCase(),
      page: Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1,
      limit: Number.isFinite(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, defaults.maxLimit) : defaults.defaultLimit
    }
  };
}

module.exports = {
  EMAIL_RE,
  validateAuraPayload,
  validateAuthSessionPayload,
  validateJobPayload,
  validateMediaQuery
};
