/* ════════════════════════════════════════
   FIREBASE
════════════════════════════════════════ */
/* -- Firebase initialized in js/firebase-config.js -- */

/* ════════════════════════════════════════
   STATE
════════════════════════════════════════ */
let currentUser = null;
let isAdmin     = false;
let allProjects = [];
let selectedStatus = 'Recruiting';

/* ════════════════════════════════════════
   LOADER
════════════════════════════════════════ */
window.addEventListener('load', () => {
  setTimeout(() => document.getElementById('page-loader').classList.add('hide'), 900);
  document.body.classList.add('loaded');
});

/* ════════════════════════════════════════
   THEME
════════════════════════════════════════ */
const htmlEl    = document.documentElement;
const themeIcon = document.getElementById('themeIcon');
function applyTheme(t) {
  htmlEl.setAttribute('data-theme', t);
  localStorage.setItem('ac-theme', t);
  themeIcon.className = t === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}
applyTheme(localStorage.getItem('ac-theme') || 'light');
document.getElementById('themeToggle').addEventListener('click', () =>
  applyTheme(htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark')
);

/* ════════════════════════════════════════
   TOAST
════════════════════════════════════════ */
function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  const icons = { success: 'fa-check-circle', error: 'fa-exclamation-circle', warning: 'fa-exclamation-triangle' };
  t.className = type ? `show ${type}` : 'show';
  document.getElementById('toast-msg').textContent = msg;
  document.getElementById('toast-icon').className = `fas ${icons[type] || 'fa-info-circle'}`;
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove('show'), 4000);
}

/* ════════════════════════════════════════
   SIDEBAR TOGGLE
════════════════════════════════════════ */
const sidebar = document.getElementById('sidebar');
const overlay = document.getElementById('sidebarOverlay');
document.getElementById('menuToggle').addEventListener('click', () => {
  sidebar.classList.add('open'); overlay.classList.add('open');
});
overlay.addEventListener('click', () => {
  sidebar.classList.remove('open'); overlay.classList.remove('open');
});

/* ════════════════════════════════════════
   MODAL
════════════════════════════════════════ */
const createModal = document.getElementById('createModal');
document.getElementById('createProjectBtn').addEventListener('click', () => createModal.classList.add('open'));
document.getElementById('closeModal').addEventListener('click', () => createModal.classList.remove('open'));
createModal.addEventListener('click', e => { if (e.target === createModal) createModal.classList.remove('open'); });

/* ─── Status Pills ─── */
document.querySelectorAll('.status-pill').forEach(pill => {
  pill.addEventListener('click', function() {
    document.querySelectorAll('.status-pill').forEach(p => p.classList.remove('active', 'active-gold'));
    this.classList.add(this.dataset.status === 'In Progress' ? 'active-gold' : 'active');
    selectedStatus = this.dataset.status;
    document.getElementById('project-status').value = selectedStatus;
  });
});

/* ─── Skills live preview ─── */
document.getElementById('project-skills').addEventListener('input', function() {
  const preview = document.getElementById('skillsPreview');
  const skills = this.value.split(',').map(s => s.trim()).filter(Boolean);
  preview.innerHTML = skills.map(s => `<span class="skill-tag">${escHtml(s)}</span>`).join('');
});

/* ─── Char counter ─── */
document.getElementById('project-description').addEventListener('input', function() {
  document.getElementById('descCount').textContent = this.value.length;
});

/* ════════════════════════════════════════
   CARD STRIPE COLOR
════════════════════════════════════════ */
const STRIPE_CLASSES = ['', 'stripe-green', 'stripe-gold', 'stripe-purple', 'stripe-teal'];
function stripeForTitle(title) {
  let hash = 0;
  for (let i = 0; i < title.length; i++) hash = (hash << 5) - hash + title.charCodeAt(i);
  return STRIPE_CLASSES[Math.abs(hash) % STRIPE_CLASSES.length];
}

/* ════════════════════════════════════════
   HELPERS
════════════════════════════════════════ */
function escHtml(s) {
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
function timeAgo(ts) {
  if (!ts) return '';
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  const diff = Date.now() - d.getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
}
function statusClass(s) {
  if (!s) return 'status-recruiting';
  const map = { 'Recruiting': 'status-recruiting', 'In Progress': 'status-inprogress', 'Completed': 'status-completed' };
  return map[s] || 'status-recruiting';
}

/* ════════════════════════════════════════
   RENDER PROJECTS
════════════════════════════════════════ */
function renderProjects(projects) {
  const grid = document.getElementById('projectsGrid');
  grid.innerHTML = '';

  if (!projects.length) {
    const q = (document.getElementById('searchInput')?.value || '').trim();
    const skillVal = document.getElementById('skillFilter')?.value || 'all';
    const statusVal = document.getElementById('statusFilter')?.value || 'all';
    const hasFilter = !!q || skillVal !== 'all' || statusVal !== 'all';
    grid.innerHTML = window.acUI
      ? window.acUI.emptyState({
          icon: hasFilter ? 'fas fa-filter-circle-xmark' : 'fas fa-rocket',
          title: hasFilter ? 'No matching projects found' : 'No projects published yet',
          description: hasFilter
            ? 'Try clearing your search or skill and status filters to explore open collaborations.'
            : 'Be the first to pitch a project idea and recruit teammates across campus!',
          actionText: hasFilter ? 'Reset Filters' : 'Pitch a Project',
          actionIcon: hasFilter ? 'fas fa-rotate-left' : 'fas fa-plus',
          actionId: hasFilter ? 'resetProjectFiltersBtn' : 'focusProjectTitleBtn'
        })
      : `
      <div class="empty-state">
        <div class="empty-icon"><i class="fas fa-rocket"></i></div>
        <h3>No projects found</h3>
        <p>Be the first to post a project idea and find your collaborators!</p>
      </div>`;
    document.getElementById('resetProjectFiltersBtn')?.addEventListener('click', () => {
      const inp = document.getElementById('searchInput');
      const sk = document.getElementById('skillFilter');
      const st = document.getElementById('statusFilter');
      if (inp) inp.value = '';
      if (sk) sk.value = 'all';
      if (st) st.value = 'all';
      loadProjects();
    });
    document.getElementById('focusProjectTitleBtn')?.addEventListener('click', () => {
      document.getElementById('project-title')?.focus();
    });
    return;
  }

  projects.forEach((p, idx) => {
    const { id, data } = p;
    const isOwner = currentUser && data.ownerId === currentUser.uid;
    const initials = (data.ownerName || 'A').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
    const skills = Array.isArray(data.requiredSkills) ? data.requiredSkills : [];
    const stripe = stripeForTitle(data.title || '');

    const card = document.createElement('div');
    card.className = 'project-card';
    card.style.animationDelay = `${idx * 0.06}s`;

    card.innerHTML = `
      <div class="project-card-stripe ${stripe}"></div>
      <div class="project-card-body">
        <div class="project-top">
          <span class="project-status-badge ${statusClass(data.status)}">${escHtml(data.status || 'Recruiting')}</span>
          <div class="project-action-btns">
            ${isOwner ? `
              <button class="proj-icon-btn view" title="View responses" onclick="window.location.href='project-responses.html?id=${id}'"><i class="fas fa-eye"></i></button>
              <button class="proj-icon-btn" title="Delete project" data-action="delete" data-id="${id}"><i class="fas fa-trash"></i></button>
            ` : ''}
          </div>
        </div>
        <div class="project-title">${escHtml(data.title)}</div>
        <div class="project-desc">${escHtml(data.description)}</div>
        <div class="project-skills">
          ${skills.slice(0, 6).map(s => `<span class="skill-tag">${escHtml(s)}</span>`).join('')}
          ${skills.length > 6 ? `<span class="skill-tag">+${skills.length - 6}</span>` : ''}
        </div>
        <div class="project-footer">
          <div class="project-owner-row">
            <div class="owner-avatar">${initials}</div>
            <div>
              <div class="owner-name">${escHtml(data.ownerName || 'Anonymous')}</div>
              <div class="project-time">${timeAgo(data.createdAt)}</div>
            </div>
          </div>
          ${isOwner
            ? `<a href="project-responses.html?id=${id}" class="btn-view-resp"><i class="fas fa-inbox"></i> Responses</a>`
            : `<a href="project-detail.html?id=${id}" class="btn-apply"><i class="fas fa-arrow-right"></i> View & Apply</a>`}
        </div>
      </div>
    `;

    grid.appendChild(card);
  });

  // Update hero stats
  document.getElementById('stat-projects').textContent = allProjects.length;
  const recruiting = allProjects.filter(p => (p.data.status || 'Recruiting') === 'Recruiting').length;
  document.getElementById('stat-recruiting').textContent = recruiting;
}

/* ════════════════════════════════════════
   LOAD PROJECTS
════════════════════════════════════════ */
async function loadProjects() {
  const skillVal  = document.getElementById('skillFilter').value;
  const statusVal = document.getElementById('statusFilter').value;

  const grid = document.getElementById('projectsGrid');
  grid.innerHTML = `
    <div class="project-skeleton"><div class="skel-stripe"></div><div class="skel-body"><div class="skel-line" style="width:65%"></div><div class="skel-line" style="width:40%"></div><div class="skel-line" style="width:90%"></div></div></div>
    <div class="project-skeleton"><div class="skel-stripe"></div><div class="skel-body"><div class="skel-line" style="width:55%"></div><div class="skel-line" style="width:35%"></div><div class="skel-line" style="width:80%"></div></div></div>
    <div class="project-skeleton"><div class="skel-stripe"></div><div class="skel-body"><div class="skel-line" style="width:70%"></div><div class="skel-line" style="width:45%"></div><div class="skel-line" style="width:75%"></div></div></div>
  `;

  try {
    let q = db.collection('projects').orderBy('createdAt', 'desc');
    if (skillVal !== 'all') q = q.where('requiredSkills', 'array-contains', skillVal);
    if (statusVal !== 'all') q = q.where('status', '==', statusVal);

    const snapshot = await q.get();
    allProjects = snapshot.docs.map(d => ({ id: d.id, data: d.data() }));
    applySearch();
  } catch (err) {
    console.error(err);
    if (window.acUI?.renderErrorState) {
      window.acUI.renderErrorState(grid, {
        title: 'Could not load projects',
        description: err?.message || 'Unable to reach the Project Incubator right now.',
        retryText: 'Retry Projects',
        onRetry: loadProjects
      });
    } else {
      grid.innerHTML = `<div class="empty-state"><div class="empty-icon"><i class="fas fa-exclamation-triangle"></i></div><h3>Could not load projects</h3><p>${escHtml(err.message)}</p></div>`;
    }
  }
}

/* ════════════════════════════════════════
   SEARCH
════════════════════════════════════════ */
let searchTimer;
document.getElementById('searchInput').addEventListener('input', function() {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(applySearch, 200);
});
function applySearch() {
  const q = document.getElementById('searchInput').value.toLowerCase().trim();
  const filtered = q
    ? allProjects.filter(p =>
        (p.data.title || '').toLowerCase().includes(q) ||
        (p.data.description || '').toLowerCase().includes(q) ||
        (p.data.requiredSkills || []).some(s => s.toLowerCase().includes(q)))
    : allProjects;
  renderProjects(filtered);
}

/* ════════════════════════════════════════
   DELEGATED CLICK — DELETE
════════════════════════════════════════ */
document.getElementById('projectsGrid').addEventListener('click', async function(e) {
  const btn = e.target.closest('[data-action="delete"]');
  if (!btn) return;
  const id = btn.dataset.id;
  if (!confirm('Delete this project? This cannot be undone.')) return;
  try {
    await db.collection('projects').doc(id).delete();
    showToast('Project deleted.', 'success');
    loadProjects();
  } catch { showToast('Could not delete project.', 'error'); }
});

/* ════════════════════════════════════════
   SUBMIT PROJECT
════════════════════════════════════════ */
document.getElementById('post-project-form').addEventListener('submit', async function(e) {
  e.preventDefault();
  if (!currentUser) { showToast('You must be logged in.', 'error'); return; }

  const title       = document.getElementById('project-title').value.trim();
  const description = document.getElementById('project-description').value.trim();
  const skillsRaw   = document.getElementById('project-skills').value;
  const status      = document.getElementById('project-status').value || 'Recruiting';
  const skills      = skillsRaw.split(',').map(s => s.trim()).filter(Boolean);

  if (!title || !description) { showToast('Please fill all required fields.', 'warning'); return; }
  if (!skills.length) { showToast('Add at least one required skill.', 'warning'); return; }

  const btn = document.getElementById('submitProjectBtn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Launching…';

  try {
    await db.collection('projects').add({
      title, description,
      requiredSkills: skills,
      status,
      ownerId:   currentUser.uid,
      ownerName: currentUser.displayName || 'Anonymous Member',
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    createModal.classList.remove('open');
    this.reset();
    document.getElementById('skillsPreview').innerHTML = '';
    document.getElementById('descCount').textContent = '0';
    // Reset status pills
    document.querySelectorAll('.status-pill').forEach((p, i) => {
      p.classList.remove('active', 'active-gold');
      if (i === 0) p.classList.add('active');
    });
    selectedStatus = 'Recruiting';
    document.getElementById('project-status').value = 'Recruiting';
    showToast('Project launched successfully!', 'success');
    loadProjects();
  } catch (err) {
    console.error(err);
    showToast('Failed to post project. Try again.', 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-rocket"></i> Launch Project';
  }
});

/* ════════════════════════════════════════
   FILTER CHANGE
════════════════════════════════════════ */
document.getElementById('skillFilter').addEventListener('change', loadProjects);
document.getElementById('statusFilter').addEventListener('change', loadProjects);

/* ════════════════════════════════════════
   LOGOUT
════════════════════════════════════════ */
document.getElementById('logout-btn').addEventListener('click', e => {
  e.preventDefault();
  auth.signOut().then(() => window.location.href = 'login.html');
});

/* ════════════════════════════════════════
   AUTH
════════════════════════════════════════ */
auth.onAuthStateChanged(async user => {
  if (!user) { window.location.href = 'login.html'; return; }
  if (!user.emailVerified) { auth.signOut().then(()=>window.location.href='login.html'); return; }
  try {
    const uDoc = await db.collection('users').doc(user.uid).get();
    if (!uDoc.exists) { window.location.href = 'complete-profile.html'; return; }
    const d = uDoc.data();
    if (!d.name || !d.phone || !d.year || !d.gender) { window.location.href = 'complete-profile.html'; return; }
  } catch(e) {}
  currentUser = user;
  const initials = (user.displayName || 'U').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase();
  document.getElementById('topbarAvatar').textContent = initials;

  try {
    const uDoc = await db.collection('users').doc(user.uid).get();
    if (uDoc.exists && uDoc.data().role === 'admin') {
      isAdmin = true;
      document.getElementById('admin-link').style.display = 'flex';
    }
  } catch (err) { console.warn('Admin check:', err); }

  loadProjects();
});
