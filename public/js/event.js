/* ════════════════════════════════════════════════════════
   HARDCODED IMAGE MAP
   ─────────────────────────────────────────────────────
   Admin adds an event in admin.html with a title.
   Map the event's Firestore document ID  OR  the exact
   title (lowercased, trimmed) to a local image path here.
   The system checks ID first, then title match.
   
   FORMAT:
     'firestore-doc-id':   'assets/images/events/filename.jpg',
     'exact event title':  'assets/images/events/filename.jpg',

   TIPS:
   • Store event images in  assets/images/events/
   • Use 16:9 or 4:3 images, min 600px wide for best look
   • If no match found, a styled gradient fallback is shown
════════════════════════════════════════════════════════ */
const EVENT_IMAGES = {
  // ── Map by Firestore Document ID (most reliable) ──────
  // 'abc123docid':       'assets/images/events/hackathon-2025.jpg',

  // ── Map by exact lowercase event title ───────────────
  // 'ascent hackathon 2025': 'assets/images/events/hackathon-2025.jpg',
  // 'web dev workshop':      'assets/images/events/webdev-workshop.jpg',
  // 'ai webinar series':     'assets/images/events/ai-webinar.jpg',

  // ── ADD YOUR EVENTS BELOW ─────────────────────────────
  // Copy the event title exactly as typed in admin panel,
  // convert to lowercase, and map to your image file.
  //
  // Example:
  //   'google cloud study jam': 'assets/images/events/cloud-jam.jpg',
  //   'placement bootcamp':     'assets/images/events/placement.jpg',
 'Hidden Leaf Hackathon':  'assets/images/events/Hiddenleaf.webp'
 
};

/* ════════════════════════════════════════════════════════
   CATEGORY → ICON + COLOR CLASS MAP
   Extend this if you add new categories in admin
════════════════════════════════════════════════════════ */
const CAT_META = {
  hackathon:   { icon: 'fas fa-code',           cls: 'fallback-hackathon' },
  workshop:    { icon: 'fas fa-chalkboard-teacher', cls: 'fallback-workshop' },
  webinar:     { icon: 'fas fa-video',           cls: 'fallback-webinar' },
  seminar:     { icon: 'fas fa-microphone-alt',  cls: 'fallback-seminar' },
  competition: { icon: 'fas fa-trophy',          cls: 'fallback-competition' },
  collab:      { icon: 'fas fa-handshake',       cls: 'fallback-collab' },
  collaboration:{ icon: 'fas fa-handshake',      cls: 'fallback-collab' },
  default:     { icon: 'fas fa-calendar-alt',    cls: '' },
};

function getCatMeta(tags) {
  if (!tags || !tags.length) return CAT_META.default;
  const key = (tags[0] || '').toLowerCase().trim();
  return CAT_META[key] || CAT_META.default;
}

function toWebpAsset(url) {
  const s = String(url || '').trim();
  if (/^\/?assets\/images\/.+\.(?:jpe?g|png)$/i.test(s) && !/ascentcirclelogo\.png$/i.test(s)) {
    return s.replace(/\.(?:jpe?g|png)$/i, '.webp');
  }
  return s;
}

function getEventImage(ev) {
  // 1. imageUrl set from admin panel (local path OR https:// URL) — highest priority
  if (ev.imageUrl && ev.imageUrl.trim()) return toWebpAsset(ev.imageUrl);
  // 2. Legacy imgPathRef field
  if (ev.imgPathRef && ev.imgPathRef.trim()) return toWebpAsset(ev.imgPathRef);
  // 3. Check hardcoded map by Firestore document ID
  if (ev.id && EVENT_IMAGES[ev.id]) return toWebpAsset(EVENT_IMAGES[ev.id]);
  // 4. Check hardcoded map by exact lowercase title
  const titleKey = (ev.title || '').toLowerCase().trim();
  if (EVENT_IMAGES[titleKey]) return toWebpAsset(EVENT_IMAGES[titleKey]);
  // 5. No image — use styled fallback
  return null;
}

/* ════════════════════════════════════════════════════
   FIREBASE + APP LOGIC (Initialized in js/firebase-config.js)
════════════════════════════════════════════════════ */

/* ── Loader ── */
window.addEventListener('load', () => {
  setTimeout(() => document.getElementById('page-loader').classList.add('hide'), 800);
  document.body.classList.add('loaded');
});

/* ── Theme ── */
const htmlEl    = document.documentElement;
const themeIcon = document.getElementById('themeIcon');
function applyTheme(t) {
  htmlEl.setAttribute('data-theme', t);
  localStorage.setItem('ac-theme', t);
  themeIcon.className = t === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}
applyTheme(localStorage.getItem('ac-theme') || 'dark');
document.getElementById('themeToggle').addEventListener('click', () =>
  applyTheme(htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark')
);

/* ── Nav ── */
const navAuthBtn = document.getElementById('nav-auth-btn');
auth.onAuthStateChanged(async u => {
  if (navAuthBtn) navAuthBtn.innerHTML = u
    ? '<a href="dashboard.html"><i class="fas fa-tachometer-alt"></i> Dashboard</a>'
    : '<a href="login.html"><i class="fas fa-sign-in-alt"></i> Login</a>';
    
  if (u) {
    const isPhoneAccount = !!u.phoneNumber;
    if (!isPhoneAccount && !u.emailVerified) {
      await auth.signOut();
      window.location.href = 'login.html';
    }
  }
});
document.getElementById('navToggle').addEventListener('click', () =>
  document.getElementById('navLinks').classList.toggle('open')
);
document.querySelectorAll('#navLinks a').forEach(a =>
  a.addEventListener('click', () => document.getElementById('navLinks').classList.remove('open'))
);

/* ── Helpers ── */
function esc(s) {
  return String(s || '').replace(/[&<>"']/g, c =>
    ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[c])
  );
}
function parseDate(d) {
  if (!d) return null;
  if (d && typeof d === 'object' && d.toDate) return d.toDate().getTime();
  if (typeof d === 'number') return d;
  const t = new Date(d).getTime();
  return isNaN(t) ? null : t;
}
function evTs(ev) {
  if (ev.startDate) return parseDate(ev.startDate);
  if (ev.dateYear && ev.dateMonth) return new Date(`${ev.dateYear}-${String(ev.dateMonth).padStart(2, '0')}-01`).getTime();
  if (ev.dateYear) return new Date(`${ev.dateYear}-01-01`).getTime();
  const text = ev.dateText || ev.customDateText || ev.date || '';
  if (text) {
    const matchYear = text.match(/\b(20\d\d)\b/);
    if (matchYear) {
      const yr = parseInt(matchYear[1]);
      const months = ['january','february','march','april','may','june','july','august','september','october','november','december',
                      'jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
      for (let i = 0; i < months.length; i++) {
        if (text.toLowerCase().includes(months[i])) {
          const m = (i % 12) + 1;
          return new Date(`${yr}-${String(m).padStart(2, '0')}-01`).getTime();
        }
      }
      return new Date(`${yr}-01-01`).getTime();
    }
  }
  return 0;
}
function evEndTs(ev) {
  if (ev.endDate) return parseDate(ev.endDate);
  if (ev.dateYear && ev.dateMonth) return new Date(`${ev.dateYear}-${String(ev.dateMonth).padStart(2, '0')}-28`).getTime();
  if (ev.dateYear) return new Date(`${ev.dateYear}-12-31`).getTime();
  const text = ev.dateText || ev.customDateText || ev.date || '';
  if (text) {
    const matchYear = text.match(/\b(20\d\d)\b/);
    if (matchYear) {
      const yr = parseInt(matchYear[1]);
      const months = ['january','february','march','april','may','june','july','august','september','october','november','december',
                      'jan','feb','mar','apr','may','jun','jul','aug','sep','oct','nov','dec'];
      let foundM = -1;
      for (let i = months.length - 1; i >= 0; i--) {
        if (text.toLowerCase().includes(months[i])) {
          foundM = (i % 12) + 1;
          break;
        }
      }
      if (foundM !== -1) {
        return new Date(`${yr}-${String(foundM).padStart(2, '0')}-28`).getTime();
      }
      return new Date(`${yr}-12-31`).getTime();
    }
  }
  return evTs(ev);
}
function deriveStatus(ev) {
  if (ev.statusOverride) return ev.statusOverride;
  const now = Date.now();
  const end = evEndTs(ev);
  if (!end) return ev.status === 'upcoming' ? 'upcoming' : 'completed';
  if (end + 86400000 < now) return 'completed';
  const start = evTs(ev);
  if (start && start <= now && end + 86400000 >= now) return 'live';
  return 'upcoming';
}
function fmtDate(ev) {
  const s = parseDate(ev.startDate), e = parseDate(ev.endDate);
  const opts = { month:'short', day:'numeric', year:'numeric' };
  if (s && e && s !== e) {
    const sd = new Date(s), ed = new Date(e);
    if (sd.getFullYear() === ed.getFullYear() && sd.getMonth() === ed.getMonth())
      return `${sd.toLocaleDateString('en-IN',{month:'short',day:'numeric'})}–${ed.getDate()}, ${ed.getFullYear()}`;
    return `${sd.toLocaleDateString('en-IN',opts)} – ${ed.toLocaleDateString('en-IN',opts)}`;
  }
  if (s) return new Date(s).toLocaleDateString('en-IN', opts);
  return ev.dateText || '';
}
function toast(msg, type = '') {
  const t = document.getElementById('toast');
  t.innerHTML = `<i class="fas fa-${type==='ok'?'check-circle':'info-circle'}"></i> ${msg}`;
  t.className = 'show ' + (type || '');
  clearTimeout(t._t); t._t = setTimeout(() => { t.className = ''; }, 3000);
}

/* ── State ── */
let allEvents = [], activeStatus = 'all', activeCat = 'all', searchQ = '', sortMode = 'newest';

/* ── Build image HTML ── */
function buildImageHTML(ev) {
  const imgSrc = getEventImage(ev);
  if (imgSrc) {
    return `<img src="${esc(imgSrc)}" alt="${esc(ev.title)}" loading="lazy" decoding="async"
      onerror="this.parentNode.innerHTML=buildFallback(${JSON.stringify(ev.tags||[])},${JSON.stringify(ev.title||'')})">`;
  }
  return buildFallback(ev.tags || [], ev.title || '');
}

window.buildFallback = function(tags, title) {
  const meta = getCatMeta(tags);
  const catLabel = tags && tags[0] ? esc(tags[0]) : 'Event';
  return `<div class="event-img-fallback ${meta.cls}">
    <i class="${meta.icon}"></i>
    <span>${esc(title)}</span>
    <span class="fallback-cat">${catLabel}</span>
  </div>`;
};

/* ── Build card HTML ── */
function buildCard(ev, idx = 0) {
  const status      = deriveStatus(ev);
  const statusLabel = { upcoming:'Upcoming', completed:'Completed', live:'🔴 Live Now' }[status];
  const statusCls   = { upcoming:'sb-upcoming', completed:'sb-completed', live:'sb-live' }[status];
  const tags        = ev.tags || (ev.category ? [ev.category] : []);

  let actionHTML;
  if (status !== 'completed' && acWebUrl(ev.registerLink, true))
    actionHTML = `<a class="btn-register" href="${esc(acWebUrl(ev.registerLink, true))}" target="_blank" rel="noopener"><i class="fas fa-external-link-alt"></i> Register Now</a>`;
  else if (status === 'completed')
    actionHTML = `<div class="btn-done"><i class="fas fa-check-circle"></i> Completed</div>`;
  else
    actionHTML = `<div class="btn-soon"><i class="fas fa-clock"></i> Registration Soon</div>`;

  return `
    <div class="event-card${ev.featured?' is-featured':''}" style="animation:fadeUp .4s ease ${idx*.05}s both;" onclick="openDetail('${ev.id}')">
      <div class="card-glare"></div>
      ${ev.featured ? '<div class="featured-pin"><i class="fas fa-star"></i> Featured</div>' : ''}
      <div class="event-img-wrap">
        ${buildImageHTML(ev)}
        <span class="status-badge ${statusCls}">${statusLabel}</span>
      </div>
      <div class="event-body">
        ${tags.length ? `<div class="event-tags">${tags.map(t=>`<span class="event-tag">${esc(t)}</span>`).join('')}</div>` : ''}
        ${ev.partner ? `<div class="event-partner">In partnership with ${esc(ev.partner)}</div>` : ''}
        <div class="event-title">${esc(ev.title)}</div>
        <div class="event-meta">
          <div><i class="fas fa-calendar"></i>${esc(fmtDate(ev))}</div>
          ${ev.location ? `<div><i class="fas fa-map-marker-alt"></i>${esc(ev.location)}</div>` : ''}
          ${ev.description ? `<div><i class="fas fa-info-circle"></i>${esc(ev.description.slice(0,90))}${ev.description.length>90?'…':''}</div>` : ''}
        </div>
        <div class="event-actions">${actionHTML}</div>
      </div>
    </div>`;
}

/* ── Render featured ── */
function renderFeatured() {
  const strip   = document.getElementById('featuredStrip');
  const grid    = document.getElementById('featuredGrid');
  const featured = allEvents.filter(e => e.featured);
  if (!featured.length) { strip.style.display = 'none'; return; }
  strip.style.display = 'block';
  grid.innerHTML = featured.map((e, i) => buildCard(e, i)).join('');
}

/* ── Render main grid ── */
function render() {
  const wrap = document.getElementById('eventsWrap');
  let list = [...allEvents];
  if (activeStatus !== 'all') list = list.filter(e => {
    const s = deriveStatus(e);
    return activeStatus === 'upcoming' ? s === 'upcoming' || s === 'live' : s === activeStatus;
  });
  if (activeCat !== 'all') list = list.filter(e =>
    (e.tags || (e.category ? [e.category] : [])).some(t => t.toLowerCase() === activeCat.toLowerCase())
  );
  if (searchQ) list = list.filter(e =>
    [e.title, e.partner, e.location, e.description].some(f => (f||'').toLowerCase().includes(searchQ))
  );
  if (sortMode === 'oldest') list.sort((a,b) => (parseDate(a.startDate)||0)-(parseDate(b.startDate)||0));
  else if (sortMode === 'az') list.sort((a,b) => (a.title||'').localeCompare(b.title||''));
  else list.sort((a,b) => (parseDate(b.startDate)||0)-(parseDate(a.startDate)||0));
  document.getElementById('resCount').textContent = `${list.length} event${list.length!==1?'s':''}`;
  if (!list.length) {
    const hasFilter = activeStatus !== 'all' || activeCat !== 'all' || !!searchQ;
    wrap.innerHTML = window.acUI
      ? window.acUI.emptyState({
          icon: hasFilter ? 'fas fa-filter-circle-xmark' : 'fas fa-calendar-xmark',
          title: hasFilter ? 'No matching events found' : 'No events scheduled yet',
          description: hasFilter
            ? 'Try clearing your search or switching category and status filters to explore all events.'
            : 'Upcoming workshops, webinars, and hackathons will appear here soon.',
          actionText: hasFilter ? 'Reset Filters' : 'Contact Team',
          actionIcon: hasFilter ? 'fas fa-rotate-left' : 'fas fa-paper-plane',
          actionId: hasFilter ? 'resetEventFiltersBtn' : undefined,
          actionHref: hasFilter ? undefined : 'contact.html'
        })
      : `<div class="empty-state"><i class="fas fa-calendar-xmark"></i><p>No events match your filters.</p></div>`;
    const resetBtn = document.getElementById('resetEventFiltersBtn');
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        activeStatus = 'all'; activeCat = 'all'; searchQ = '';
        const inp = document.getElementById('searchInp');
        if (inp) inp.value = '';
        document.querySelectorAll('[data-fs]').forEach(b => b.classList.toggle('active', b.dataset.fs === 'all'));
        document.querySelectorAll('[data-fc]').forEach(b => b.classList.toggle('active', b.dataset.fc === 'all'));
        render();
      });
    }
    return;
  }
  wrap.innerHTML = `<div class="events-grid">${list.map((e,i) => buildCard(e,i)).join('')}</div>`;
}

/* ── Update hero stats ── */
function updateStats() {
  document.getElementById('hs-total').textContent     = allEvents.length;
  document.getElementById('hs-upcoming').textContent  = allEvents.filter(e => { const s=deriveStatus(e); return s==='upcoming'||s==='live'; }).length;
  document.getElementById('hs-completed').textContent = allEvents.filter(e => deriveStatus(e)==='completed').length;
}

/* ── Build category chips ── */
function buildCatChips() {
  const cats = new Map();
  allEvents.forEach(e => {
    const tags = e.tags || (e.category ? [e.category] : []);
    tags.forEach(t => {
      if (!t) return;
      const clean = t.trim();
      if (!clean) return;
      const lower = clean.toLowerCase();
      // Capitalize first letter of each word beautifully
      const formatted = clean.split(' ').map(w => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()).join(' ');
      cats.set(lower, formatted);
    });
  });
  if (!cats.size) return;
  const wrap = document.getElementById('catChips');
  // Sort category chips alphabetically by display name
  const sortedChips = [...cats.entries()].sort((a, b) => a[1].localeCompare(b[1]));
  wrap.innerHTML = `<span class="filter-lbl">Category</span>
    <button class="fb active" data-fc="all">All</button>
    ${sortedChips.map(([lower, name]) => `<button class="fb" data-fc="${esc(lower)}">${esc(name)}</button>`).join('')}`;
  wrap.querySelectorAll('[data-fc]').forEach(btn => {
    btn.addEventListener('click', () => {
      wrap.querySelectorAll('[data-fc]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active'); activeCat = btn.dataset.fc; render();
    });
  });
}

/* ── Load events from Firestore ── */
async function loadEvents() {
  const wrap = document.getElementById('eventsWrap');
  if (wrap && window.acUI) {
    wrap.innerHTML = window.acUI.skeletons('events', 6);
  }
  try {
    let snap;
    try { snap = await db.collection('events').orderBy('startDate','desc').get(); }
    catch (e) { snap = await db.collection('events').get(); }
    allEvents = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    allEvents.sort((a,b) => (parseDate(b.startDate)||0)-(parseDate(a.startDate)||0));
    updateStats(); buildCatChips(); renderFeatured(); render();
  } catch (err) {
    const wrap = document.getElementById('eventsWrap');
    if (window.acUI?.renderErrorState) {
      window.acUI.renderErrorState(wrap, {
        title: 'Could not load events',
        description: err?.message || 'We ran into a network problem while loading upcoming events.',
        retryText: 'Retry Loading Events',
        onRetry: loadEvents
      });
    } else if (wrap) {
      wrap.innerHTML = `<div class="empty-state"><i class="fas fa-exclamation-triangle"></i><p>Could not load events. Please refresh.</p></div>`;
    }
  }
}

/* ── Filter listeners ── */
document.querySelectorAll('[data-fs]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('[data-fs]').forEach(b => b.classList.remove('active'));
    btn.classList.add('active'); activeStatus = btn.dataset.fs; render();
  });
});
let st;
document.getElementById('searchInp').addEventListener('input', e => {
  clearTimeout(st); st = setTimeout(() => { searchQ = e.target.value.toLowerCase().trim(); render(); }, 200);
});
document.getElementById('sortSel').addEventListener('change', e => { sortMode = e.target.value; render(); });

/* ── Event Detail Modal Logic ── */
window.openDetail = function(id) {
  const ev = allEvents.find(e => e.id === id);
  if (!ev) return;
  
  const modal = document.getElementById('eventDetailModal');
  const img = document.getElementById('dt-img');
  const fallback = document.getElementById('dt-fallback');
  const imgSrc = getEventImage(ev);
  
  if (imgSrc) {
    img.src = imgSrc;
    img.style.display = 'block';
    fallback.style.display = 'none';
  } else {
    img.style.display = 'none';
    fallback.style.display = 'block';
  }
  
  document.getElementById('dt-title').textContent = ev.title || 'Untitled Event';
  document.getElementById('dt-date').textContent = fmtDate(ev) || 'TBD';
  document.getElementById('dt-location').textContent = ev.location || 'Online / TBD';
  document.getElementById('dt-partner').textContent = ev.partner || 'The Ascent Circle';
  document.getElementById('dt-desc').textContent = ev.description || 'No description provided.';
  
  const bWrap = document.getElementById('dt-badges');
  const tags = ev.tags || (ev.category ? [ev.category] : []);
  const status = deriveStatus(ev);
  const statusLabels = { upcoming:'Upcoming', completed:'Completed', live:'🔴 Live Now' };
  const statusCls = { upcoming:'badge-blue', completed:'badge-muted', live:'badge-gold' };
  
  bWrap.innerHTML = `<span class="badge ${statusCls[status]}">${statusLabels[status]}</span>`;
  tags.forEach(t => {
    if (t) bWrap.innerHTML += `<span class="badge badge-blue">${esc(t)}</span>`;
  });
  
  const prizeWrap = document.getElementById('dt-prize-wrap');
  if (ev.prize) {
    prizeWrap.style.display = 'flex';
    document.getElementById('dt-prize').textContent = ev.prize;
  } else {
    prizeWrap.style.display = 'none';
  }
  
  document.getElementById('dt-capacity').textContent = ev.maxParticipants ? `Max capacity: ${ev.maxParticipants}` : 'Unlimited capacity';
  
  const regBtn = document.getElementById('dt-reg-btn');
  if (status !== 'completed' && acWebUrl(ev.registerLink, true)) {
    regBtn.href = acWebUrl(ev.registerLink, true);
    regBtn.classList.remove('disabled');
    regBtn.innerHTML = '<i class="fas fa-external-link-alt"></i> Register Now';
  } else {
    regBtn.href = '#';
    regBtn.classList.add('disabled');
    regBtn.innerHTML = status === 'completed' ? '<i class="fas fa-lock"></i> Registration Closed' : '<i class="fas fa-clock"></i> Coming Soon';
  }
  
  modal.classList.add('open');
}

if (document.getElementById('closeDetailModal')) {
  document.getElementById('closeDetailModal').onclick = () => document.getElementById('eventDetailModal').classList.remove('open');
}
if (document.getElementById('eventDetailModal')) {
  document.getElementById('eventDetailModal').onclick = e => { 
    if(e.target === document.getElementById('eventDetailModal')) 
      document.getElementById('eventDetailModal').classList.remove('open'); 
  };
}

loadEvents();

/* ════════════════════════════════════════════════════════
   SUGGEST AN EVENT
   Submissions go to 'pendingEvents' with status:'pending'
   Admin can approve → moves to 'events' collection
════════════════════════════════════════════════════════ */
let currentSugUser = null;
auth.onAuthStateChanged(u => { currentSugUser = u; });

const openSuggestBtn = document.getElementById('openSuggestModal');
if (openSuggestBtn) {
  openSuggestBtn.addEventListener('click', () => {
    renderSuggestForm();
    const sugModal = document.getElementById('suggestModal');
    if (sugModal) sugModal.classList.add('open');
  });
}
const closeSuggestBtn = document.getElementById('closeSuggestModal');
if (closeSuggestBtn) {
  closeSuggestBtn.addEventListener('click', () => {
    const sugModal = document.getElementById('suggestModal');
    if (sugModal) sugModal.classList.remove('open');
  });
}
const sugModalEl = document.getElementById('suggestModal');
if (sugModalEl) {
  sugModalEl.addEventListener('click', e => {
    if (e.target === sugModalEl)
      sugModalEl.classList.remove('open');
  });
}

// ════════════════════════════════════════════════════════
// 3D PARALLAX & TILT INTERACTION (PREMIUM CARD & PREVIEW)
// ════════════════════════════════════════════════════════
document.addEventListener('mousemove', e => {
  const card = e.target && typeof e.target.closest === 'function' ? e.target.closest('.event-card') : null;
  if (!card) return;
  
  const rect = card.getBoundingClientRect();
  const x = e.clientX - rect.left;
  const y = e.clientY - rect.top;
  const xc = rect.width / 2;
  const yc = rect.height / 2;
  const dx = x - xc;
  const dy = y - yc;
  
  // Rotate max 8 degrees for a premium elegant tactile 3D movement
  const rx = -(dy / yc) * 8;
  const ry = (dx / xc) * 8;
  
  card.style.transform = `perspective(1000px) rotateX(${rx}deg) rotateY(${ry}deg) translateY(-8px) scale3d(1.02, 1.02, 1.02)`;
  card.style.boxShadow = '0 25px 55px rgba(0, 0, 0, 0.45), 0 0 25px rgba(91, 168, 245, 0.25)';
  
  const glare = card.querySelector('.card-glare');
  if (glare) {
    const px = (x / rect.width) * 100;
    const py = (y / rect.height) * 100;
    glare.style.background = `radial-gradient(circle at ${px}% ${py}%, rgba(255, 255, 255, 0.16) 0%, transparent 65%)`;
  }
});

document.addEventListener('mouseleave', e => {
  const card = e.target && typeof e.target.closest === 'function' ? e.target.closest('.event-card') : null;
  if (!card) return;
  card.style.transform = '';
  card.style.boxShadow = '';
  const glare = card.querySelector('.card-glare');
  if (glare) glare.style.background = '';
}, true);

function renderSuggestForm() {
  const body = document.getElementById('sugBody');
  if (!body) return;
  if (!currentSugUser) {
    body.innerHTML = `
      <div class="sug-login-note">
        <i class="fas fa-lock" style="font-size:2rem;opacity:.35;display:block;margin-bottom:.8rem;"></i>
        <strong>Login required</strong> to suggest an event.<br>
        <a href="login.html">Sign in</a> or <a href="signup.html">create an account</a> to continue.
      </div>`;
    return;
  }
  body.innerHTML = `
    <p style="font-size:.85rem;color:var(--muted);margin-bottom:1.2rem;line-height:1.7;">
      <i class="fas fa-info-circle" style="color:var(--blue-light);margin-right:.35rem;"></i>
      Your suggestion will be reviewed by our team before being published.
    </p>
    <div class="sug-group">
      <label>Event Title <span style="color:var(--red);">*</span></label>
      <input id="sg-title" placeholder="e.g. National Hackathon 2025">
    </div>
    <div class="sug-row">
      <div class="sug-group">
        <label>Category / Tags</label>
        <input id="sg-tags" placeholder="Hackathon, Workshop…">
      </div>
      <div class="sug-group">
        <label>Expected Date</label>
        <input id="sg-date" placeholder="e.g. June 2025 or TBD">
      </div>
    </div>
    <div class="sug-row">
      <div class="sug-group">
        <label>Location</label>
        <input id="sg-location" placeholder="Online / City, Venue">
      </div>
      <div class="sug-group">
        <label>Organiser / Partner</label>
        <input id="sg-partner" placeholder="Google, IIT Delhi…">
      </div>
    </div>
    <div class="sug-group">
      <label>Registration / Info Link</label>
      <input id="sg-link" type="url" placeholder="https://…">
    </div>
    <div class="sug-group">
      <label>Description</label>
      <textarea id="sg-desc" placeholder="Brief description of the event…"></textarea>
    </div>
    <div class="sug-footer">
      <button class="sug-cancel" id="sgCancelBtn">Cancel</button>
      <button class="sug-submit" id="sgSubmitBtn"><i class="fas fa-paper-plane"></i> Submit Suggestion</button>
    </div>`;

  document.getElementById('sgCancelBtn').addEventListener('click', () =>
    document.getElementById('suggestModal').classList.remove('open'));

  document.getElementById('sgSubmitBtn').addEventListener('click', submitSuggestion);
}

async function submitSuggestion() {
  const title = (document.getElementById('sg-title').value || '').trim();
  if (!title) { toast('Event title is required', ''); return; }

  const btn = document.getElementById('sgSubmitBtn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner" style="animation:spin 1s linear infinite;"></i> Submitting…';

  try {
    const tags = (document.getElementById('sg-tags').value || '')
      .split(',').map(t => t.trim()).filter(Boolean);

    await db.collection('event-proposals').add({
      title,
      tags,
      dateText       : document.getElementById('sg-date').value.trim()     || null,
      location       : document.getElementById('sg-location').value.trim() || null,
      venue          : document.getElementById('sg-location').value.trim() || null,
      partner        : document.getElementById('sg-partner').value.trim()  || null,
      registerLink   : document.getElementById('sg-link').value.trim()     || null,
      regLink        : document.getElementById('sg-link').value.trim()     || null,
      description    : document.getElementById('sg-desc').value.trim()     || null,
      desc           : document.getElementById('sg-desc').value.trim()     || null,
      status         : 'pending',
      proposedBy     : currentSugUser.displayName || currentSugUser.email || 'User',
      proposedById   : currentSugUser.uid,
      createdAt      : firebase.firestore.FieldValue.serverTimestamp()
    });

    document.getElementById('sugBody').innerHTML = `
      <div style="text-align:center;padding:2rem 1rem;">
        <i class="fas fa-check-circle" style="font-size:3rem;color:var(--green);display:block;margin-bottom:1rem;"></i>
        <div style="font-family:var(--font-display);font-size:1.3rem;color:var(--navy);margin-bottom:.5rem;">Thank you!</div>
        <p style="color:var(--muted);font-size:.9rem;line-height:1.7;">
          Your event suggestion has been submitted.<br>
          Our team will review it and publish it if it meets our guidelines.
        </p>
        <button class="sug-submit" style="margin-top:1.4rem;" onclick="document.getElementById('suggestModal').classList.remove('open')">
          Close
        </button>
      </div>`;
    toast('Suggestion submitted! ✓', 'ok');
  } catch (err) {
    toast('Error: ' + err.message, '');
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Suggestion';
  }
}

// Spin animation for loading states
const style = document.createElement('style');
style.textContent = '@keyframes spin { from{transform:rotate(0deg)} to{transform:rotate(360deg)} }';
document.head.appendChild(style);