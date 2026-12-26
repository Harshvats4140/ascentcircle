/* ==========================================================================
   The Ascent Circle — Shared UI Polish Runtime
   Smooth Page Transitions • Skeleton Builders • Empty States • Optimistic Pop
   ========================================================================== */
(function () {
  'use strict';

  const prefersReducedMotion = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function escHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  /* ── 1. SMOOTH PAGE TRANSITIONS ──────────────────────────────────────── */
  function initPageTransitions() {
    if (prefersReducedMotion()) return;

    // Ensure bfcache (Back/Forward button) never stays faded out
    window.addEventListener('pageshow', () => {
      document.body.classList.remove('ac-page-leaving');
    });

    if (document.body) {
      document.body.classList.add('ac-page-entering');
      document.body.addEventListener('animationend', () => {
        document.body.classList.remove('ac-page-entering');
      }, { once: true });
    }

    // Intercept same-origin internal page navigations when native view transitions aren't active
    document.addEventListener('click', event => {
      if (event.defaultPrevented || event.button !== 0) return;
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;

      const link = event.target.closest('a[href]');
      if (!link) return;
      if (link.target && link.target !== '_self') return;
      if (link.hasAttribute('download')) return;

      const rawHref = link.getAttribute('href') || '';
      if (!rawHref || rawHref.startsWith('#') || rawHref.startsWith('mailto:') || rawHref.startsWith('tel:') || rawHref.startsWith('javascript:')) {
        return;
      }

      let dest;
      try {
        dest = new URL(link.href, window.location.href);
      } catch {
        return;
      }

      if (dest.origin !== window.location.origin) return;
      if (dest.pathname === window.location.pathname && dest.search === window.location.search) return;

      // Native CSS cross-document view transitions handle modern Chromium/Safari automatically
      if (typeof CSS !== 'undefined' && CSS.supports && CSS.supports('view-transition-name', 'root') && 'onpagereveal' in window) {
        return;
      }

      event.preventDefault();
      document.body.classList.add('ac-page-leaving');
      window.setTimeout(() => {
        window.location.href = dest.href;
      }, 170);
    });
  }

  /* ── 2. SKELETON LOADERS ─────────────────────────────────────────────── */
  function buildSkeletons(variant = 'cards', count = 6) {
    const n = Math.max(1, Number(count) || 4);

    if (variant === 'events' || variant === 'wof') {
      const items = Array.from({ length: n }, () => `
        <div class="ac-skel-card" aria-hidden="true">
          <div class="ac-skel-box ac-skel-media"></div>
          <div class="ac-skel-body">
            <div class="ac-skel-box ac-skel-pill"></div>
            <div class="ac-skel-box ac-skel-line h-lg w-80"></div>
            <div class="ac-skel-box ac-skel-line w-95"></div>
            <div class="ac-skel-box ac-skel-line w-65"></div>
            <div class="ac-skel-footer">
              <div class="ac-skel-box ac-skel-line w-35"></div>
              <div class="ac-skel-box ac-skel-btn"></div>
            </div>
          </div>
        </div>`).join('');
      return `<div class="ac-skeleton-grid" role="status" aria-label="Loading content">${items}</div>`;
    }

    if (variant === 'achievers') {
      const items = Array.from({ length: n }, () => `
        <div class="ac-skel-card" aria-hidden="true">
          <div class="ac-skel-body" style="align-items:center;padding:1.6rem 1.2rem;">
            <div class="ac-skel-box ac-skel-avatar-lg"></div>
            <div class="ac-skel-box ac-skel-line h-lg w-65"></div>
            <div class="ac-skel-box ac-skel-pill"></div>
            <div class="ac-skel-box ac-skel-line w-80"></div>
            <div class="ac-skel-box ac-skel-line w-50"></div>
          </div>
        </div>`).join('');
      return `<div class="ac-skeleton-grid" role="status" aria-label="Loading achievers">${items}</div>`;
    }

    if (variant === 'notes') {
      const items = Array.from({ length: n }, () => `
        <div class="ac-skel-card" aria-hidden="true">
          <div class="ac-skel-body">
            <div class="ac-skel-box ac-skel-pill"></div>
            <div class="ac-skel-box ac-skel-line h-lg w-80"></div>
            <div class="ac-skel-box ac-skel-line h-sm w-50"></div>
            <div class="ac-skel-footer">
              <div class="ac-skel-row">
                <div class="ac-skel-box" style="width:42px;height:28px;border-radius:8px;"></div>
                <div class="ac-skel-box" style="width:32px;height:28px;border-radius:8px;"></div>
              </div>
              <div class="ac-skel-box ac-skel-btn"></div>
            </div>
          </div>
        </div>`).join('');
      return `<div class="ac-skeleton-grid" role="status" aria-label="Loading resources">${items}</div>`;
    }

    if (variant === 'forum' || variant === 'qna') {
      const items = Array.from({ length: n }, () => `
        <div class="ac-skel-card" aria-hidden="true">
          <div class="ac-skel-body">
            <div class="ac-skel-row">
              <div class="ac-skel-box ac-skel-avatar"></div>
              <div style="flex:1;display:flex;flex-direction:column;gap:.45rem;">
                <div class="ac-skel-box ac-skel-line w-35"></div>
                <div class="ac-skel-box ac-skel-line h-sm w-50"></div>
              </div>
              <div class="ac-skel-box ac-skel-pill"></div>
            </div>
            <div class="ac-skel-box ac-skel-line h-lg w-80"></div>
            <div class="ac-skel-box ac-skel-line w-95"></div>
            <div class="ac-skel-box ac-skel-line w-65"></div>
          </div>
        </div>`).join('');
      return `<div class="ac-skeleton-list" role="status" aria-label="Loading discussions">${items}</div>`;
    }

    // Default compact list skeletons (FAQs, Leaderboard, Notifications, History)
    const items = Array.from({ length: n }, () => `
      <li class="ac-skel-card" aria-hidden="true">
        <div class="ac-skel-body" style="padding:1rem 1.15rem;">
          <div class="ac-skel-row">
            <div class="ac-skel-box" style="width:28px;height:28px;border-radius:8px;flex-shrink:0;"></div>
            <div class="ac-skel-box ac-skel-line h-lg w-80"></div>
          </div>
          <div class="ac-skel-box ac-skel-line h-sm w-50"></div>
        </div>
      </li>`).join('');
    return `<ul class="ac-skeleton-list" role="status" aria-label="Loading items">${items}</ul>`;
  }

  /* ── 3. PROPER EMPTY STATES ──────────────────────────────────────────── */
  function buildEmptyState(opts = {}) {
    const tag = opts.tag || 'div';
    const icon = opts.icon || 'fas fa-inbox';
    const title = opts.title || 'Nothing here yet';
    const description = opts.description || 'Check back soon or try adjusting your filters.';
    const compactCls = opts.compact ? ' compact' : '';
    let actionsHtml = '';

    if (opts.actionText) {
      const btnIcon = opts.actionIcon ? `<i class="${escHtml(opts.actionIcon)}"></i>` : '';
      if (opts.actionHref) {
        actionsHtml = `<div class="ac-empty-actions"><a class="ac-empty-btn" href="${escHtml(opts.actionHref)}">${btnIcon}${escHtml(opts.actionText)}</a></div>`;
      } else {
        const attr = opts.actionId ? ` id="${escHtml(opts.actionId)}"` : '';
        const dataAttr = opts.actionData ? ` data-empty-action="${escHtml(opts.actionData)}"` : '';
        actionsHtml = `<div class="ac-empty-actions"><button type="button" class="ac-empty-btn"${attr}${dataAttr}>${btnIcon}${escHtml(opts.actionText)}</button></div>`;
      }
    }

    return `<${tag} class="ac-empty-state${compactCls}" role="status">
      <div class="ac-empty-icon"><i class="${escHtml(icon)}"></i></div>
      <h3 class="ac-empty-title">${escHtml(title)}</h3>
      <p class="ac-empty-desc">${escHtml(description)}</p>
      ${actionsHtml}
    </${tag}>`;
  }

  /* ── 4. OPTIMISTIC POP ANIMATION HELPER ──────────────────────────────── */
  function popElement(el) {
    if (!el || prefersReducedMotion()) return;
    el.classList.remove('ac-pop');
    void el.offsetWidth;
    el.classList.add('ac-pop');
  }

  /* ── 5. MOBILE MENU DRAWER & ACCESSIBILITY ENHANCEMENTS ─────────────── */
  function initMobileMenus() {
    // 1. Enhance existing navbar mobile toggles (#navToggle + #navLinks)
    const navToggle = document.getElementById('navToggle');
    const navLinks = document.getElementById('navLinks');
    if (navToggle && navLinks) {
      if (!navToggle.getAttribute('aria-label')) {
        navToggle.setAttribute('aria-label', 'Toggle navigation menu');
      }
      const syncExpanded = () => {
        navToggle.setAttribute('aria-expanded', navLinks.classList.contains('open') ? 'true' : 'false');
      };
      syncExpanded();
      navToggle.addEventListener('click', () => setTimeout(syncExpanded, 0));
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && navLinks.classList.contains('open')) {
          navLinks.classList.remove('open');
          syncExpanded();
        }
      });
      document.addEventListener('click', e => {
        if (navLinks.classList.contains('open') && !navLinks.contains(e.target) && !navToggle.contains(e.target)) {
          navLinks.classList.remove('open');
          syncExpanded();
        }
      });
    }

    // 2. Wire unified slide-out drawer for pages with #acMobileMenuBtn
    const menuBtn = document.getElementById('acMobileMenuBtn');
    if (!menuBtn || document.getElementById('acMobileDrawer')) return;

    const currentPage = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase();
    const navItems = [
      { href: 'index.html', icon: 'fas fa-home', label: 'Home' },
      { href: 'dashboard.html', icon: 'fas fa-tachometer-alt', label: 'Dashboard' },
      { href: 'notes.html', icon: 'fas fa-book-open', label: 'Notes Library' },
      { href: 'forum.html', icon: 'fas fa-comments', label: 'Discussion Hub' },
      { href: 'project.html', icon: 'fas fa-rocket', label: 'Project Incubator' },
      { href: 'events.html', icon: 'fas fa-calendar-alt', label: 'Events' },
      { href: 'walloffame.html', icon: 'fas fa-trophy', label: 'Wall of Fame' },
      { href: 'chatbot.html', icon: 'fas fa-robot', label: 'Aura AI Guide' },
      { href: 'team.html', icon: 'fas fa-users', label: 'Our Team' },
      { href: 'faq.html', icon: 'fas fa-circle-question', label: 'FAQs' },
      { href: 'contact.html', icon: 'fas fa-envelope', label: 'Contact Us' }
    ];

    const backdrop = document.createElement('div');
    backdrop.id = 'acMobileBackdrop';
    backdrop.className = 'ac-mobile-backdrop';

    const drawer = document.createElement('aside');
    drawer.id = 'acMobileDrawer';
    drawer.className = 'ac-mobile-drawer';
    drawer.setAttribute('aria-label', 'Mobile navigation');
    drawer.setAttribute('aria-hidden', 'true');
    drawer.innerHTML = `
      <div class="ac-mobile-drawer-head">
        <a href="index.html" class="ac-mobile-drawer-brand">
          <img src="assets/images/ascentcirclelogo.png" alt="The Ascent Circle" width="28" height="28">
          <span>The Ascent Circle</span>
        </a>
        <button type="button" class="ac-mobile-drawer-close" id="acMobileDrawerClose" aria-label="Close navigation menu">
          <i class="fas fa-times"></i>
        </button>
      </div>
      <nav class="ac-mobile-drawer-nav">
        ${navItems.map(item => `
          <a href="${item.href}" class="ac-mobile-drawer-link${currentPage === item.href ? ' active' : ''}">
            <i class="${item.icon}"></i>
            <span>${item.label}</span>
          </a>`).join('')}
      </nav>
    `;

    document.body.appendChild(backdrop);
    document.body.appendChild(drawer);

    const setOpen = open => {
      drawer.classList.toggle('open', open);
      backdrop.classList.toggle('open', open);
      drawer.setAttribute('aria-hidden', open ? 'false' : 'true');
      menuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
    };

    menuBtn.addEventListener('click', () => setOpen(!drawer.classList.contains('open')));
    backdrop.addEventListener('click', () => setOpen(false));
    drawer.querySelector('#acMobileDrawerClose')?.addEventListener('click', () => setOpen(false));
    document.addEventListener('keydown', e => {
      if (e.key === 'Escape' && drawer.classList.contains('open')) setOpen(false);
    });
  }

  /* ── 6. GLOBAL SUCCESS / ERROR / UNDO TOAST & AUTO COPYRIGHT YEAR ────── */
  function ensureToastStack() {
    if (!document.body) return null;
    let stack = document.getElementById('acToastStack');
    if (!stack) {
      stack = document.createElement('div');
      stack.id = 'acToastStack';
      stack.className = 'ac-toast-stack';
      stack.setAttribute('aria-live', 'polite');
      stack.setAttribute('role', 'status');
      document.body.appendChild(stack);
    }
    return stack;
  }

  function showGlobalToast(message, type = 'info', durationMs = 3600) {
    const stack = ensureToastStack();
    if (!stack || !message) return;
    const toast = document.createElement('div');
    toast.className = `ac-toast ${type === 'error' ? 'error' : type === 'success' ? 'success' : 'info'}`;
    const icon = type === 'error' ? 'fas fa-exclamation-circle' : type === 'success' ? 'fas fa-check-circle' : 'fas fa-info-circle';
    toast.innerHTML = `<i class="${icon}" aria-hidden="true"></i><span>${escHtml(message)}</span><button type="button" class="ac-toast-close" aria-label="Dismiss">&times;</button>`;
    const dismiss = () => toast.remove();
    toast.querySelector('.ac-toast-close')?.addEventListener('click', dismiss);
    stack.appendChild(toast);
    window.setTimeout(dismiss, Math.max(1500, Number(durationMs) || 3600));
  }

  function toastWithUndo(message, options = {}) {
    const {
      undoLabel = 'Undo',
      durationMs = 5000,
      onUndo,
      onCommit
    } = options;
    const timeoutMs = Math.max(1500, Number(durationMs) || 5000);
    let settled = false;
    let timerId = null;

    const stack = ensureToastStack();
    const toast = stack ? document.createElement('div') : null;

    function finishCommit() {
      if (settled) return;
      settled = true;
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
      toast?.remove();
      if (typeof onCommit === 'function') {
        try { onCommit(); } catch {}
      }
    }

    function triggerUndo() {
      if (settled) return;
      settled = true;
      if (timerId !== null) {
        clearTimeout(timerId);
        timerId = null;
      }
      toast?.remove();
      if (typeof onUndo === 'function') {
        try { onUndo(); } catch {}
      }
      showGlobalToast('Action undone.', 'success', 2400);
    }

    if (toast && stack) {
      toast.className = 'ac-toast info ac-toast-undo';
      if (toast.style && typeof toast.style.setProperty === 'function') {
        toast.style.setProperty('--ac-toast-duration', `${timeoutMs}ms`);
      }
      toast.innerHTML = `<i class="fas fa-rotate-left" aria-hidden="true"></i><span>${escHtml(message || 'Action completed')}</span><button type="button" class="ac-toast-undo-btn">${escHtml(undoLabel)}</button><button type="button" class="ac-toast-close" aria-label="Dismiss">&times;</button><div class="ac-toast-progress" aria-hidden="true"></div>`;
      toast.querySelector('.ac-toast-undo-btn')?.addEventListener('click', triggerUndo);
      toast.querySelector('.ac-toast-close')?.addEventListener('click', finishCommit);
      stack.appendChild(toast);
    }

    timerId = window.setTimeout(finishCommit, timeoutMs);
    return { undo: triggerUndo, commit: finishCommit, toast };
  }

  function syncCopyrightYear() {
    const year = String(new Date().getFullYear());
    document.querySelectorAll('footer p, .cs-footer p, .ac-copy-year').forEach(el => {
      if (el.textContent && /©\s*20\d\d/.test(el.textContent)) {
        el.textContent = el.textContent.replace(/©\s*20\d\d/, `© ${year}`);
      }
    });
  }

  /* ── 7. IN-FLIGHT REQUEST DEDUPLICATION ─────────────────────────────── */
  const inflightMap = new Map();

  function dedup(key, asyncFn) {
    const k = String(key);
    if (inflightMap.has(k)) {
      return inflightMap.get(k);
    }
    const promise = Promise.resolve()
      .then(asyncFn)
      .finally(() => inflightMap.delete(k));
    inflightMap.set(k, promise);
    return promise;
  }

  function fetchDedup(url, options = {}) {
    const method = String(options.method || 'GET').toUpperCase();
    if (method !== 'GET' && method !== 'HEAD') {
      return fetch(url, options);
    }
    const key = `fetch:${method}:${url}`;
    return dedup(key, () => fetch(url, options)).then(res => (typeof res?.clone === 'function' ? res.clone() : res));
  }

  /* ── 8. VIRTUAL SCROLLING ENGINE (LISTS & TABLES) ───────────────────── */
  function computeVirtualRange(total, itemHeight, scrollTop, viewportHeight, overscan = 6) {
    const safeHeight = Math.max(24, Number(itemHeight) || 64);
    const start = Math.max(0, Math.floor(Math.max(0, scrollTop) / safeHeight) - overscan);
    const visibleCount = Math.ceil(Math.max(200, viewportHeight) / safeHeight) + overscan * 2;
    const end = Math.min(total, start + visibleCount);
    return {
      start,
      end,
      topPad: start * safeHeight,
      bottomPad: Math.max(0, (total - end) * safeHeight)
    };
  }

  function mountVirtualList(container, options = {}) {
    if (!container) return () => {};
    if (typeof container._acVirtualCleanup === 'function') {
      container._acVirtualCleanup();
      container._acVirtualCleanup = null;
    }

    const items = Array.isArray(options.items) ? options.items : [];
    const itemHeight = Math.max(24, Number(options.itemHeight) || 68);
    const overscan = Math.max(2, Number(options.overscan) || 6);
    const threshold = Math.max(5, Number(options.threshold) || 25);
    const mode = options.mode === 'table' ? 'table' : 'list';
    const colSpan = Number(options.colSpan) || 4;
    const renderItem = options.renderItem;
    const onRenderSlice = options.onRenderSlice;

    if (typeof renderItem !== 'function') return () => {};

    // Small lists render directly without virtual spacer overhead
    if (items.length <= threshold) {
      container.innerHTML = items.map((item, idx) => renderItem(item, idx)).join('');
      if (typeof onRenderSlice === 'function') onRenderSlice(container, items, 0);
      return () => {};
    }

    let lastRangeKey = '';
    let rafId = null;

    function renderWindow() {
      rafId = null;
      const rect = typeof container.getBoundingClientRect === 'function'
        ? container.getBoundingClientRect()
        : { top: 0 };
      const viewportH = window.innerHeight || 800;
      const offsetIntoList = Math.max(0, -rect.top);
      const { start, end, topPad, bottomPad } = computeVirtualRange(
        items.length,
        itemHeight,
        offsetIntoList,
        viewportH,
        overscan
      );

      const rangeKey = `${start}:${end}:${items.length}`;
      if (rangeKey === lastRangeKey) return;
      lastRangeKey = rangeKey;

      const slice = items.slice(start, end);
      const sliceHtml = slice.map((item, idx) => renderItem(item, start + idx)).join('');

      if (mode === 'table') {
        const topRow = topPad > 0 ? `<tr class="ac-vspacer" aria-hidden="true"><td colspan="${colSpan}" style="height:${topPad}px"></td></tr>` : '';
        const botRow = bottomPad > 0 ? `<tr class="ac-vspacer" aria-hidden="true"><td colspan="${colSpan}" style="height:${bottomPad}px"></td></tr>` : '';
        container.innerHTML = topRow + sliceHtml + botRow;
      } else {
        const spacerTag = container.tagName === 'UL' || container.tagName === 'OL' ? 'li' : 'div';
        const topEl = topPad > 0 ? `<${spacerTag} class="ac-vspacer" aria-hidden="true" style="height:${topPad}px"></${spacerTag}>` : '';
        const botEl = bottomPad > 0 ? `<${spacerTag} class="ac-vspacer" aria-hidden="true" style="height:${bottomPad}px"></${spacerTag}>` : '';
        container.innerHTML = topEl + sliceHtml + botEl;
      }

      if (typeof onRenderSlice === 'function') {
        onRenderSlice(container, slice, start);
      }
    }

    function scheduleRender() {
      if (rafId !== null) return;
      const raf = typeof window.requestAnimationFrame === 'function'
        ? window.requestAnimationFrame.bind(window)
        : fn => setTimeout(fn, 16);
      rafId = raf(renderWindow);
    }

    renderWindow();
    window.addEventListener('scroll', scheduleRender, { passive: true });
    window.addEventListener('resize', scheduleRender, { passive: true });

    const cleanup = () => {
      window.removeEventListener('scroll', scheduleRender);
      window.removeEventListener('resize', scheduleRender);
      if (rafId !== null && typeof window.cancelAnimationFrame === 'function') {
        window.cancelAnimationFrame(rafId);
      }
      rafId = null;
    };
    container._acVirtualCleanup = cleanup;
    return cleanup;
  }

  /* ── 9. ERROR STATES WITH RETRY ─────────────────────────────────────── */
  function buildErrorState(opts = {}) {
    const tag = opts.tag || 'div';
    const title = opts.title || 'Something went wrong';
    const description = opts.description || 'We could not load this section right now. Please try again.';
    const retryText = opts.retryText || 'Retry';
    const retryId = opts.retryId || `acRetry_${Math.random().toString(36).slice(2, 9)}`;
    const compactCls = opts.compact ? ' compact' : '';

    return {
      retryId,
      html: `<${tag} class="ac-error-state${compactCls}" role="alert" aria-live="assertive">
        <div class="ac-error-icon"><i class="fas fa-triangle-exclamation" aria-hidden="true"></i></div>
        <h3 class="ac-error-title">${escHtml(title)}</h3>
        <p class="ac-error-desc">${escHtml(description)}</p>
        <div class="ac-empty-actions">
          <button type="button" class="ac-retry-btn" id="${escHtml(retryId)}">
            <i class="fas fa-rotate-right" aria-hidden="true"></i> ${escHtml(retryText)}
          </button>
        </div>
      </${tag}>`
    };
  }

  function renderErrorState(container, opts = {}) {
    if (!container) return;
    if (typeof container._acVirtualCleanup === 'function') {
      container._acVirtualCleanup();
      container._acVirtualCleanup = null;
    }
    const built = buildErrorState(opts);
    container.innerHTML = built.html;
    if (typeof opts.onRetry === 'function') {
      const btn = container.querySelector ? container.querySelector(`#${built.retryId}`) : document.getElementById(built.retryId);
      if (btn) {
        btn.addEventListener('click', () => {
          btn.disabled = true;
          opts.onRetry();
        });
      }
    }
  }

  /* ── 10. CLIENT-SIDE INPUT VALIDATION ───────────────────────────────── */
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  const PHONE_RE = /^\+?[0-9\s-]{10,15}$/;

  const validate = {
    isEmail(value) {
      const s = String(value ?? '').trim();
      return s.length <= 254 && EMAIL_RE.test(s);
    },
    isPhone(value) {
      const s = String(value ?? '').trim();
      const digits = s.replace(/\D/g, '');
      return PHONE_RE.test(s) && digits.length >= 10 && digits.length <= 15;
    },
    isUrl(value) {
      try {
        const u = new URL(String(value ?? '').trim());
        return u.protocol === 'https:' || u.protocol === 'http:';
      } catch {
        return false;
      }
    },
    isLength(value, min = 1, max = 4000) {
      const len = String(value ?? '').trim().length;
      return len >= min && len <= max;
    },
    isCgpa(value) {
      const n = Number(value);
      return Number.isFinite(n) && n >= 0 && n <= 10;
    },
    validateField(field) {
      if (!field || field.disabled || field.type === 'hidden') return { valid: true, message: '' };
      const val = String(field.value ?? '').trim();
      const required = field.hasAttribute('required');

      if (required && !val) {
        return { valid: false, message: 'This field is required.' };
      }
      if (!val) return { valid: true, message: '' };

      const type = (field.getAttribute('type') || '').toLowerCase();
      if (type === 'email' && !validate.isEmail(val)) {
        return { valid: false, message: 'Please enter a valid email address.' };
      }
      if (type === 'tel' && !validate.isPhone(val)) {
        return { valid: false, message: 'Please enter a valid 10-digit phone number.' };
      }
      if (type === 'url' && !validate.isUrl(val)) {
        return { valid: false, message: 'Please enter a valid http(s) URL.' };
      }
      const minLen = Number(field.getAttribute('minlength'));
      if (Number.isFinite(minLen) && minLen > 0 && val.length < minLen) {
        return { valid: false, message: `Please enter at least ${minLen} characters.` };
      }
      const maxLen = Number(field.getAttribute('maxlength'));
      if (Number.isFinite(maxLen) && maxLen > 0 && val.length > maxLen) {
        return { valid: false, message: `Maximum ${maxLen} characters allowed.` };
      }
      const pat = field.getAttribute('pattern');
      if (pat) {
        try {
          if (!new RegExp(`^(?:${pat})$`).test(val)) {
            return { valid: false, message: field.getAttribute('title') || 'Please match the requested format.' };
          }
        } catch {}
      }
      return { valid: true, message: '' };
    },
    showFieldError(field, message) {
      if (!field) return;
      field.setAttribute('aria-invalid', 'true');
      field.classList.add('ac-input-invalid');
      const errId = `${field.id || field.name || 'field'}-ac-err`;
      let errEl = field.parentElement?.querySelector?.(`.ac-field-error[data-for="${errId}"]`);
      if (!errEl && field.parentElement && typeof document.createElement === 'function') {
        errEl = document.createElement('span');
        errEl.className = 'ac-field-error';
        errEl.dataset.for = errId;
        errEl.id = errId;
        errEl.setAttribute('role', 'alert');
        field.parentElement.appendChild(errEl);
      }
      if (errEl) {
        errEl.textContent = message;
        field.setAttribute('aria-describedby', errId);
      }
    },
    clearFieldError(field) {
      if (!field) return;
      field.removeAttribute('aria-invalid');
      field.classList.remove('ac-input-invalid');
      const errId = `${field.id || field.name || 'field'}-ac-err`;
      const errEl = field.parentElement?.querySelector?.(`.ac-field-error[data-for="${errId}"]`);
      if (errEl) errEl.remove();
    },
    getFieldLabel(field, form) {
      if (!field) return 'Field';
      if (field.id && form?.querySelector) {
        const lbl = form.querySelector(`label[for="${field.id}"]`);
        if (lbl?.textContent) return lbl.textContent.replace(/\s*\*\s*$/, '').trim();
      }
      const aria = field.getAttribute?.('aria-label');
      if (aria) return aria.trim();
      const ph = field.getAttribute?.('placeholder');
      if (ph) return ph.replace(/\.+$/, '').trim();
      const raw = field.name || field.id || 'This field';
      return raw.replace(/[-_]+/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    },
    clearFormErrorSummary(form) {
      if (!form || typeof form.querySelector !== 'function') return;
      const existing = form.querySelector('.ac-form-error-summary');
      if (existing) existing.remove();
    },
    showFormErrorSummary(form, errors) {
      if (!form || !Array.isArray(errors) || !errors.length || typeof document.createElement !== 'function') return null;
      validate.clearFormErrorSummary(form);
      const box = document.createElement('div');
      box.className = 'ac-form-error-summary';
      box.setAttribute('role', 'alert');
      box.setAttribute('aria-live', 'assertive');
      box.setAttribute('tabindex', '-1');
      const heading = errors.length === 1
        ? 'Please fix the following error before submitting:'
        : `Please fix the following ${errors.length} errors before submitting:`;
      const itemsHtml = errors.map((err, idx) =>
        `<li><button type="button" data-ac-err-idx="${idx}"><strong>${escHtml(err.label)}:</strong> ${escHtml(err.message)}</button></li>`
      ).join('');
      box.innerHTML = `<div class="ac-form-error-summary-head"><span><i class="fas fa-circle-exclamation" aria-hidden="true"></i> ${escHtml(heading)}</span><button type="button" class="ac-form-error-summary-close" aria-label="Dismiss form errors">&times;</button></div><ul class="ac-form-error-summary-list">${itemsHtml}</ul>`;
      box.querySelector?.('.ac-form-error-summary-close')?.addEventListener('click', () => box.remove());
      box.querySelectorAll?.('[data-ac-err-idx]')?.forEach(btn => {
        btn.addEventListener('click', () => {
          const idx = Number(btn.getAttribute('data-ac-err-idx'));
          errors[idx]?.field?.focus?.();
        });
      });
      if (typeof form.prepend === 'function') {
        form.prepend(box);
      } else if (typeof form.insertBefore === 'function') {
        form.insertBefore(box, form.firstChild || null);
      } else if (typeof form.appendChild === 'function') {
        form.appendChild(box);
      }
      return box;
    },
    validateForm(form) {
      if (!form || typeof form.querySelectorAll !== 'function') return true;
      const fields = form.querySelectorAll('input, textarea, select');
      let firstInvalid = null;
      const errors = [];
      fields.forEach(field => {
        const res = validate.validateField(field);
        if (!res.valid) {
          validate.showFieldError(field, res.message);
          errors.push({
            field,
            label: validate.getFieldLabel(field, form),
            message: res.message
          });
          if (!firstInvalid) firstInvalid = field;
        } else {
          validate.clearFieldError(field);
        }
      });
      if (errors.length) {
        validate.showFormErrorSummary(form, errors);
        if (firstInvalid && typeof firstInvalid.focus === 'function') {
          firstInvalid.focus();
        }
        return false;
      }
      validate.clearFormErrorSummary(form);
      return true;
    }
  };

  function initFormValidation() {
    document.addEventListener('blur', event => {
      const target = event.target;
      if (!target || !target.matches?.('form:not([data-no-ac-validate]) input, form:not([data-no-ac-validate]) textarea, form:not([data-no-ac-validate]) select')) return;
      const res = validate.validateField(target);
      if (!res.valid) validate.showFieldError(target, res.message);
      else {
        validate.clearFieldError(target);
        const form = target.closest?.('form');
        if (form && !form.querySelector?.('.ac-input-invalid')) {
          validate.clearFormErrorSummary(form);
        }
      }
    }, true);

    document.addEventListener('input', event => {
      const target = event.target;
      if (target && target.classList?.contains('ac-input-invalid')) {
        const res = validate.validateField(target);
        if (res.valid) {
          validate.clearFieldError(target);
          const form = target.closest?.('form');
          if (form && !form.querySelector?.('.ac-input-invalid')) {
            validate.clearFormErrorSummary(form);
          }
        }
      }
    }, true);

    document.addEventListener('submit', event => {
      const form = event.target;
      if (!form || !form.matches?.('form:not([data-no-ac-validate])')) return;
      if (!validate.validateForm(form)) {
        event.preventDefault();
        event.stopImmediatePropagation();
      }
    }, true);
  }

  window.acUI = {
    skeletons: buildSkeletons,
    emptyState: buildEmptyState,
    errorState: buildErrorState,
    renderErrorState,
    pop: popElement,
    toast: showGlobalToast,
    toastWithUndo,
    dedup,
    fetchDedup,
    computeVirtualRange,
    mountVirtualList,
    validate,
    prefersReducedMotion
  };

  function boot() {
    initPageTransitions();
    initMobileMenus();
    syncCopyrightYear();
    initFormValidation();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
