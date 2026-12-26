const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const { readdirSync, readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { once } = require('node:events');
const http = require('node:http');
const zlib = require('node:zlib');

const root = path.join(__dirname, '..', 'public');
const pages = readdirSync(root).filter(file => file.endsWith('.html'));
const read = file => readFileSync(path.join(root, file), 'utf8');

test('local script, stylesheet, image and page references exist with the exact case', () => {
  const missing = [];
  for (const page of pages) {
    const markup = read(page).replace(/<!--[\s\S]*?-->/g, '');
    for (const [, link] of markup.matchAll(/<(?:img|link|script|a)\b[^>]*?\s(?:src|href)=["']([^"']+)["']/gi)) {
      if (/^(?:[a-z]+:|\/\/|#|\?)/i.test(link) || link.includes('$' + '{')) continue;
      const local = decodeURIComponent(link.split(/[?#]/)[0]);
      let dir = root;
      for (const part of local.split('/').filter(part => part && part !== '.')) {
        if (!readdirSync(dir).includes(part)) {
          missing.push(page + ' → ' + local);
          break;
        }
        dir = path.join(dir, part);
      }
    }
  }
  assert.deepEqual(missing, []);
});

test('every HTML id is unique within its page', () => {
  for (const page of pages) {
    const markup = read(page).replace(/<!--[\s\S]*?-->|<script\b[^>]*>[\s\S]*?<\/script>/gi, '');
    const ids = [...markup.matchAll(/\sid=["']([^"']+)["']/g)].map(match => match[1]);
    assert.deepEqual(ids.filter((id, i) => ids.indexOf(id) !== i), [], page);
  }
});

test('all browser scripts parse', () => {
  const scripts = readdirSync(path.join(root, 'js')).filter(name => name.endsWith('.js'));
  for (const file of ['sw.js', ...scripts.map(name => 'js/' + name)]) {
    new vm.Script(read(file), { filename: file });
  }
});

function authFixture() {
  const user = { id: 'member', email: 'member@example.test', user_metadata: { avatar_url: '/photo.jpg' } };
  const sent = [];
  let onChange;
  const auth = {
    onAuthStateChange(callback) { onChange = callback; },
    async getUser() { return { data: { user } }; },
    async signUp() { return { data: { user, session: null } }; },
    async resend(request) { sent.push(request.email); return {}; },
  };
  const storage = { getItem() { return null; } };
  const ctx = vm.createContext({
    window: {}, location: { hostname: 'localhost' }, localStorage: storage, sessionStorage: storage,
    supabase: { createClient: () => ({ auth }) }, URL, setTimeout,
  });
  vm.runInContext(read('js/supabase-config.js'), ctx);
  return { wrapper: ctx.window.auth, user, sent, onChange };
}

test('pending signup has no active session and resend uses the signup email', async () => {
  const { wrapper, user, sent } = authFixture();
  const signup = await wrapper.createUserWithEmailAndPassword(user.email, 'fixture password');
  assert.equal(wrapper.currentUser, null);
  assert.equal(signup.user.emailVerified, false);
  assert.deepEqual(sent, []);
  await signup.user.sendEmailVerification();
  assert.deepEqual(sent, [user.email]);
});

test('auth state supplies the avatar and refreshes verification only after confirmation', async () => {
  const { wrapper, onChange, user } = authFixture();
  onChange('INITIAL_SESSION', { user });
  const member = wrapper.currentUser;
  assert.equal(member.photoURL, '/photo.jpg');
  assert.equal(member.emailVerified, false);
  user.email_confirmed_at = '2026-01-01T10:20:00Z';
  await member.reload();
  assert.equal(member.emailVerified, true);
  assert.equal(wrapper.currentUser.emailVerified, true);
});

let app, server, base;
before(async () => {
  // Keep local tests independent of the developer's configured provider.
  process.env.GROQ_API_KEY = '';
  process.env.REDIS_URL = '';
  app = require('../server.js');
  server = app.listen(0, '127.0.0.1');
  await once(server, 'listening');
  base = 'http://127.0.0.1:' + server.address().port;
});
after(async () => {
  await app?.closeCache?.();
  server?.close();
});

test('cache module stores, retrieves, hashes, and expires entries cleanly', async () => {
  const cache = require('../cache.js');
  const key = cache.hashKey('ac:test', 'hello world');
  assert.equal((await cache.get(key)).hit, false);
  await cache.set(key, { ok: true }, 60);
  const hit = await cache.get(key);
  assert.equal(hit.hit, true);
  assert.deepEqual(hit.value, { ok: true });
  await cache.del(key);
  assert.equal((await cache.get(key)).hit, false);
});

test('all pages and the media picker are served locally', async () => {
  for (const page of pages) {
    const response = await fetch(base + '/' + page);
    assert.equal(response.status, 200, page);
    assert.match(response.headers.get('content-type'), /text\/html/);
    await response.text();
  }
  const media = await fetch(base + '/api/media');
  assert.equal(media.headers.get('cache-control'), 'no-store');
  assert.equal(media.headers.get('x-cache'), 'MISS');
  const { images } = await media.json();
  assert.ok(images.includes('/assets/images/ascentcirclelogo.png'));
  assert.ok(images.every(image => image.startsWith('/assets/')));
  const mediaHit = await fetch(base + '/api/media');
  assert.equal(mediaHit.headers.get('x-cache'), 'HIT');
  assert.deepEqual((await mediaHit.json()).images, images);
});

test('missing images use an HTTP error instead of returning a homepage', async () => {
  const image = await fetch(base + '/assets/images/missing-test-image.png');
  assert.equal(image.status, 404);
});

test('Aura handles an empty message and offline provider without external calls', async () => {
  const send = message => fetch(base + '/api/aura', {
    method: 'POST', headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, history: [] }),
  });
  assert.equal((await send('')).status, 400);
  const offline = await send('How can I find my notes?');
  assert.equal(offline.status, 503);
  assert.deepEqual(await offline.json(), { error: 'Aura is temporarily unavailable.' });
});

test('media API supports pagination, headers, and folder filtering', async () => {
  const res1 = await fetch(base + '/api/media?page=1&limit=10');
  assert.equal(res1.status, 200);
  const body1 = await res1.json();
  assert.equal(body1.images.length, 10);
  assert.equal(body1.pagination.page, 1);
  assert.equal(body1.pagination.limit, 10);
  assert.ok(body1.pagination.total > 10);
  assert.equal(body1.pagination.hasPrev, false);
  assert.equal(body1.pagination.hasNext, true);
  assert.equal(body1.pagination.nextPage, 2);
  assert.equal(res1.headers.get('x-page'), '1');
  assert.equal(res1.headers.get('x-per-page'), '10');
  assert.equal(Number(res1.headers.get('x-total-count')), body1.pagination.total);

  const res2 = await fetch(base + '/api/media?page=2&limit=10');
  const body2 = await res2.json();
  assert.equal(body2.images.length, 10);
  assert.equal(body2.pagination.hasPrev, true);
  assert.equal(body2.pagination.prevPage, 1);
  assert.notEqual(body1.images[0], body2.images[0]);

  const teamRes = await fetch(base + '/api/media?folder=team&limit=50');
  const teamBody = await teamRes.json();
  assert.ok(teamBody.images.length > 0);
  assert.ok(teamBody.images.every(img => img.toLowerCase().startsWith('/assets/images/team/')));
});

test('server enables Brotli compression for text/JSON and skips binary WebP images', async () => {
  const rawGet = (urlPath, acceptEncoding) => new Promise((resolve, reject) => {
    const req = http.get(base + urlPath, { headers: { 'Accept-Encoding': acceptEncoding } }, res => {
      const chunks = [];
      res.on('data', chunk => chunks.push(chunk));
      res.on('end', () => resolve({ status: res.statusCode, headers: res.headers, body: Buffer.concat(chunks) }));
    });
    req.on('error', reject);
  });

  const htmlBr = await rawGet('/index.html', 'gzip, deflate, br');
  assert.equal(htmlBr.status, 200);
  assert.equal(htmlBr.headers['content-encoding'], 'br');
  assert.match(htmlBr.headers['vary'] || '', /accept-encoding/i);
  const decodedHtml = zlib.brotliDecompressSync(htmlBr.body).toString('utf8');
  assert.match(decodedHtml, /The Ascent Circle/);

  const apiBr = await rawGet('/api/media?page=1&limit=25', 'br');
  assert.equal(apiBr.status, 200);
  assert.equal(apiBr.headers['content-encoding'], 'br');
  const decodedJson = JSON.parse(zlib.brotliDecompressSync(apiBr.body).toString('utf8'));
  assert.equal(decodedJson.images.length, 25);

  const apiGzip = await rawGet('/api/media?page=1&limit=25', 'gzip');
  assert.equal(apiGzip.headers['content-encoding'], 'gzip');
  const decodedGzip = JSON.parse(zlib.gunzipSync(apiGzip.body).toString('utf8'));
  assert.equal(decodedGzip.images.length, 25);

  const webpRes = await rawGet('/assets/images/team/harsh.webp', 'br, gzip');
  assert.equal(webpRes.status, 200);
  assert.equal(webpRes.headers['content-encoding'], undefined);
});

test('WriteBatch groups deletes into a single IN query to avoid N+1 deletes', async () => {
  const deleteCalls = [];
  const auth = { onAuthStateChange() {} };
  const mockSupabase = {
    auth,
    from(table) {
      return {
        delete() {
          const call = { table, inIds: null, eqs: [] };
          const chain = {
            in(col, ids) { call.inIds = { col, ids }; return chain; },
            eq(col, val) { call.eqs.push({ col, val }); return chain; },
            then(resolve) { deleteCalls.push(call); return Promise.resolve({ error: null }).then(resolve); }
          };
          return chain;
        }
      };
    }
  };
  const storage = { getItem() { return null; } };
  const ctx = vm.createContext({
    window: {}, location: { hostname: 'localhost' }, localStorage: storage, sessionStorage: storage,
    supabase: { createClient: () => mockSupabase }, URL, setTimeout, console
  });
  vm.runInContext(read('js/supabase-config.js'), ctx);

  const batch = ctx.window.db.batch();
  batch.delete(ctx.window.db.collection('posts').doc('p1').collection('replies').doc('r1'));
  batch.delete(ctx.window.db.collection('posts').doc('p1').collection('replies').doc('r2'));
  batch.delete(ctx.window.db.collection('posts').doc('p1').collection('replies').doc('r3'));
  await batch.commit();

  assert.equal(deleteCalls.length, 1);
  assert.equal(deleteCalls[0].table, 'post_replies');
  assert.equal(deleteCalls[0].inIds.col, 'id');
  assert.deepEqual(Array.from(deleteCalls[0].inIds.ids), ['r1', 'r2', 'r3']);
  assert.deepEqual(deleteCalls[0].eqs, [{ col: 'postId', val: 'p1' }]);
});

test('ui-polish builds skeletons and empty states and is linked across app pages', () => {
  const ctx = vm.createContext({
    window: { addEventListener() {}, matchMedia: () => ({ matches: false }), location: { pathname: '/index.html' }, setTimeout() {} },
    document: { readyState: 'complete', getElementById() { return null; }, querySelectorAll() { return []; }, body: { classList: { add() {}, remove() {} }, addEventListener() {} }, addEventListener() {} },
    CSS: { supports: () => true }
  });
  vm.runInContext(read('js/ui-polish.js'), ctx);

  const skelHtml = ctx.window.acUI.skeletons('events', 3);
  assert.equal((skelHtml.match(/class="ac-skel-card"/g) || []).length, 3);

  const emptyHtml = ctx.window.acUI.emptyState({
    title: 'No items',
    description: 'Try resetting filters.',
    actionText: 'Reset',
    actionId: 'resetBtn'
  });
  assert.match(emptyHtml, /ac-empty-state/);
  assert.match(emptyHtml, /id="resetBtn"/);

  const appPages = pages.filter(p => !p.startsWith('google'));
  for (const page of appPages) {
    const markup = read(page);
    assert.match(markup, /css\/ui-polish\.css/, page);
    assert.match(markup, /js\/ui-polish\.js/, page);
  }
});

test('all app pages have favicons, meta descriptions, branded titles, valid hashes, and mobile menus', () => {
  const { statSync } = require('node:fs');
  assert.ok(statSync(path.join(root, 'favicon.ico')).size > 0);
  const appPages = pages.filter(p => !p.startsWith('google'));

  for (const page of appPages) {
    const markup = read(page);
    assert.match(markup, /<link[^>]+rel="icon"[^>]+favicon\.ico/i, page);
    assert.match(markup, /<link[^>]+rel="apple-touch-icon"/i, page);
    assert.match(markup, /<meta[^>]+name="description"[^>]+content="[^"]{25,}"/i, page);
    const title = (markup.match(/<title>([^<]+)<\/title>/i) || [])[1] || '';
    assert.match(title, /The Ascent Circle/, page);
    assert.doesNotMatch(markup, /placeholder="(?:Himanshu|priya@example\.com|you@example\.com|9876543210)"/i, page);

    if (/<footer\b/i.test(markup)) {
      assert.match(markup, /mailto:ascentcircle\.community@gmail\.com/i, page);
      assert.match(markup, /tel:\+918708083952/i, page);
      assert.match(markup, /(?:©|&copy;)\s*2026/, page);
    }

    if (/<nav\b/i.test(markup)) {
      assert.match(markup, /navToggle|mob-?toggle|hamburger|sidebarToggle|mobMenuBtn|acMobileMenuBtn|menuToggle/i, page);
    }

    // Verify cross-page #hash anchors resolve to real IDs
    const cleanMarkup = markup.replace(/<!--[\s\S]*?-->/g, '');
    for (const [, link] of cleanMarkup.matchAll(/<a\b[^>]*?\shref="([^"#]+\.html)#([^"]+)"/gi)) {
      const targetHtml = read(link);
      const hash = cleanMarkup.match(new RegExp(`href="${link.replace('.', '\\.')}#([^"]+)"`, 'i'))?.[1];
      if (hash) {
        assert.match(targetHtml, new RegExp(`id=["']${hash}["']`), `${page} -> ${link}#${hash}`);
      }
    }
  }
});

test('custom 404 page is served for unknown browser routes while API returns JSON 404', async () => {
  const html404 = await fetch(base + '/non-existent-route-check', {
    headers: { Accept: 'text/html' }
  });
  assert.equal(html404.status, 404);
  assert.match(html404.headers.get('content-type') || '', /text\/html/);
  const body = await html404.text();
  assert.match(body, /Page Not Found \(404\)/);

  const api404 = await fetch(base + '/api/non-existent-endpoint');
  assert.equal(api404.status, 404);
  assert.deepEqual(await api404.json(), { error: 'Not found' });
});

test('singleflight coalesces duplicate concurrent requests into one execution', async () => {
  const { createSingleflight } = require('../lib/singleflight.js');
  const sf = createSingleflight();
  let executions = 0;

  const work = async () => {
    executions += 1;
    await new Promise(r => setTimeout(r, 25));
    return { items: [1, 2, 3] };
  };

  const results = await Promise.all([
    sf.run('k1', work),
    sf.run('k1', work),
    sf.run('k1', work),
    sf.run('k1', work),
    sf.run('k1', work)
  ]);

  assert.equal(executions, 1);
  assert.equal(results.filter(r => r.coalesced).length, 4);
  assert.equal(results.filter(r => !r.coalesced).length, 1);
  assert.equal(sf.inFlightCount(), 0);
});

test('supabase client deduplicates concurrent identical GET reads', async () => {
  let queryCalls = 0;
  const mockSupabase = {
    auth: { onAuthStateChange() {} },
    from() {
      return {
        select() {
          const chain = {
            range() { return chain; },
            then(resolve) {
              queryCalls += 1;
              setTimeout(() => resolve({ data: [{ id: 'e1', title: 'Hackathon' }], error: null }), 15);
            }
          };
          return chain;
        }
      };
    }
  };
  const storage = { getItem() { return null; } };
  const ctx = vm.createContext({
    window: {}, location: { hostname: 'localhost' }, localStorage: storage, sessionStorage: storage,
    supabase: { createClient: () => mockSupabase }, URL, setTimeout, console
  });
  vm.runInContext(read('js/supabase-config.js'), ctx);

  const [s1, s2, s3] = await Promise.all([
    ctx.window.db.collection('events').get(),
    ctx.window.db.collection('events').get(),
    ctx.window.db.collection('events').get()
  ]);

  assert.equal(queryCalls, 1);
  assert.equal(s1.size, 1);
  assert.equal(s2.size, 1);
  assert.equal(s3.size, 1);
});

test('ui-polish virtual scrolling renders only visible slice and dedup prevents duplicate calls', async () => {
  const ctx = vm.createContext({
    window: {
      innerHeight: 600,
      addEventListener() {},
      removeEventListener() {},
      matchMedia: () => ({ matches: false }),
      location: { pathname: '/faq.html' },
      setTimeout
    },
    document: {
      readyState: 'complete',
      getElementById() { return null; },
      querySelectorAll() { return []; },
      body: { classList: { add() {}, remove() {} }, addEventListener() {} },
      addEventListener() {}
    },
    CSS: { supports: () => true }
  });
  vm.runInContext(read('js/ui-polish.js'), ctx);

  const items = Array.from({ length: 500 }, (_, i) => ({ id: i, title: `Item ${i}` }));
  const container = {
    tagName: 'UL',
    innerHTML: '',
    getBoundingClientRect: () => ({ top: -1200 })
  };

  const cleanup = ctx.window.acUI.mountVirtualList(container, {
    items,
    mode: 'list',
    itemHeight: 60,
    overscan: 4,
    threshold: 25,
    renderItem: item => `<li class="v-item">${item.title}</li>`
  });

  const renderedCount = (container.innerHTML.match(/class="v-item"/g) || []).length;
  assert.ok(renderedCount > 0 && renderedCount < 40, `Expected windowed slice, got ${renderedCount}`);
  assert.match(container.innerHTML, /class="ac-vspacer"/);
  cleanup();

  // Verify client-side dedup helper
  let calls = 0;
  const fn = async () => { calls += 1; await new Promise(r => setTimeout(r, 15)); return 'ok'; };
  const [a, b, c] = await Promise.all([
    ctx.window.acUI.dedup('same-key', fn),
    ctx.window.acUI.dedup('same-key', fn),
    ctx.window.acUI.dedup('same-key', fn)
  ]);
  assert.equal(calls, 1);
  assert.deepEqual([a, b, c], ['ok', 'ok', 'ok']);
});

test('shared design tokens, reduced-motion rules, error states with retry, and input validators work', async () => {
  const tokensCss = read('css/tokens.css');
  const polishCss = read('css/ui-polish.css');
  assert.match(tokensCss, /--ac-blue:/);
  assert.match(tokensCss, /@media\s*\(prefers-reduced-motion:\s*reduce\)/);
  assert.match(polishCss, /@import\s+url\(['"]tokens\.css['"]\)/);
  assert.match(polishCss, /\.partners-marquee/);

  const ctx = vm.createContext({
    window: {
      addEventListener() {},
      removeEventListener() {},
      matchMedia: () => ({ matches: true }),
      location: { pathname: '/notes.html' },
      setTimeout
    },
    document: {
      readyState: 'complete',
      getElementById() { return null; },
      querySelectorAll() { return []; },
      body: { classList: { add() {}, remove() {} }, addEventListener() {} },
      addEventListener() {}
    },
    CSS: { supports: () => true },
    URL
  });
  vm.runInContext(read('js/ui-polish.js'), ctx);

  // Reduced motion detection
  assert.equal(ctx.window.acUI.prefersReducedMotion(), true);

  // Retryable error state triggers onRetry
  let retried = false;
  let retryClickHandler = null;
  const mockBtn = { disabled: false, addEventListener(ev, fn) { if (ev === 'click') retryClickHandler = fn; } };
  const mockContainer = { innerHTML: '', querySelector() { return mockBtn; } };
  ctx.window.acUI.renderErrorState(mockContainer, {
    title: 'Network failed',
    description: 'Unable to fetch data.',
    onRetry: () => { retried = true; }
  });
  assert.match(mockContainer.innerHTML, /ac-error-state/);
  assert.match(mockContainer.innerHTML, /ac-retry-btn/);
  retryClickHandler();
  assert.equal(retried, true);
  assert.equal(mockBtn.disabled, true);

  // Client-side validators
  assert.equal(ctx.window.acUI.validate.isEmail('student@college.edu'), true);
  assert.equal(ctx.window.acUI.validate.isEmail('not-an-email'), false);
  assert.equal(ctx.window.acUI.validate.isPhone('+91 8708083952'), true);
  assert.equal(ctx.window.acUI.validate.isPhone('123'), false);
  assert.equal(ctx.window.acUI.validate.isUrl('https://ascentcircle.org'), true);
  assert.equal(ctx.window.acUI.validate.isUrl('javascript:alert(1)'), false);
  assert.equal(ctx.window.acUI.validate.isCgpa('9.48'), true);
  assert.equal(ctx.window.acUI.validate.isCgpa('11.5'), false);

  // Server-side validators + live endpoint rejection
  const { validateAuraPayload, validateMediaQuery } = require('../lib/validator.js');
  assert.equal(validateAuraPayload({ message: '   ' }).ok, false);
  assert.equal(validateAuraPayload({ message: 'Hello Aura', history: [] }).ok, true);
  assert.equal(validateMediaQuery({ page: 'abc' }).ok, false);

  const badPage = await fetch(base + '/api/media?page=abc');
  assert.equal(badPage.status, 400);
});

test('Argon2id hashes passwords with unique salts and verifies in constant time', async () => {
  const { hashPassword, verifyPassword } = require('../lib/security.js');
  const h1 = await hashPassword('AscentSuperSecret!2026', { memory: 16384, passes: 2, parallelism: 1 });
  const h2 = await hashPassword('AscentSuperSecret!2026', { memory: 16384, passes: 2, parallelism: 1 });
  assert.match(h1, /^\$argon2id\$v=19\$m=16384,t=2,p=1\$/);
  assert.notEqual(h1, h2);
  assert.equal(await verifyPassword('AscentSuperSecret!2026', h1), true);
  assert.equal(await verifyPassword('WrongPassword!', h1), false);
});

test('server keeps API keys private, enforces RBAC, and sets secure HttpOnly cookies', async () => {
  const { SESSION_COOKIE_NAME, signSessionToken } = require('../lib/cookies.js');

  const cfgRes = await fetch(base + '/api/config');
  assert.equal(cfgRes.status, 200);
  const cfgText = await cfgRes.text();
  assert.doesNotMatch(cfgText, /GROQ_API_KEY|SERVICE_ROLE|SESSION_SECRET/i);

  // Unauthenticated -> 401
  const unauth = await fetch(base + '/api/admin/cache/invalidate', { method: 'POST' });
  assert.equal(unauth.status, 401);

  // Regular user role -> 403
  const userToken = signSessionToken({ sub: 'u-123', role: 'user' }, 300);
  const forbidden = await fetch(base + '/api/admin/cache/invalidate', {
    method: 'POST',
    headers: { Cookie: `${SESSION_COOKIE_NAME}=${userToken}` }
  });
  assert.equal(forbidden.status, 403);

  // Admin role -> 200
  const adminToken = signSessionToken({ sub: 'admin-1', role: 'admin' }, 300);
  const allowed = await fetch(base + '/api/admin/cache/invalidate', {
    method: 'POST',
    headers: { Cookie: `${SESSION_COOKIE_NAME}=${adminToken}` }
  });
  assert.equal(allowed.status, 200);

  // Secure cookie flags over forwarded HTTPS
  const logout = await fetch(base + '/api/auth/logout', {
    method: 'POST',
    headers: { 'X-Forwarded-Proto': 'https' }
  });
  const setCookie = logout.headers.get('set-cookie') || '';
  assert.match(setCookie, /HttpOnly/i);
  assert.match(setCookie, /SameSite=Lax/i);
  assert.match(setCookie, /Secure/i);
});

test('SQL injection guard rejects injection payloads and protects identifiers', async () => {
  const { assertSafeIdentifier, createParameterizedQuery } = require('../lib/sql-guard.js');
  const sqli1 = await fetch(base + "/api/media?search=1'%20OR%201=1--");
  assert.equal(sqli1.status, 400);
  const sqli2 = await fetch(base + '/api/media?folder=team;%20DROP%20TABLE%20users');
  assert.equal(sqli2.status, 400);

  assert.equal(assertSafeIdentifier('createdAt', ['id', 'createdAt']), 'createdAt');
  assert.throws(() => assertSafeIdentifier('id; DROP TABLE users'));
  const pq = createParameterizedQuery('SELECT id FROM users WHERE email = $1', ['a@b.com']);
  assert.deepEqual(pq.values, ['a@b.com']);
});

test('rate limiter exposes headers and enforces 429 Too Many Requests', async () => {
  const { createRateLimiter } = require('../lib/rate-limiter.js');
  const mediaRes = await fetch(base + '/api/media?page=1&limit=5');
  assert.ok(Number(mediaRes.headers.get('ratelimit-limit')) > 0);
  assert.ok(mediaRes.headers.get('ratelimit-remaining') !== null);

  const limiter = createRateLimiter({ keyPrefix: 'ac:rl:unit', windowSeconds: 60, max: 2 });
  let status = 200;
  const runReq = () => new Promise(resolve => {
    const req = { ip: '10.0.0.99' };
    const headers = {};
    const res = {
      set(k, v) { if (typeof k === 'object') Object.assign(headers, k); else headers[k] = v; },
      status(code) { status = code; return { json(body) { resolve({ code, body, headers }); } }; }
    };
    limiter(req, res, () => resolve({ code: 200, headers }));
  });

  assert.equal((await runReq()).code, 200);
  assert.equal((await runReq()).code, 200);
  const blocked = await runReq();
  assert.equal(blocked.code, 429);
  assert.ok(blocked.headers['Retry-After']);
});

test('healthz, readyz, circuit breaker, idempotency keys, and job queue work end-to-end', async () => {
  const { SESSION_COOKIE_NAME, signSessionToken } = require('../lib/cookies.js');
  const { CircuitBreaker, CircuitOpenError } = require('../lib/circuit-breaker.js');

  const h = await (await fetch(base + '/healthz')).json();
  assert.equal(h.status, 'ok');
  const r = await (await fetch(base + '/readyz')).json();
  assert.equal(r.status, 'ready');
  assert.equal(r.stateless, true);

  // Circuit breaker state transitions: CLOSED -> OPEN -> HALF_OPEN -> CLOSED
  const cb = new CircuitBreaker({ name: 'test-upstream', failureThreshold: 2, resetTimeoutMs: 1000 });
  await assert.rejects(() => cb.execute(async () => { throw new Error('fail 1'); }));
  assert.equal(cb.state, 'CLOSED');
  await assert.rejects(() => cb.execute(async () => { throw new Error('fail 2'); }));
  assert.equal(cb.state, 'OPEN');
  await assert.rejects(() => cb.execute(async () => 'never'), CircuitOpenError);
  cb.openedAt = Date.now() - 2000;
  const recovered = await cb.execute(async () => 'recovered');
  assert.equal(recovered, 'recovered');
  assert.equal(cb.state, 'CLOSED');

  // Idempotency-Key + async job queue
  const adminToken = signSessionToken({ sub: 'admin-ops', role: 'admin' }, 300);
  const idemKey = 'job-warmup-idem-0001';

  const first = await fetch(base + '/api/jobs', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idemKey,
      Cookie: `${SESSION_COOKIE_NAME}=${adminToken}`
    },
    body: JSON.stringify({ type: 'cache:warmup', payload: {} })
  });
  assert.equal(first.status, 202);
  const firstBody = await first.json();
  assert.equal(firstBody.job.status, 'queued');

  // Replay with identical Idempotency-Key returns exact same job without re-enqueuing
  const replay = await fetch(base + '/api/jobs', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idemKey,
      Cookie: `${SESSION_COOKIE_NAME}=${adminToken}`
    },
    body: JSON.stringify({ type: 'cache:warmup', payload: {} })
  });
  assert.equal(replay.status, 202);
  assert.equal(replay.headers.get('x-idempotency-replayed'), 'true');
  const replayBody = await replay.json();
  assert.equal(replayBody.job.id, firstBody.job.id);

  // Reusing same Idempotency-Key with different payload -> 422
  const mismatch = await fetch(base + '/api/jobs', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Idempotency-Key': idemKey,
      Cookie: `${SESSION_COOKIE_NAME}=${adminToken}`
    },
    body: JSON.stringify({ type: 'media:reindex', payload: { writeManifest: false } })
  });
  assert.equal(mismatch.status, 422);

  // Process the queued background job and inspect completion
  const processed = await app.jobQueue.processNext();
  assert.equal(processed.id, firstBody.job.id);
  assert.equal(processed.status, 'completed');

  const poll = await fetch(base + `/api/jobs/${firstBody.job.id}`, {
    headers: { Cookie: `${SESSION_COOKIE_NAME}=${adminToken}` }
  });
  assert.equal(poll.status, 200);
  const polled = await poll.json();
  assert.equal(polled.job.status, 'completed');
  assert.ok(polled.job.result.itemCount > 0);
});

test('database schema defines indexes and complete 22-table Row Level Security', () => {
  const repoRoot = path.join(__dirname, '..');
  const schema = readFileSync(path.join(repoRoot, 'schema.sql'), 'utf8');
  const rlsMatches = schema.match(/ENABLE ROW LEVEL SECURITY/gi) || [];
  assert.ok(rlsMatches.length >= 22, `Expected RLS enabled on all 22 tables, found ${rlsMatches.length}`);

  const indexMatches = schema.match(/CREATE INDEX IF NOT EXISTS/gi) || [];
  assert.ok(indexMatches.length >= 25, `Expected at least 25 database indexes, found ${indexMatches.length}`);
  assert.match(schema, /USING GIN\s*\("requiredSkills"\)/i);
  assert.match(schema, /CREATE OR REPLACE FUNCTION public\.is_staff/i);
  assert.match(schema, /CREATE OR REPLACE FUNCTION public\.is_admin/i);

  // Verify every indexed column exists on its CREATE TABLE definition
  const tables = {};
  for (const m of schema.matchAll(/CREATE TABLE IF NOT EXISTS public\.("?[a-zA-Z0-9_-]+"?)\s*\(([\s\S]*?)\);/g)) {
    const tname = m[1].replace(/"/g, '');
    const cols = new Set();
    for (const line of m[2].split(/\r?\n/)) {
      const cm = line.trim().match(/^("?[a-zA-Z0-9_-]+"?)\s+[A-Z]/);
      if (cm) cols.add(cm[1].replace(/"/g, ''));
    }
    tables[tname] = cols;
  }
  const mismatches = [];
  for (const m of schema.matchAll(/CREATE INDEX IF NOT EXISTS\s+(\S+)\s+ON\s+public\.("?[a-zA-Z0-9_-]+"?)(?:\s+USING\s+\w+)?\s*\(([^)]+)\)(?:\s+WHERE\s+([^;]+))?;/gi)) {
    const [, idx, rawT, colList, whereClause] = m;
    const t = rawT.replace(/"/g, '');
    if (!tables[t]) { mismatches.push(`Missing table ${t} in ${idx}`); continue; }
    for (const part of colList.split(',')) {
      const col = part.trim().split(/\s+/)[0].replace(/"/g, '');
      if (!tables[t].has(col)) mismatches.push(`Missing column ${t}.${col} in ${idx}`);
    }
    if (whereClause) {
      const wm = whereClause.trim().match(/^("?[a-zA-Z0-9_-]+"?)/);
      if (wm && !tables[t].has(wm[1].replace(/"/g, ''))) mismatches.push(`Missing WHERE column ${t}.${wm[1]} in ${idx}`);
    }
  }
  assert.deepEqual(mismatches, []);
});

test('PostgreSQL connection pooling module and /readyz telemetry work properly', async () => {
  const dbPool = require('../lib/db-pool.js');
  const cfg = dbPool.getPoolConfig({
    DATABASE_POOL_URL: 'postgresql://user:pass@db.example.com:6543/postgres',
    PG_POOL_MAX: '25',
    PG_POOL_MIN: '3',
    PG_IDLE_TIMEOUT_MS: '20000',
    PG_STATEMENT_TIMEOUT_MS: '8000'
  });
  assert.equal(cfg.max, 25);
  assert.equal(cfg.min, 3);
  assert.equal(cfg.idleTimeoutMillis, 20000);
  assert.equal(cfg.statement_timeout, 8000);
  assert.deepEqual(cfg.ssl, { rejectUnauthorized: false });

  const stats = dbPool.getPoolStats();
  assert.equal(typeof stats.configured, 'boolean');
  assert.equal(stats.driverAvailable, true);
  assert.equal(typeof stats.max, 'number');

  const readyz = await (await fetch(base + '/readyz')).json();
  assert.ok(readyz.dbPool && typeof readyz.dbPool.configured === 'boolean');
  assert.equal(readyz.dbPool.driverAvailable, true);
});

test('clear form error summary banner and toastWithUndo work cleanly', () => {
  const created = [];
  const makeEl = (tag) => {
    const attrs = {};
    const listeners = {};
    const classes = new Set();
    const children = [];
    const el = {
      tagName: tag.toUpperCase(),
      className: '',
      innerHTML: '',
      textContent: '',
      dataset: {},
      style: { setProperty() {} },
      classList: {
        add(c) { classes.add(c); },
        remove(c) { classes.delete(c); },
        contains(c) { return classes.has(c); }
      },
      setAttribute(k, v) { attrs[k] = String(v); },
      getAttribute(k) { return attrs[k] ?? null; },
      removeAttribute(k) { delete attrs[k]; },
      addEventListener(ev, fn) { (listeners[ev] = listeners[ev] || []).push(fn); },
      dispatch(ev) { (listeners[ev] || []).forEach(fn => fn()); },
      appendChild(child) { children.push(child); return child; },
      prepend(child) { children.unshift(child); return child; },
      remove() { el._removed = true; },
      querySelector(sel) {
        if (sel === '.ac-toast-undo-btn') return el._undoBtn || (el._undoBtn = makeEl('button'));
        if (sel === '.ac-toast-close') return el._closeBtn || (el._closeBtn = makeEl('button'));
        return children.find(c => c.className && sel.includes(c.className.split(' ')[0])) || null;
      },
      querySelectorAll() { return []; },
      _children: children,
      _attrs: attrs
    };
    created.push(el);
    return el;
  };

  const timers = [];
  const stackEl = makeEl('div');
  const ctx = vm.createContext({
    window: {
      addEventListener() {},
      removeEventListener() {},
      matchMedia: () => ({ matches: false }),
      location: { pathname: '/forum.html' },
      setTimeout(fn, ms) { const id = timers.length + 1; timers.push({ id, fn, ms, cleared: false }); return id; }
    },
    clearTimeout(id) {
      const t = timers.find(x => x.id === id);
      if (t) t.cleared = true;
    },
    document: {
      readyState: 'complete',
      createElement: makeEl,
      getElementById(id) { return id === 'acToastStack' ? stackEl : null; },
      querySelectorAll() { return []; },
      body: { classList: { add() {}, remove() {} }, addEventListener() {}, appendChild() {} },
      addEventListener() {}
    },
    CSS: { supports: () => true },
    URL
  });
  vm.runInContext(read('js/ui-polish.js'), ctx);

  // 1) Form error summary rendered on invalid form
  let focused = false;
  const parentWrap = makeEl('div');
  const badEmail = {
    id: 'contactEmail',
    name: 'email',
    value: 'bad-email',
    disabled: false,
    type: 'email',
    parentElement: parentWrap,
    classList: { add() {}, remove() {} },
    hasAttribute(a) { return a === 'required'; },
    getAttribute(a) { return a === 'type' ? 'email' : a === 'aria-label' ? 'Email Address' : null; },
    setAttribute() {},
    removeAttribute() {},
    focus() { focused = true; }
  };
  const mockForm = makeEl('form');
  mockForm.querySelectorAll = () => [badEmail];
  const valid = ctx.window.acUI.validate.validateForm(mockForm);
  assert.equal(valid, false);
  assert.equal(focused, true);
  assert.equal(mockForm._children.length, 1);
  assert.equal(mockForm._children[0].className, 'ac-form-error-summary');
  assert.match(mockForm._children[0].innerHTML, /Email Address/);

  // 2) toastWithUndo cancels commit when Undo is clicked
  let undone = false;
  let committed = false;
  const ctrl1 = ctx.window.acUI.toastWithUndo('Post deleted', {
    durationMs: 5000,
    onUndo: () => { undone = true; },
    onCommit: () => { committed = true; }
  });
  ctrl1.undo();
  assert.equal(undone, true);
  assert.equal(committed, false);

  // 3) toastWithUndo runs onCommit when timer expires without undo
  let committed2 = false;
  ctx.window.acUI.toastWithUndo('Reply deleted', {
    durationMs: 5000,
    onUndo: () => { assert.fail('Should not undo'); },
    onCommit: () => { committed2 = true; }
  });
  const lastTimer = timers[timers.length - 1];
  assert.equal(lastTimer.cleared, false);
  lastTimer.fn();
  assert.equal(committed2, true);
});

test('automated dependency update configs exist (Dependabot + GitHub Actions audit)', () => {
  const repoRoot = path.join(__dirname, '..');
  const dependabot = readFileSync(path.join(repoRoot, '.github', 'dependabot.yml'), 'utf8');
  assert.match(dependabot, /package-ecosystem:\s*"npm"/);
  assert.match(dependabot, /interval:\s*"weekly"/);

  const workflow = readFileSync(path.join(repoRoot, '.github', 'workflows', 'dependency-check.yml'), 'utf8');
  assert.match(workflow, /npm audit --omit=dev/);
  assert.match(workflow, /npm outdated/);

  const pkg = JSON.parse(readFileSync(path.join(repoRoot, 'package.json'), 'utf8'));
  assert.equal(pkg.engines.node, '>=18.0.0');
  assert.ok(pkg.dependencies.pg, 'Expected pg driver in package.json dependencies');
  assert.ok(pkg.scripts['deps:audit']);
  assert.ok(pkg.scripts['deps:check']);
});
