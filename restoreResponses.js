const fs = require('fs');

const detailContent = fs.readFileSync('public/project-detail.html', 'utf8');
const headLines = detailContent.split('\n').slice(0, 95);

// Change the title
for (let i = 0; i < headLines.length; i++) {
  if (headLines[i].includes('<title>Project Details')) {
    headLines[i] = '  <title>Project Responses | The Ascent Circle</title>';
  }
}

const bodyContent = `
    /* Topbar */
    .topbar {
      position: sticky; top: 0; z-index: 200;
      background: var(--card); border-bottom: 1px solid var(--border);
      box-shadow: var(--shadow-sm); padding: 0 2rem;
      display: flex; align-items: center; justify-content: space-between; height: 64px;
    }
    .topbar-left { display: flex; align-items: center; gap: 1rem; }
    .back-btn {
      display: inline-flex; align-items: center; gap: 0.5rem;
      padding: 0.5rem 1rem; border-radius: 8px;
      background: var(--bg2); border: 1px solid var(--border2);
      color: var(--muted); font-family: var(--f-body);
      font-size: 0.85rem; font-weight: 600; text-decoration: none;
      transition: background 0.2s, color 0.2s;
    }
    .back-btn:hover { background: var(--sky); color: var(--blue); border-color: var(--blue); }
    .topbar-title { font-family: var(--f-display); font-size: 1.15rem; color: var(--navy); }
    .topbar-right { display: flex; align-items: center; gap: 0.75rem; }
    .theme-toggle {
      width: 38px; height: 38px; border-radius: 50%;
      background: var(--sky); border: 1.5px solid var(--border2);
      color: var(--blue); font-size: 0.95rem; cursor: pointer;
      display: flex; align-items: center; justify-content: center;
      transition: background 0.2s, transform 0.2s;
    }
    .theme-toggle:hover { transform: rotate(20deg) scale(1.1); }

    /* Page */
    .page-wrap { max-width: 1100px; margin: 0 auto; padding: 2rem 1.5rem 4rem; }

    /* Project Hero */
    .project-hero {
      background: linear-gradient(135deg, #0b2240 0%, #123460 60%, #0f4d8a 100%);
      border-radius: 20px; padding: 2rem; position: relative; overflow: hidden;
      margin-bottom: 1.5rem;
    }
    .project-hero::before {
      content: ''; position: absolute; inset: 0;
      background-image: linear-gradient(rgba(255,255,255,0.03) 1px, transparent 1px),
                        linear-gradient(90deg, rgba(255,255,255,0.03) 1px, transparent 1px);
      background-size: 36px 36px;
    }
    .hero-mesh { position: absolute; inset: 0; pointer-events: none; }
    .mesh-blob { position: absolute; border-radius: 50%; filter: blur(50px); opacity: 0.15; animation: blobFloat 12s ease-in-out infinite; }
    .mesh-blob:nth-child(1) { width: 200px; height: 200px; background: #2d8dd9; top: -50px; right: -30px; }
    .mesh-blob:nth-child(2) { width: 150px; height: 150px; background: #f5a623; bottom: -40px; left: 30%; animation-delay: -5s; opacity: 0.1; }
    @keyframes blobFloat { 0%,100%{transform:translate(0,0)} 50%{transform:translate(12px,-16px)} }
    .hero-inner { position: relative; z-index: 1; }
    .hero-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 1rem; flex-wrap: wrap; }
    .hero-left { flex: 1; }
    .project-status-badge {
      display: inline-flex; align-items: center; gap: 0.3rem;
      padding: 0.22rem 0.8rem; border-radius: 50px;
      font-size: 0.7rem; font-weight: 700; letter-spacing: 0.06em;
      text-transform: uppercase; margin-bottom: 0.6rem;
    }
    .status-recruiting { background: var(--green-light); color: var(--green); }
    .status-inprogress { background: var(--gold-light); color: #c47a00; }
    .status-completed  { background: rgba(255,255,255,0.1); color: rgba(255,255,255,0.6); }
    [data-theme="dark"] .status-inprogress { color: var(--gold); }
    .hero-title { font-family: var(--f-display); font-size: clamp(1.3rem,2.5vw,1.8rem); color: #fff; line-height: 1.2; margin-bottom: 0.5rem; }
    .hero-desc { color: rgba(255,255,255,0.65); font-size: 0.88rem; line-height: 1.7; margin-bottom: 0.8rem; }
    .hero-skills { display: flex; flex-wrap: wrap; gap: 0.35rem; }
    .skill-tag {
      padding: 0.2rem 0.7rem; border-radius: 50px;
      background: rgba(255,255,255,0.12); border: 1px solid rgba(255,255,255,0.2);
      color: rgba(255,255,255,0.88); font-size: 0.7rem; font-weight: 700;
    }
    .hero-stats { display: flex; gap: 1.2rem; align-items: center; flex-wrap: wrap; }
    .hero-stat-box {
      background: rgba(255,255,255,0.1); border: 1px solid rgba(255,255,255,0.15);
      border-radius: 10px; padding: 0.6rem 1rem; text-align: center; min-width: 70px;
    }
    .hero-stat-num { font-family: var(--f-display); font-size: 1.4rem; color: var(--gold); font-weight: 700; }
    .hero-stat-label { font-size: 0.65rem; color: rgba(255,255,255,0.5); text-transform: uppercase; letter-spacing: 0.08em; }

    /* Stats row */
    .stats-row { display: flex; gap: 1rem; margin-bottom: 1.5rem; flex-wrap: wrap; }
    .stat-card {
      flex: 1; min-width: 110px;
      background: var(--card); border: 1px solid var(--border);
      border-radius: 14px; padding: 1rem 1.2rem;
      box-shadow: var(--shadow-sm); text-align: center;
      animation: fadeUp 0.5s cubic-bezier(.2,.8,.3,1) both;
    }
    @keyframes fadeUp { from{opacity:0;transform:translateY(14px)} to{opacity:1;transform:none} }
    .stat-card-num { font-family: var(--f-display); font-size: 1.6rem; font-weight: 700; }
    .stat-card-num.total   { color: var(--blue); }
    .stat-card-num.pending { color: var(--orange); }
    .stat-card-num.accepted{ color: var(--green); }
    .stat-card-num.rejected{ color: var(--red); }
    .stat-card-label { font-size: 0.72rem; color: var(--muted); text-transform: uppercase; letter-spacing: 0.07em; margin-top: 0.2rem; }

    /* Toolbar */
    .toolbar {
      display: flex; align-items: center; justify-content: space-between;
      flex-wrap: wrap; gap: 0.75rem; margin-bottom: 1.2rem;
    }
    .filter-tabs { display: flex; gap: 0.4rem; flex-wrap: wrap; }
    .ftab {
      padding: 0.45rem 1rem; border-radius: 8px;
      border: 1.5px solid var(--border2); background: var(--bg2);
      font-family: var(--f-body); font-size: 0.82rem; font-weight: 600;
      color: var(--muted); cursor: pointer; transition: all 0.2s;
    }
    .ftab:hover { border-color: var(--blue); color: var(--blue); background: var(--sky); }
    .ftab.active { background: var(--navy); color: #fff; border-color: var(--navy); }
    .search-wrap { position: relative; }
    .search-wrap i { position: absolute; left: 0.75rem; top: 50%; transform: translateY(-50%); color: var(--muted); font-size: 0.82rem; }
    .search-input {
      padding: 0.5rem 1rem 0.5rem 2.1rem; border-radius: 8px;
      border: 1.5px solid var(--border2); background: var(--card);
      font-family: var(--f-body); font-size: 0.85rem; color: var(--text);
      width: 200px; outline: none; transition: border-color 0.2s, width 0.3s;
    }
    .search-input:focus { border-color: var(--blue-light); width: 240px; }
    .search-input::placeholder { color: var(--muted); opacity: 0.6; }

    /* Export btn */
    .export-btn {
      display: inline-flex; align-items: center; gap: 0.4rem;
      padding: 0.5rem 1rem; border-radius: 8px;
      background: var(--bg2); border: 1.5px solid var(--border2);
      color: var(--muted); font-family: var(--f-body); font-size: 0.82rem; font-weight: 600;
      cursor: pointer; transition: background 0.2s, color 0.2s;
    }
    .export-btn:hover { background: var(--green-light); color: var(--green); border-color: var(--green); }

    /* Application Cards Grid */
    .apps-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(320px, 1fr)); gap: 1rem; }

    /* Application Card */
    .app-card {
      background: var(--card); border: 1px solid var(--border);
      border-radius: 16px; overflow: hidden; box-shadow: var(--shadow-sm);
      transition: box-shadow 0.2s, transform 0.2s;
      animation: fadeUp 0.45s cubic-bezier(.2,.8,.3,1) both;
    }
    .app-card:hover { box-shadow: var(--shadow-md); transform: translateY(-2px); }
    .app-card-stripe { height: 4px; }
    .stripe-pending  { background: linear-gradient(90deg, var(--orange), var(--gold)); }
    .stripe-accepted { background: linear-gradient(90deg, var(--green), #0dd680); }
    .stripe-rejected { background: linear-gradient(90deg, var(--red), #ff8080); }

    .app-card-body { padding: 1.2rem 1.3rem; }
    .app-card-top { display: flex; align-items: flex-start; justify-content: space-between; gap: 0.5rem; margin-bottom: 0.9rem; }
    .app-avatar {
      width: 44px; height: 44px; border-radius: 50%;
      background: linear-gradient(135deg, var(--blue), var(--navy-mid));
      color: #fff; display: flex; align-items: center; justify-content: center;
      font-family: var(--f-display); font-size: 1rem; font-weight: 700; flex-shrink: 0;
    }
    .app-name { font-size: 0.95rem; font-weight: 700; color: var(--navy); }
    .app-role { font-size: 0.78rem; color: var(--muted); margin-top: 0.1rem; }
    .app-status-pill {
      padding: 0.2rem 0.7rem; border-radius: 50px;
      font-size: 0.68rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em;
      white-space: nowrap; flex-shrink: 0;
    }
    .pill-pending  { background: var(--orange-light); color: var(--orange); }
    .pill-accepted { background: var(--green-light);  color: var(--green); }
    .pill-rejected { background: var(--red-light);    color: var(--red); }

    /* Contact chips */
    .contact-row { display: flex; gap: 0.4rem; flex-wrap: wrap; margin-bottom: 0.8rem; }
    .contact-chip {
      display: inline-flex; align-items: center; gap: 0.35rem;
      padding: 0.28rem 0.7rem; border-radius: 7px;
      background: var(--sky); border: 1px solid rgba(45,141,217,0.18);
      color: var(--blue); font-size: 0.74rem; font-weight: 600;
      text-decoration: none; transition: background 0.2s;
    }
    .contact-chip:hover { background: var(--sky-mid); }

    /* Social chips */
    .social-row { display: flex; gap: 0.35rem; flex-wrap: wrap; margin-bottom: 0.8rem; }
    .soc-chip {
      display: inline-flex; align-items: center; gap: 0.3rem;
      padding: 0.25rem 0.65rem; border-radius: 7px;
      font-size: 0.72rem; font-weight: 600; text-decoration: none;
      transition: opacity 0.2s, transform 0.15s;
    }
    .soc-chip:hover { opacity: 0.85; transform: translateY(-1px); }
    .soc-chip.li { background: #0077b5; color: #fff; }
    .soc-chip.gh { background: #24292e; color: #fff; }
    [data-theme="dark"] .soc-chip.gh { background: #444d56; }
    .soc-chip.ig { background: linear-gradient(135deg,#f58529,#dd2a7b,#8134af); color: #fff; }

    /* Academic badges */
    .academic-row { display: flex; gap: 0.35rem; flex-wrap: wrap; margin-bottom: 0.8rem; }
    .acad-tag {
      display: inline-flex; align-items: center; gap: 0.3rem;
      padding: 0.22rem 0.65rem; border-radius: 6px;
      background: var(--bg2); border: 1px solid var(--border);
      color: var(--muted); font-size: 0.72rem; font-weight: 600;
    }

    /* Message */
    .app-message {
      font-size: 0.84rem; color: var(--muted); line-height: 1.65;
      background: var(--bg2); border-radius: 8px; padding: 0.65rem 0.8rem;
      margin-bottom: 0.8rem; border-left: 3px solid var(--border2);
    }
    .message-toggle { font-size: 0.75rem; color: var(--blue); cursor: pointer; background: none; border: none; font-family: var(--f-body); font-weight: 600; padding: 0; }

    /* Portfolio */
    .portfolio-link {
      display: inline-flex; align-items: center; gap: 0.35rem;
      font-size: 0.78rem; color: var(--blue); font-weight: 600;
      text-decoration: none; margin-bottom: 0.8rem;
    }
    .portfolio-link:hover { text-decoration: underline; }

    /* Action Buttons */
    .app-actions { display: flex; gap: 0.5rem; padding-top: 0.8rem; border-top: 1px solid var(--border); }
    .action-btn {
      flex: 1; padding: 0.6rem 0.5rem; border-radius: 8px; border: none;
      font-family: var(--f-body); font-size: 0.82rem; font-weight: 700;
      cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 0.35rem;
      transition: background 0.2s, transform 0.15s;
    }
    .action-btn:hover:not(:disabled) { transform: translateY(-1px); }
    .action-btn:disabled { opacity: 0.45; cursor: not-allowed; transform: none; }
    .accept-btn { background: var(--green-light); color: var(--green); }
    .accept-btn:hover:not(:disabled) { background: var(--green); color: #fff; }
    .reject-btn { background: var(--red-light); color: var(--red); }
    .reject-btn:hover:not(:disabled) { background: var(--red); color: #fff; }
    .msg-btn { background: var(--sky); color: var(--blue); }
    .msg-btn:hover:not(:disabled) { background: var(--sky-mid); }

    /* Applied date */
    .app-date { font-size: 0.72rem; color: var(--muted); opacity: 0.7; text-align: right; margin-top: 0.4rem; }

    /* Empty / Error */
    .empty-state { text-align: center; padding: 4rem 2rem; }
    .empty-icon { width: 72px; height: 72px; border-radius: 50%; background: var(--sky); margin: 0 auto 1.2rem; display: flex; align-items: center; justify-content: center; font-size: 1.8rem; color: var(--blue); }
    .empty-state h3 { font-family: var(--f-display); color: var(--navy); margin-bottom: 0.5rem; }
    .empty-state p { color: var(--muted); font-size: 0.88rem; }

    /* Access denied */
    .access-denied {
      max-width: 440px; margin: 6rem auto;
      background: var(--red-light); border: 1px solid rgba(232,64,64,0.2);
      border-radius: 16px; padding: 2.5rem; text-align: center; color: var(--red);
    }
    .access-denied i { font-size: 2.5rem; margin-bottom: 1rem; }
    .access-denied h3 { font-family: var(--f-display); margin-bottom: 0.5rem; }
    .access-denied p { font-size: 0.9rem; opacity: 0.85; }

    /* Skeleton */
    .skel-card { background: var(--card); border: 1px solid var(--border); border-radius: 16px; padding: 1.2rem 1.3rem; }
    .skel { background: var(--border2); border-radius: 6px; animation: shimmer 1.4s infinite; }
    @keyframes shimmer { 0%,100%{opacity:.5} 50%{opacity:1} }

    @media (max-width: 700px) {
      .page-wrap { padding: 1rem 1rem 3rem; }
      .topbar { padding: 0 1rem; }
      .stats-row { gap: 0.6rem; }
      .apps-grid { grid-template-columns: 1fr; }
      .search-input, .search-input:focus { width: 100%; }
      .toolbar { flex-direction: column; align-items: stretch; }
    }
    /* -- Dark mode button & element overrides -- */
    [data-theme="dark"] .btn-next,
    [data-theme="dark"] .submit-btn { background: var(--gold); color: #0b2240; }
    [data-theme="dark"] .btn-next:hover:not(:disabled),
    [data-theme="dark"] .submit-btn:hover:not(:disabled) { background: #e09318; color: #0b2240; }
    [data-theme="dark"] .privacy-note { background: var(--sky-mid); }
    [data-theme="dark"] .ftab.active { background: var(--gold); color: #0b2240; border-color: var(--gold); }
    [data-theme="dark"] .method-btn.active { background: var(--sky); color: var(--blue); }  </style>
</head>
<body>

<!-- Loader -->
<div id="page-loader">
  <div class="loader-inner">
    <div class="loader-logo"><img src="assets/images/ascentcirclelogo.png" alt="Logo" onerror="this.style.background='#1a5fa8'"></div>
    <div class="loader-text">The Ascent Circle</div>
    <div class="loader-bar"><div class="loader-bar-fill"></div></div>
  </div>
</div>

<!-- Toast -->
<div id="toast"><i id="toast-icon" class="fas fa-check-circle"></i><span id="toast-msg"></span></div>

<!-- Topbar -->
<div class="topbar">
  <div class="topbar-left">
    <a href="project.html" class="back-btn"><i class="fas fa-arrow-left"></i> Projects</a>
    <span class="topbar-title">Applications</span>
  </div>
  <div class="topbar-right">
    <button class="export-btn" id="exportBtn"><i class="fas fa-download"></i> Export CSV</button>
    <button class="theme-toggle" id="themeToggle">
      <i class="fas fa-moon" id="themeIcon"></i>
    </button>
  </div>
</div>

<!-- Page -->
<div class="page-wrap" id="pageWrap">

  <!-- Project Hero -->
  <div class="project-hero" id="projectHero">
    <div class="hero-mesh"><span class="mesh-blob"></span><span class="mesh-blob"></span></div>
    <div class="hero-inner">
      <div class="hero-row">
        <div class="hero-left">
          <span class="project-status-badge" id="heroStatus"></span>
          <div class="hero-title" id="heroTitle"><span class="skel" style="display:block;height:28px;width:55%"></span></div>
          <div class="hero-desc" id="heroDesc"></div>
          <div class="hero-skills" id="heroSkills"></div>
        </div>
        <div class="hero-stats" id="heroStatBoxes"></div>
      </div>
    </div>
  </div>

  <!-- Stat Cards -->
  <div class="stats-row" id="statsRow">
    <div class="stat-card" style="animation-delay:.05s"><div class="stat-card-num total" id="cTotal">—</div><div class="stat-card-label">Total</div></div>
    <div class="stat-card" style="animation-delay:.1s"><div class="stat-card-num pending" id="cPending">—</div><div class="stat-card-label">Pending</div></div>
    <div class="stat-card" style="animation-delay:.15s"><div class="stat-card-num accepted" id="cAccepted">—</div><div class="stat-card-label">Accepted</div></div>
    <div class="stat-card" style="animation-delay:.2s"><div class="stat-card-num rejected" id="cRejected">—</div><div class="stat-card-label">Rejected</div></div>
  </div>

  <!-- Toolbar -->
  <div class="toolbar">
    <div class="filter-tabs">
      <button class="ftab active" data-filter="all">All</button>
      <button class="ftab" data-filter="pending">Pending</button>
      <button class="ftab" data-filter="accepted">Accepted</button>
      <button class="ftab" data-filter="rejected">Rejected</button>
    </div>
    <div style="display:flex;gap:.6rem;align-items:center;flex-wrap:wrap">
      <div class="search-wrap">
        <i class="fas fa-search"></i>
        <input class="search-input" id="searchInput" placeholder="Search applicants…" type="text">
      </div>
    </div>
  </div>

  <!-- Apps Grid -->
  <div class="apps-grid" id="appsGrid">
    <div class="skel-card"><div class="skel" style="height:14px;width:50%;margin-bottom:.6rem"></div><div class="skel" style="height:11px;width:75%;margin-bottom:.4rem"></div><div class="skel" style="height:11px;width:60%"></div></div>
    <div class="skel-card"><div class="skel" style="height:14px;width:55%;margin-bottom:.6rem"></div><div class="skel" style="height:11px;width:70%;margin-bottom:.4rem"></div><div class="skel" style="height:11px;width:50%"></div></div>
    <div class="skel-card"><div class="skel" style="height:14px;width:45%;margin-bottom:.6rem"></div><div class="skel" style="height:11px;width:80%;margin-bottom:.4rem"></div><div class="skel" style="height:11px;width:65%"></div></div>
  </div>
</div>

<!-- Firebase -->
<script src="https://www.gstatic.com/firebasejs/9.23.0/firebase-app-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/9.23.0/firebase-auth-compat.js"></script>
<script src="https://www.gstatic.com/firebasejs/9.23.0/firebase-firestore-compat.js"></script>

<script>
const firebaseConfig = {
  apiKey: "AIzaSyAiPw7r_CrNXMUq61FA6paSYhD8pnZCQpQ",
  authDomain: "ascentcircle.firebaseapp.com",
  projectId: "ascentcircle",
  storageBucket: "ascentcircle.appspot.com",
  messagingSenderId: "245447766367",
  appId: "1:245447766367:web:230ff25e32df85e35006ea"
};
firebase.initializeApp(firebaseConfig);
const auth = firebase.auth();
const db   = firebase.firestore();

/* ── State ── */
let currentUser  = null;
let projectId    = null;
let projectData  = null;
let allApps      = [];
let activeFilter = 'all';
let searchQuery  = '';

/* ── Loader ── */
window.addEventListener('load', () => {
  setTimeout(() => document.getElementById('page-loader').classList.add('hide'), 900);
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

/* ── Toast ── */
function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  const icons = { success:'fa-check-circle', error:'fa-exclamation-circle', warning:'fa-exclamation-triangle' };
  t.className = type ? \`show \${type}\` : 'show';
  document.getElementById('toast-msg').textContent = msg;
  document.getElementById('toast-icon').className = \`fas \${icons[type] || 'fa-info-circle'}\`;
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove('show'), 4000);
}

/* ── Helpers ── */
function escHtml(s) {
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
function getProjectId() { return new URLSearchParams(window.location.search).get('id'); }
function timeAgo(ts) {
  if (!ts) return '';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  const diff = Date.now() - d.getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'just now';
  if (m < 60) return \`\${m}m ago\`;
  const h = Math.floor(m / 60);
  if (h < 24) return \`\${h}h ago\`;
  return d.toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' });
}
function statusClass(s) {
  return { 'Recruiting':'status-recruiting','In Progress':'status-inprogress','Completed':'status-completed' }[s] || 'status-recruiting';
}

/* ── Filter tabs ── */
document.querySelectorAll('.ftab').forEach(tab => {
  tab.addEventListener('click', function() {
    document.querySelectorAll('.ftab').forEach(t => t.classList.remove('active'));
    this.classList.add('active');
    activeFilter = this.dataset.filter;
    renderApps();
  });
});

/* ── Search ── */
let searchTimer;
document.getElementById('searchInput').addEventListener('input', function() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(() => { searchQuery = this.value.toLowerCase().trim(); renderApps(); }, 200);
});

/* ── Auth ── */
auth.onAuthStateChanged(async user => {
  if (!user) { window.location.href = 'login.html'; return; }
  
  try {
    const uDoc = await db.collection('users').doc(user.uid).get();
    if (!uDoc.exists) { window.location.href = 'complete-profile.html'; return; }
    const d = uDoc.data();
    if (!d.name || !d.phone || !d.year) { window.location.href = 'complete-profile.html'; return; }
  } catch(e) {}
  
  currentUser = user;
  projectId   = getProjectId();
  if (!projectId) { showAccessDenied('No project ID provided.'); return; }

  try {
    const doc = await db.collection('projects').doc(projectId).get();
    if (!doc.exists) { showAccessDenied('Project not found.'); return; }
    projectData = doc.data();

    if (currentUser.uid !== projectData.ownerId) {
      showAccessDenied('You are not the owner of this project.');
      return;
    }

    renderHero(projectData);
    subscribeApps();
  } catch (err) {
    console.error(err);
    showAccessDenied('Could not load project.');
  }
});

function showAccessDenied(msg) {
  document.getElementById('pageWrap').innerHTML = \`
    <div class="access-denied">
      <i class="fas fa-ban"></i>
      <h3>Access Denied</h3>
      <p>\${escHtml(msg)}</p>
      <a href="project.html" style="display:inline-block;margin-top:1rem;color:var(--red);font-weight:700">← Back to Projects</a>
    </div>\`;
}

/* ── Render Hero ── */
function renderHero(p) {
  document.title = \`\${p.title} — Responses | The Ascent Circle\`;
  document.getElementById('heroTitle').textContent = p.title;
  document.getElementById('heroDesc').textContent  = p.description || '';
  const statusEl = document.getElementById('heroStatus');
  statusEl.className = \`project-status-badge \${statusClass(p.status)}\`;
  statusEl.innerHTML = \`<i class="fas fa-circle" style="font-size:.4rem"></i> \${escHtml(p.status || 'Recruiting')}\`;
  document.getElementById('heroSkills').innerHTML = (p.requiredSkills || [])
    .map(s => \`<span class="skill-tag">\${escHtml(s)}</span>\`).join('');
}

/* ── Subscribe to Applications (real-time) ── */
function subscribeApps() {
  const orderedQuery = db.collection('projects').doc(projectId)
    .collection('applications').orderBy('appliedAt', 'desc');

  orderedQuery.onSnapshot(snapshot => {
    allApps = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
    updateStats();
    renderApps();
  }, err => {
    // Fallback: try without orderBy (index may not exist)
    db.collection('projects').doc(projectId).collection('applications')
      .onSnapshot(snapshot => {
        allApps = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
        updateStats();
        renderApps();
      });
  });
}

/* ── Stats ── */
function updateStats() {
  const total    = allApps.length;
  const pending  = allApps.filter(a => (a.status || 'pending') === 'pending').length;
  const accepted = allApps.filter(a => a.status === 'accepted').length;
  const rejected = allApps.filter(a => a.status === 'rejected').length;
  document.getElementById('cTotal').textContent    = total;
  document.getElementById('cPending').textContent  = pending;
  document.getElementById('cAccepted').textContent = accepted;
  document.getElementById('cRejected').textContent = rejected;

  // Hero stat boxes
  document.getElementById('heroStatBoxes').innerHTML = \`
    <div class="hero-stat-box"><div class="hero-stat-num">\${total}</div><div class="hero-stat-label">Applied</div></div>
    <div class="hero-stat-box"><div class="hero-stat-num">\${accepted}</div><div class="hero-stat-label">Accepted</div></div>\`;
}

/* ── Render App Cards ── */
function renderApps() {
  const grid = document.getElementById('appsGrid');

  let filtered = allApps.filter(a => {
    if (activeFilter !== 'all' && (a.status || 'pending') !== activeFilter) return false;
    if (searchQuery) {
      const hay = \`\${a.applicantName} \${a.applicantEmail} \${a.applicantPhone} \${a.role} \${a.college} \${a.course}\`.toLowerCase();
      if (!hay.includes(searchQuery)) return false;
    }
    return true;
  });

  if (!filtered.length) {
    grid.innerHTML = \`
      <div class="empty-state" style="grid-column:1/-1">
        <div class="empty-icon"><i class="fas fa-inbox"></i></div>
        <h3>\${activeFilter === 'all' ? 'No applications yet' : \`No \${activeFilter} applications\`}</h3>
        <p>\${activeFilter === 'all' ? 'Share your project to attract collaborators!' : 'Try a different filter.'}</p>
      </div>\`;
    return;
  }

  grid.innerHTML = '';
  filtered.forEach((app, idx) => {
    const status   = app.status || 'pending';
    const initials = (app.applicantName || 'U').split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase();
    const msgId    = \`msg-\${app.id}\`;
    const msgShort = app.message && app.message.length > 120 ? app.message.slice(0, 120) + '…' : (app.message || '');
    const msgFull  = app.message || '';

    const card = document.createElement('div');
    card.className = 'app-card';
    card.style.animationDelay = \`\${idx * 0.05}s\`;

    // Contact chips
    let contactsHtml = '';
    if (app.applicantEmail) contactsHtml += \`<a class="contact-chip" href="mailto:\${escHtml(app.applicantEmail)}"><i class="fas fa-envelope"></i>\${escHtml(app.applicantEmail)}</a>\`;
    if (app.applicantPhone) contactsHtml += \`<a class="contact-chip" href="tel:\${escHtml(app.applicantPhone)}"><i class="fas fa-phone"></i>\${escHtml(app.applicantPhone)}</a>\`;

    // Social chips
    let socialsHtml = '';
    if (app.linkedin)  socialsHtml += \`<a class="soc-chip li" href="\${escHtml(app.linkedin)}" target="_blank" rel="noopener"><i class="fab fa-linkedin-in"></i>LinkedIn</a>\`;
    if (app.github)    socialsHtml += \`<a class="soc-chip gh" href="\${escHtml(app.github)}" target="_blank" rel="noopener"><i class="fab fa-github"></i>GitHub</a>\`;
    if (app.instagram) {
      const igHref = app.instagram.startsWith('http') ? app.instagram : \`https://instagram.com/\${app.instagram.replace(/^@/,'')}\`;
      socialsHtml += \`<a class="soc-chip ig" href="\${escHtml(igHref)}" target="_blank" rel="noopener"><i class="fab fa-instagram"></i>Instagram</a>\`;
    }
    if (app.portfolio) socialsHtml += \`<a class="soc-chip" style="background:var(--purple);color:#fff" href="\${escHtml(app.portfolio)}" target="_blank" rel="noopener"><i class="fas fa-external-link-alt"></i>Portfolio</a>\`;

    // Academic
    let acadHtml = '';
    if (app.year)    acadHtml += \`<span class="acad-tag"><i class="fas fa-calendar" style="font-size:.65rem"></i>\${escHtml(app.year)} Year</span>\`;
    if (app.course)  acadHtml += \`<span class="acad-tag"><i class="fas fa-graduation-cap" style="font-size:.65rem"></i>\${escHtml(app.course)}</span>\`;
    if (app.college) acadHtml += \`<span class="acad-tag"><i class="fas fa-university" style="font-size:.65rem"></i>\${escHtml(app.college)}</span>\`;

    card.innerHTML = \`
      <div class="app-card-stripe stripe-\${status}"></div>
      <div class="app-card-body">
        <div class="app-card-top">
          <div style="display:flex;align-items:center;gap:.7rem">
            <div class="app-avatar">\${initials}</div>
            <div>
              <div class="app-name">\${escHtml(app.applicantName || 'Anonymous')}</div>
              <div class="app-role">\${escHtml(app.role || 'Applicant')}</div>
            </div>
          </div>
          <span class="app-status-pill pill-\${status}">\${status.charAt(0).toUpperCase() + status.slice(1)}</span>
        </div>

        \${contactsHtml ? \`<div class="contact-row">\${contactsHtml}</div>\` : ''}
        \${acadHtml     ? \`<div class="academic-row">\${acadHtml}</div>\` : ''}
        \${socialsHtml  ? \`<div class="social-row">\${socialsHtml}</div>\` : ''}

        \${msgFull ? \`
          <div class="app-message" id="\${msgId}">\${escHtml(msgShort)}</div>
          \${msgFull.length > 120 ? \`<button class="message-toggle" data-id="\${msgId}" data-full="\${escHtml(msgFull)}" data-short="\${escHtml(msgShort)}">Read more ↓</button>\` : ''}
        \` : ''}

        <div class="app-date">\${timeAgo(app.appliedAt)}</div>

        <div class="app-actions">
          <button class="action-btn accept-btn" data-action="accept" data-appid="\${app.id}" \${status === 'accepted' ? 'disabled' : ''}>
            <i class="fas fa-check"></i> Accept
          </button>
          <button class="action-btn reject-btn" data-action="reject" data-appid="\${app.id}" \${status === 'rejected' ? 'disabled' : ''}>
            <i class="fas fa-times"></i> Reject
          </button>
          \${app.applicantEmail ? \`<button class="action-btn msg-btn" data-action="email" data-email="\${escHtml(app.applicantEmail)}" data-name="\${escHtml(app.applicantName || '')}">
            <i class="fas fa-envelope"></i>
          </button>\` : ''}
        </div>
      </div>\`;

    grid.appendChild(card);
  });
}

/* ── Delegated click handler ── */
document.getElementById('appsGrid').addEventListener('click', async function(e) {
  /* Read more toggle */
  const toggleBtn = e.target.closest('.message-toggle');
  if (toggleBtn) {
    const msgEl = document.getElementById(toggleBtn.dataset.id);
    const isExpanded = toggleBtn.dataset.expanded === '1';
    msgEl.textContent = isExpanded ? toggleBtn.dataset.short : toggleBtn.dataset.full;
    toggleBtn.textContent = isExpanded ? 'Read more ↓' : 'Show less ↑';
    toggleBtn.dataset.expanded = isExpanded ? '0' : '1';
    return;
  }

  const btn = e.target.closest('[data-action]');
  if (!btn) return;
  const { action, appid, email, name } = btn.dataset;

  /* Email shortcut */
  if (action === 'email') {
    window.location.href = \`mailto:\${email}?subject=Re: Your application for "\${escHtml(projectData?.title || 'our project')}"&body=Hi \${name},\n\n\`;
    return;
  }

  /* Accept / Reject */
  if (action === 'accept' || action === 'reject') {
    const status = action === 'accept' ? 'accepted' : 'rejected';
    btn.disabled = true;
    btn.innerHTML = \`<i class="fas fa-circle-notch fa-spin"></i>\`;

    try {
      const appRef = db.collection('projects').doc(projectId)
        .collection('applications').doc(appid);

      // Fetch app data BEFORE update so we have all applicant details
      const appSnap = await appRef.get();
      if (!appSnap.exists) throw new Error('Application not found');
      const appData = appSnap.data();

      // Guard: don't re-notify if status unchanged
      if (appData.status === status) {
        showToast(\`Already \${status}.\`, 'warning');
        btn.disabled = false;
        btn.innerHTML = action === 'accept' ? '<i class="fas fa-check"></i> Accept' : '<i class="fas fa-times"></i> Reject';
        return;
      }

      // 1. Update application status
      await appRef.update({
        status,
        reviewedAt:   firebase.firestore.FieldValue.serverTimestamp(),
        reviewedBy:   currentUser.uid,
      });

      // 2. Write in-app notification (always overwrite — handles accept→reject flip)
      //    Doc ID: proj_{projectId}_app_{applicantUid}  (one doc per application, always latest)
      const recipientUid = appData.applicantId || appid; // appid == applicantUid (set as doc ID in project-detail.html)
      const notifRef = db.collection('notifications')
        .doc(\`proj_\${projectId}_\${recipientUid}\`);

      const emoji  = status === 'accepted' ? '🎉' : '😔';
      const action_word = status === 'accepted' ? 'accepted' : 'not selected for';

      await notifRef.set({
        type:         'application_status',
        to:           recipientUid,
        from:         currentUser.uid,
        fromName:     projectData.ownerName || currentUser.displayName || 'Project Owner',
        projectId,
        projectTitle: projectData.title,
        status,
        emoji,
        title:        status === 'accepted' ? '🎉 Application Accepted!' : '😔 Application Update',
        message:      \`\${emoji} Your application for "\${projectData.title}" was \${action_word} by the owner. \${status === 'accepted' ? 'They will contact you soon!' : 'Keep applying — great things ahead!'}\`,
        read:         false,
        createdAt:    firebase.firestore.FieldValue.serverTimestamp()
      });

      // 3. Also write to applicant's personal notifications subcollection
      //    (so dashboard notification bell can query by uid easily)
      await db.collection('users').doc(recipientUid)
        .collection('notifications')
        .doc(\`proj_\${projectId}\`)
        .set({
          type:         'application_status',
          projectId,
          projectTitle: projectData.title,
          status,
          emoji,
          title:        status === 'accepted' ? '🎉 Application Accepted!' : '😔 Application Update',
          message:      \`\${emoji} Your application for "\${projectData.title}" was \${action_word}. \${status === 'accepted' ? 'The owner will contact you soon!' : 'Keep applying!'}\`,
          ownerName:    projectData.ownerName || currentUser.displayName || 'Owner',
          read:         false,
          createdAt:    firebase.firestore.FieldValue.serverTimestamp()
        });

      // 4. EmailJS notification (best-effort)
      sendEmailNotification(appData, status);

      showToast(
        status === 'accepted' ? '✅ Accepted & candidate notified!' : '❌ Rejected & candidate notified.',
        status === 'accepted' ? 'success' : 'error'
      );

    } catch (err) {
      console.error(err);
      showToast('Could not update status. Try again.', 'error');
      btn.disabled = false;
      btn.innerHTML = action === 'accept' ? '<i class="fas fa-check"></i> Accept' : '<i class="fas fa-times"></i> Reject';
    }
  }
});

/* ── EmailJS Notification (best-effort email to candidate) ── */
const EMAILJS_SERVICE_ID  = 'service_z9j2mxs';
const EMAILJS_TEMPLATE_ID = 'template_0xra5lq';
const EMAILJS_PUBLIC_KEY  = 'y9dbk07VKhOM9KDvh';
let emailJsLoaded = false;

function loadEmailJS() {
  if (emailJsLoaded) return Promise.resolve();
  return new Promise(resolve => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@emailjs/browser@3/dist/email.min.js';
    s.onload = () => { emailjs.init(EMAILJS_PUBLIC_KEY); emailJsLoaded = true; resolve(); };
    document.head.appendChild(s);
  });
}

async function sendEmailNotification(appData, status) {
  if (!appData.applicantEmail) return;
  try {
    await loadEmailJS();
    const emoji = status === 'accepted' ? '🎉' : '😔';
    const subject = status === 'accepted'
      ? \`🎉 Great news! Your application for "\${projectData.title}" was accepted\`
      : \`Update on your application for "\${projectData.title}"\`;
    const body = status === 'accepted'
      ? \`Hi \${appData.applicantName || 'there'},\n\nCongratulations! The project owner has accepted your application for "\${projectData.title}".\n\nThey will reach out to you shortly via email or phone to discuss next steps.\n\nKeep up the great work!\n\n— The Ascent Circle\`
      : \`Hi \${appData.applicantName || 'there'},\n\nThank you for applying to "\${projectData.title}". After careful review, the owner has decided to move forward with other candidates at this time.\n\nDon't be discouraged — there are many more projects to explore on The Ascent Circle!\n\n— The Ascent Circle\`;

    await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
      form_type:    \`Project Application \${status.toUpperCase()}\`,
      sender_name:  appData.applicantName || 'Applicant',
      sender_email: appData.applicantEmail,
      sender_phone: appData.applicantPhone || 'N/A',
      message:      \`Subject: \${subject}\n\n\${body}\`,
    });
  } catch (err) {
    console.warn('EmailJS notification failed (non-critical):', err);
  }
}
document.getElementById('exportBtn').addEventListener('click', () => {
  if (!allApps.length) { showToast('No applications to export.', 'warning'); return; }
  const cols = ['Name','Email','Phone','Role','Year','Course','College','Message','Portfolio','LinkedIn','GitHub','Instagram','Status','Applied At'];
  const rows = allApps.map(a => [
    a.applicantName || '', a.applicantEmail || '', a.applicantPhone || '',
    a.role || '', a.year || '', a.course || '', a.college || '',
    (a.message || '').replace(/"/g,'""'),
    a.portfolio || '', a.linkedin || '', a.github || '', a.instagram || '',
    a.status || 'pending',
    a.appliedAt ? a.appliedAt.toDate().toLocaleString('en-IN') : ''
  ]);
  const csv = [cols, ...rows].map(r => r.map(v => \`"\${v}"\`).join(',')).join('\\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = \`\${(projectData?.title || 'project').replace(/\\s+/g,'-')}-applications.csv\`;
  a.click();
  showToast('CSV exported!', 'success');
});
</script>
</body>
</html>
`;

fs.writeFileSync('public/project-responses.html', headLines.join('\n') + '\n' + bodyContent);
