/* ═══════════════════════════════════════════
       FIREBASE INIT
    ═══════════════════════════════════════════ */
// firebase.initializeApp(...) removed
// const auth and const db removed, defined in js/firebase-config.js
const OWNERS = ["d2e5aff9-cbbc-40a2-8a6f-8c87f80766dc", "35ab5b76-da1b-4087-b881-74f566f93863"]; // Ascent Circle & Harsh Vats
const isPlatformOwner = () => _role === 'admin' || (auth.currentUser && OWNERS.includes(auth.currentUser.uid));
let _role = '', _name = '';

window.revokeAccess = async (uid, name) => {
  if (_role !== 'admin' && !isPlatformOwner()) { toast('Permission denied', 'err'); return; }
  if (OWNERS.includes(uid)) { toast('Cannot revoke an Owner', 'err'); return; }
  if (!await customConfirm(`Revoke administrative access for ${name}?`)) return;
  try {
    await db.collection('users').doc(uid).update({ role: 'user', updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
    const localU = allUsers.find(x => x.id === uid);
    if (localU) localU.role = 'user';
    toast(`Access revoked for ${name}`, 'ok');
    await audit('Revoke Access', `Demoted ${name} (${uid}) to user role`);
    renderUsers();
    updateSecurityAlert();
  } catch (err) { toast(err.message, 'err'); }
};

document.addEventListener('click', event => {
  const button = event.target.closest('[data-revoke-user]');
  if (button) window.revokeAccess(button.dataset.revokeUser, button.dataset.name);
});

async function resendVerification(user, button) {
  if (!isPlatformOwner() || !user.email || user.emailVerified) return;
  if (!await customConfirm('Send a new verification email to ' + user.email + '?')) return;
  button.disabled = true;
  try {
    const { error } = await supabaseClient.auth.resend({ type: 'signup', email: user.email });
    if (error) throw error;
    toast('Verification email requested', 'ok');
    await audit('Request verification email', user.id);
  } catch {
    toast('Could not request verification. Please try again later.', 'err');
  } finally { button.disabled = false; }
}

/* ═══════════════════════════════════════════
   HELPERS
═══════════════════════════════════════════ */
const $ = id => document.getElementById(id);
function esc(s) { return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function parseDate(d) {
  if (!d) return null;
  if (d && typeof d === 'object') {
    if (typeof d.toDate === 'function') return d.toDate().getTime();
    if (d.seconds) return d.seconds * 1000;
  }
  if (typeof d === 'number') return d;
  const t = new Date(d).getTime();
  return isNaN(t) ? null : t;
}
function syncResponsiveTableLabels(table) {
  if (!table) return;
  const labels = Array.from(table.querySelectorAll(':scope > thead th'), th => th.textContent.trim());
  table.querySelectorAll(':scope > tbody > tr').forEach(row => {
    Array.from(row.cells).forEach((cell, index) => {
      if (cell.hasAttribute('colspan')) {
        cell.removeAttribute('data-label');
        return;
      }
      const label = labels[index] || '';
      if (cell.dataset.label !== label) cell.dataset.label = label;
    });
  });
}
function setupResponsiveTableLabels() {
  const root = document.querySelector('.page-content') || document.body;
  root.querySelectorAll('.pane .table-wrap > table').forEach(syncResponsiveTableLabels);
  const observer = new MutationObserver(records => {
    const changedTables = new Set();
    records.forEach(record => {
      const target = record.target.nodeType === Node.ELEMENT_NODE ? record.target : record.target.parentElement;
      const tbody = target?.closest('tbody');
      const table = tbody?.closest('.table-wrap > table');
      if (table) changedTables.add(table);
    });
    changedTables.forEach(syncResponsiveTableLabels);
  });
  observer.observe(root, { childList: true, subtree: true });
}
setupResponsiveTableLabels();
function fmtForInput(d) {
  const ms = parseDate(d);
  if (!ms) return '';
  const date = new Date(ms);
  const pad = n => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}
function triggerUIUpdate() {
  if (typeof loadStats === 'function') loadStats();
  if (typeof updateSecurityAlert === 'function') updateSecurityAlert();
}
function toast(msg, type = 'info') {
  const t = $('toast'), icons = { ok: 'check-circle', err: 'times-circle', info: 'info-circle' };
  t.querySelector('i').className = `fas fa-${icons[type] || 'info-circle'}`;
  $('toast-text').textContent = msg; t.className = `show ${type}`;
  clearTimeout(t._t); t._t = setTimeout(() => t.className = '', 3800);
  if (type === 'ok') {
    triggerUIUpdate();
  }
}
async function audit(action, details) {
  const u = auth.currentUser; if (!u) return;
  try { await db.collection('auditLogs').add({ userId: u.uid, userName: _name || u.email, userRole: _role, actionType: action, details: details || '', timestamp: firebase.firestore.FieldValue.serverTimestamp() }); } catch (e) { }
}

function customConfirm(msg, title = 'Confirm Action') {
  return new Promise(resolve => {
    const modal = $('confirmModal');
    const okBtn = $('confirmOk');
    const cancelBtn = $('confirmCancel');
    const msgEl = $('confirmMsg');
    const titleEl = $('confirmTitle');
    
    if (!modal || !okBtn || !cancelBtn) {
      resolve(confirm(msg));
      return;
    }
    
    if (titleEl) titleEl.textContent = title;
    if (msgEl) msgEl.textContent = msg;
    
    modal.classList.add('open');
    
    function cleanup(result) {
      modal.classList.remove('open');
      okBtn.removeEventListener('click', onOk);
      cancelBtn.removeEventListener('click', onCancel);
      resolve(result);
    }
    
    function onOk() { cleanup(true); }
    function onCancel() { cleanup(false); }
    
    okBtn.addEventListener('click', onOk);
    cancelBtn.addEventListener('click', onCancel);
  });
}

// ── Bulk Deletion Helpers ──
function setupBulkDelete(selectAllId, tbodyId, deleteSelectedId, deleteAllId, collectionName, auditAction) {
  const selectAll = $(selectAllId);
  const deleteSelected = $(deleteSelectedId);
  const deleteAll = $(deleteAllId);
  if (!selectAll || !deleteSelected || !deleteAll) return;

  selectAll.addEventListener('change', () => {
    document.querySelectorAll(`#${tbodyId} .row-sel`).forEach(cb => cb.checked = selectAll.checked);
  });

  deleteSelected.addEventListener('click', async () => {
    if (!isPlatformOwner()) { toast('Only the Owner can delete records', 'err'); return; }
    const selected = Array.from(document.querySelectorAll(`#${tbodyId} .row-sel:checked`)).map(cb => cb.value);
    if (!selected.length) { toast('No records selected', 'err'); return; }
    if (!await customConfirm(`Delete ${selected.length} records?`)) return;

    deleteSelected.disabled = true;
    const batch = db.batch();
    selected.forEach(id => batch.delete(db.collection(collectionName).doc(id)));
    try {
      await batch.commit();
      toast(`${selected.length} records deleted`, 'ok');
      await audit(auditAction, `Deleted ${selected.length} records`);
    } catch (e) { toast(e.message, 'err'); }
    deleteSelected.disabled = false;
  });

  deleteAll.addEventListener('click', async () => {
    if (!isPlatformOwner()) { toast('Only the Owner can delete records', 'err'); return; }
    if (!await customConfirm(`WARNING: Delete ALL records in ${collectionName}?`)) return;

    deleteAll.disabled = true;
    try {
      const snap = await db.collection(collectionName).get();
      const batch = db.batch();
      snap.forEach(doc => batch.delete(doc.ref));
      await batch.commit();
      toast('All records deleted', 'ok');
      await audit(auditAction, `Cleared all ${collectionName}`);
    } catch (e) { toast(e.message, 'err'); }
    deleteAll.disabled = false;
  });
}

/* ═══════════════════════════════════════════
   THEME
═══════════════════════════════════════════ */
function applyTheme(t) {
  document.documentElement.setAttribute('data-theme', t);
  localStorage.setItem('ac-theme', t);
  const ic = $('themeIcon'); if (ic) ic.className = t === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}
applyTheme(localStorage.getItem('ac-theme') || 'dark');
$('themeToggle').addEventListener('click', () => applyTheme(document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'));

/* ═══════════════════════════════════════════
   SIDEBAR
═══════════════════════════════════════════ */
const sidebar = $('sidebar'), sOverlay = $('sidebarOverlay');
function setMenuOpen(open) {
  sidebar.classList.toggle('open', open);
  sOverlay.classList.toggle('open', open);
  $('menuToggle').setAttribute('aria-expanded', String(open));
}
$('menuToggle').addEventListener('click', () => setMenuOpen(!sidebar.classList.contains('open')));
sOverlay.addEventListener('click', () => setMenuOpen(false));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && sidebar.classList.contains('open')) {
    setMenuOpen(false);
    $('menuToggle').focus();
  }
});

/* ═══════════════════════════════════════════
   NAV PANES
═══════════════════════════════════════════ */
const PANE_NAMES = { overview: 'Dashboard', analytics: 'Growth Analytics', users: 'Users', queries: 'User Queries', qa: 'Q&A Board', forum: 'Forum Moderation', contact: 'Contact Inbox', announcements: 'Announcements', 'resources-pending': 'Pending Resources', 'resources-approved': 'Approved Resources', events: 'Events', walloffame: 'Wall of Fame', 'team-gallery': 'Team Gallery', faq: 'FAQs', contributions: 'Contributions', projects: 'Projects', audit: 'Audit Log', notifications: 'Send Notification' };
document.querySelectorAll('.nav-item[data-pane]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.pane').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    const p = $('pane-' + btn.dataset.pane); if (p) p.classList.add('active');
    const tt = $('topbarTitle'); if (tt) tt.textContent = PANE_NAMES[btn.dataset.pane] || btn.dataset.pane;
    if (btn.dataset.pane === 'team-gallery') loadAdminTeamGallery();

    // Hide event detail modal when switching away from events
    const evDetail = $('eventDetailModal');
    if (evDetail && btn.dataset.pane !== 'events') {
      evDetail.classList.remove('open');
    }

    setMenuOpen(false);
  });
});

/* ═══════════════════════════════════════════
   LOGOUT
═══════════════════════════════════════════ */
function doLogout() { auth.signOut().then(() => window.location.href = 'login.html'); }
$('logoutBtn').addEventListener('click', doLogout);
$('logoutBtn2').addEventListener('click', doLogout);

/* ═══════════════════════════════════════════
   HARDCODED ANNOUNCEMENT IMAGES
   ────────────────────────────────────────
   Place images in assets/images/announcements/
   Map the announcement title (lowercase) or
   Firestore doc ID → local path or https URL
═══════════════════════════════════════════ */
const ANNOUNCEMENT_IMAGES = {
  // 'hackathon 2025':         'assets/images/announcements/hackathon-2025.jpg',
  // 'placement bootcamp':     'assets/images/announcements/placement.jpg',
  // 'notes library is live':  'assets/images/announcements/notes-library.jpg',
  // 'abc123firestoredocid':   'assets/images/announcements/my-event.jpg',
  // ── ADD YOUR MAPPINGS BELOW ───────────────
};

function getAnnImage(ann) {
  if (!ann) return null;
  // 1. explicit path/url set in form
  if (ann.imageUrl && ann.imageUrl.trim()) return ann.imageUrl.trim();
  // 2. check hardcoded map by doc ID
  if (ann.id && ANNOUNCEMENT_IMAGES[ann.id]) return ANNOUNCEMENT_IMAGES[ann.id];
  // 3. check hardcoded map by lowercase title
  const tk = (ann.title || '').toLowerCase().trim();
  if (ANNOUNCEMENT_IMAGES[tk]) return ANNOUNCEMENT_IMAGES[tk];
  return null;
}

/* Image path preview handler */
$('previewAnnImgBtn').addEventListener('click', () => {
  const path = ($('ann-img-path') || {}).value?.trim();
  const wrap = $('annImgPathPreviewWrap');
  const img = $('annImgPathPreview');
  const err = $('annImgPathError');
  if (!path) { wrap.style.display = 'none'; return; }
  wrap.style.display = 'block';
  err.style.display = 'none';
  img.style.display = 'none';
  img.onload = () => { img.style.display = 'block'; err.style.display = 'none'; $('ann-img').value = path; };
  img.onerror = () => { img.style.display = 'none'; err.style.display = 'block'; };
  img.src = path;
});
$('ann-img-path').addEventListener('blur', () => {
  const path = ($('ann-img-path') || {}).value?.trim();
  if (path) $('ann-img').value = path;
});

/* Event image path preview handler */
(function () {
  function doEvPreview(path) {
    const wrap = $('evImgPreviewWrap'), img = $('evImgPreview'), err = $('evImgPreviewError');
    if (!path) { if (wrap) wrap.style.display = 'none'; return; }
    wrap.style.display = 'block'; err.style.display = 'none'; img.style.display = 'none';
    img.onload = () => { img.style.display = 'block'; err.style.display = 'none'; $('evImgUrl').value = path; };
    img.onerror = () => { img.style.display = 'none'; err.style.display = 'block'; };
    img.src = path;
  }
  const prevBtn = $('previewEvImgBtn');
  if (prevBtn) prevBtn.addEventListener('click', () => doEvPreview(($('evImgPathRef') || {}).value?.trim()));
  const inp = $('evImgPathRef');
  if (inp) {
    let _deb;
    inp.addEventListener('input', () => { clearTimeout(_deb); _deb = setTimeout(() => doEvPreview(inp.value.trim()), 600); });
    inp.addEventListener('blur', () => { const p = inp.value.trim(); if (p) $('evImgUrl').value = p; });
  }
  const clearBtn = $('clearEvImg');
  if (clearBtn) clearBtn.addEventListener('click', () => {
    if ($('evImgPathRef')) $('evImgPathRef').value = '';
    if ($('evImgUrl')) $('evImgUrl').value = '';
    const w = $('evImgPreviewWrap'); if (w) w.style.display = 'none';
  });
})();

/* Color swatches */
document.querySelectorAll('.color-swatch').forEach(sw => {
  sw.addEventListener('click', () => {
    document.querySelectorAll('.color-swatch').forEach(s => s.classList.remove('selected'));
    sw.classList.add('selected');
    $('ann-color').value = sw.dataset.color || '';
  });
});

/* Preview modal */
function buildPreview() {
  const title = ($('ann-title') || {}).value?.trim() || 'Announcement';
  const msg = ($('ann-msg') || {}).value?.trim() || 'Your message.';
  const type = ($('ann-type') || {}).value || 'info';
  const btnT = ($('ann-btn-text') || {}).value?.trim();
  const btnL = ($('ann-btn-link') || {}).value?.trim();
  const imgPath = ($('ann-img') || {}).value?.trim();
  const icons = { info: 'ℹ️', event: '📅', urgent: '🚨' };
  $('previewIcon').textContent = icons[type] || '📢';
  $('previewTitle').textContent = title;
  $('previewMsg').textContent = msg;
  const bImg = $('previewBannerImg');
  if (imgPath) { bImg.src = imgPath; bImg.style.display = 'block'; bImg.onerror = () => bImg.style.display = 'none'; }
  else { bImg.style.display = 'none'; }
  const cWrap = $('previewCtaWrap'), cBtn = $('previewCta');
  if (btnT) { cWrap.style.display = 'block'; cBtn.textContent = btnT; cBtn.href = btnL || '#'; }
  else { cWrap.style.display = 'none'; }
  $('annPreviewModal').classList.add('open');
}
if ($('annPreviewBtn')) $('annPreviewBtn').addEventListener('click', buildPreview);
if ($('closeAnnPreview')) $('closeAnnPreview').addEventListener('click', () => $('annPreviewModal').classList.remove('open'));
$('annPreviewModal').addEventListener('click', e => { if (e.target === $('annPreviewModal')) $('annPreviewModal').classList.remove('open'); });

/* ═══════════════════════════════════════════
   AUTH
═══════════════════════════════════════════ */
auth.onAuthStateChanged(async user => {
  if (!user) { window.location.href = 'login.html'; return; }
  if (!user.emailVerified) { window.location.href = 'verify-email.html'; return; }
  
  // 🛡️ Force token refresh to ensure Firestore rules see the latest claims (like emailVerified)
  try { await user.getIdToken(true); } catch (e) { console.error("Token refresh failed:", e); }
  try {
    const uDoc = await db.collection('users').doc(user.uid).get();
    if (!uDoc.exists) { window.location.href = 'complete-profile.html'; return; }
    const d = uDoc.data();
    if (!d.name || !d.phone || !d.year) { window.location.href = 'complete-profile.html'; return; }
  } catch (e) { }
  try {
    const doc = await db.collection('users').doc(user.uid).get();
    if (!doc.exists) throw new Error('Profile not found');
    const d = doc.data(); _role = d.role || ''; _name = d.name || user.email;
    if (_role !== 'admin' && _role !== 'team') throw new Error('Access denied');
    const an = $('adminName'), ab = $('adminBadge');
    if (an) an.textContent = _name;
    if (ab) ab.textContent = _role === 'admin' ? 'Admin' : 'Team';
    loadAll();
  } catch (e) { toast(e.message, 'err'); auth.signOut(); setTimeout(() => window.location.href = 'index.html', 2000); }
});

/* ═══════════════════════════════════════════
   LOAD ALL
═══════════════════════════════════════════ */
function loadAll() { loadStats(); loadUsers(); loadQueries(); loadQA(); loadForum(); loadContact(); loadAnnouncements(); loadPendingResources(); loadApprovedResources(); loadEvents(); loadPendingEvents(); loadPendingWof(); loadWof(); loadFaqs(); loadContributions(); loadProjects(); loadAudit(); updateSecurityAlert(); loadAnalytics(); }

/* ANALYTICS */
let growthChart, peakTimeChart;
async function loadAnalytics() {
  try {
    const usersSnap = await db.collection('users').get();
    const users = usersSnap.docs.map(doc => doc.data());

    const now = new Date();
    const thirtyDaysAgo = new Date(now.getTime() - (30 * 24 * 60 * 60 * 1000));

    // 1. Growth Chart (Last 30 Days)
    const dailyCounts = {};
    for (let i = 0; i < 30; i++) {
      const d = new Date(now.getTime() - (i * 24 * 60 * 60 * 1000));
      dailyCounts[d.toISOString().split('T')[0]] = 0;
    }

    let totalNewSignups = 0;
    let activeUsersCount = 0;
    let totalEngagement = 0;

    users.forEach(u => {
      const createdAt = u.createdAt?.toDate ? u.createdAt.toDate() : null;
      const lastLogin = u.lastLogin?.toDate ? u.lastLogin.toDate() : null;
      totalEngagement += (u.activityCount || 0);

      if (createdAt) {
        const dateStr = createdAt.toISOString().split('T')[0];
        if (dailyCounts[dateStr] !== undefined) {
          dailyCounts[dateStr]++;
          totalNewSignups++;
        }
      }

      if (lastLogin && lastLogin > thirtyDaysAgo) {
        activeUsersCount++;
      } else if (createdAt && createdAt > thirtyDaysAgo && !lastLogin) {
        // Fallback for users who haven't logged in since the lastLogin field was added
        activeUsersCount++;
      }
    });

    $('stat-new-users-total').textContent = totalNewSignups;
    $('stat-active-users').textContent = activeUsersCount;
    const engagementEl = $('stat-total-engagement');
    if (engagementEl) engagementEl.textContent = totalEngagement;

    const growthLabels = Object.keys(dailyCounts).sort();
    const growthData = growthLabels.map(l => dailyCounts[l]);

    if (growthChart) growthChart.destroy();
    growthChart = new Chart($('growthChart'), {
      type: 'line',
      data: {
        labels: growthLabels.map(l => l.split('-').slice(1).join('/')),
        datasets: [{
          label: 'New Registrations',
          data: growthData,
          borderColor: '#1a5fa8',
          backgroundColor: 'rgba(26, 95, 168, 0.1)',
          fill: true,
          tension: 0.4,
          pointRadius: 4,
          pointBackgroundColor: '#1a5fa8'
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: 'rgba(255,255,255,0.05)' } },
          x: { grid: { display: false } }
        }
      }
    });

    // 2. Peak Activity Hours Chart (Hourly distribution of all-time registrations)
    const hourlyCounts = Array(24).fill(0);
    users.forEach(u => {
      const createdAt = u.createdAt?.toDate ? u.createdAt.toDate() : null;
      if (createdAt) {
        const hour = createdAt.getHours();
        hourlyCounts[hour]++;
      }
    });

    const maxHour = hourlyCounts.indexOf(Math.max(...hourlyCounts));
    const ampm = maxHour >= 12 ? 'PM' : 'AM';
    const displayHour = maxHour % 12 || 12;
    $('stat-peak-hour').textContent = `${displayHour} ${ampm}`;

    if (peakTimeChart) peakTimeChart.destroy();
    peakTimeChart = new Chart($('peakTimeChart'), {
      type: 'bar',
      data: {
        labels: hourlyCounts.map((_, i) => {
          const h = i % 12 || 12;
          const a = i >= 12 ? 'PM' : 'AM';
          return `${h}${a}`;
        }),
        datasets: [{
          label: 'Registrations',
          data: hourlyCounts,
          backgroundColor: 'rgba(245, 166, 35, 0.6)',
          borderRadius: 6
        }]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: 'rgba(255,255,255,0.05)' } },
          x: { grid: { display: false } }
        }
      }
    });

  } catch (e) {
    console.error('Analytics Error:', e);
  }
}

/* SECURITY ALERT */
async function updateSecurityAlert() {
  const el = $('securityAlertContent');
  if (!el) return;
  try {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const [recentSnap, adminSnap] = await Promise.all([
      db.collection('users').where('createdAt', '>', yesterday).get(),
      db.collection('users').where('role', 'in', ['admin', 'team']).get()
    ]);

    let html = '';

    // 1. Admin Audit
    html += `<div style="margin-bottom:1rem;">
          <div style="font-weight:bold; font-size:0.9rem; margin-bottom:0.4rem;"><i class="fas fa-user-shield"></i> Administrative Users (${adminSnap.size})</div>
          <ul style="font-size:0.8rem; list-style:none; padding:0; background:var(--bg2); border-radius:8px; overflow:hidden;">`;
    adminSnap.docs.forEach(doc => {
      const u = doc.data();
      const isOwner = OWNERS.includes(doc.id);
      html += `<li style="padding:8px 12px; border-bottom:1px solid var(--bg3); display:flex; justify-content:space-between; align-items:center; ${isOwner ? 'background:rgba(var(--blue-rgb),0.1)' : ''}">
            <div>
              <div style="font-weight:600">${esc(u.name || 'Unknown')} ${isOwner ? '<span class="badge badge-blue" style="font-size:0.6rem">Owner</span>' : ''}</div>
              <div style="font-size:0.7rem; color:var(--muted)">${esc(u.email || 'No email')} | Role: ${esc(u.role)}</div>
            </div>
            ${!isOwner ? `<button class="btn btn-danger btn-sm" aria-label="Revoke access" data-revoke-user="${esc(doc.id)}" data-name="${esc(u.name)}"><i class="fas fa-user-slash"></i></button>` : ''}
          </li>`;
    });
    html += `</ul></div>`;

    // Security Note for User
    if (!isPlatformOwner()) {
      html += `<div style="padding:10px; background:rgba(232,64,64,0.1); border-radius:8px; font-size:0.75rem; color:var(--red); margin-top:0.5rem;"><i class="fas fa-lock"></i> Role management is locked to Platform Owners only.</div>`;
    }

    // 2. Recent Signups
    if (!recentSnap.empty) {
      const count = recentSnap.size;
      html += `<div style="color:var(--red); font-weight:bold; margin-bottom:0.5rem;"><i class="fas fa-exclamation-triangle"></i> ${count} New accounts in 24h!</div>`;
      html += `<ul style="font-size:0.85rem; color:var(--text); list-style:none; padding:0;">`;
      recentSnap.docs.slice(0, 10).forEach(doc => {
        const u = doc.data();
        let dateStr = 'N/A';
        if (u.createdAt) {
          const t = parseDate(u.createdAt);
          if (t) dateStr = new Date(t).toLocaleTimeString();
        }
        html += `<li style="padding:4px 0; border-bottom:1px solid var(--bg2); display:flex; justify-content:space-between;">
              <span>${esc(u.name || 'Anonymous')} (${esc(u.email || 'No Email')})</span>
              <span style="color:var(--muted)">${dateStr}</span>
            </li>`;
      });
      if (count > 10) html += `<li style="padding:4px 0; text-align:center; color:var(--muted);">+ ${count - 10} more...</li>`;
      html += `</ul>`;
    } else {
      html += `<div style="color:var(--green); font-size:0.85rem;"><i class="fas fa-check-circle"></i> No new registrations in the last 24h.</div>`;
    }

    el.innerHTML = html;
  } catch (e) { console.error(e); el.innerHTML = `<div style="color:var(--muted)">Unable to load security stats.</div>`; }
}

// Note: window.revokeAccess is defined at the top of this file.

/* STATS */
async function loadStats() {
  try {
    const [u, rp, ra, ev, q, f] = await Promise.all([
      db.collection('users').get(), db.collection('resources').where('status', '==', 'pending').get(),
      db.collection('resources').where('status', '==', 'approved').get(), db.collection('events').get(),
      db.collection('communityQueries').get(), db.collection('posts').get()
    ]);
    [['ov-users', u.size], ['ov-pending', rp.size], ['ov-approved', ra.size], ['ov-events', ev.size], ['ov-queries', q.size], ['ov-forum', f.size]].forEach(([id, v]) => { const el = $(id); if (el) el.textContent = v; });
  } catch (e) { }
}

/* USERS */
let allUsers = [];
let usersLimit = 50;
let prevUserSearch = '';

window.loadMoreUsers = () => {
  usersLimit += 50;
  renderUsers();
};

function loadUsers() { db.collection('users').onSnapshot(snap => { allUsers = snap.docs.map(d => ({ id: d.id, ...d.data() })); renderUsers(); }); }

function renderUsers() {
  const tbody = $('usersTbody'); if (!tbody) return;
  const q = (($('userSearch') || {}).value || '').toLowerCase(), sort = (($('userSort') || {}).value) || 'name';
  const showIncomplete = ($('showIncompleteUsers') || {}).checked;
  if (q !== prevUserSearch) {
    usersLimit = 50;
    prevUserSearch = q;
  }
  let f = allUsers.filter(u => [u.id, u.name, u.email, u.phone, u.course, u.college, u.year, u.role]
    .some(v => (v || '').toString().toLowerCase().includes(q)));
  if (showIncomplete) {
    f = f.filter(u => !(u.email && u.phone && u.name && u.role));
  }
  f.sort((a, b) => {
    if (sort === 'createdAt') {
      const da = a.createdAt ? parseDate(a.createdAt) : 0;
      const db = b.createdAt ? parseDate(b.createdAt) : 0;
      return db - da; // Newest first
    }
    return (a[sort] || '').toString().localeCompare((b[sort] || '').toString());
  });
  
  const incompleteCount = allUsers.filter(u => !(u.email && u.phone && u.name && u.role)).length;
  const st = $('userStats'); if (st) st.textContent = `Total:${f.length} | Incomplete:${incompleteCount} | Admin:${f.filter(u => u.role === 'admin').length} | Team:${f.filter(u => u.role === 'team').length} | User:${f.filter(u => u.role === 'user').length}`;
  
  if (!f.length) {
    if (typeof tbody._acVirtualCleanup === 'function') tbody._acVirtualCleanup();
    tbody.innerHTML = '<tr class="empty-row"><td colspan="4">No users found</td></tr>';
    return;
  }

  const renderUserRow = u => {
    const verifiedStatus = u.emailVerified
      ? '<i class="fas fa-check-circle" style="color:var(--green)" title="Verified"></i>'
      : '<i class="fas fa-times-circle" style="color:var(--red)" title="Unverified"></i>';

    return `<tr>
    <td><input class="table-input eu-name" aria-label="Name" value="${esc(u.name || '')}"></td>
    <td class="user-email-cell"><span class="user-email-text">${esc(u.email || '—')}</span>${verifiedStatus}</td>
    <td><input class="table-input eu-phone" aria-label="Phone" type="tel" value="${esc(u.phone || '')}"></td>
    <td style="white-space:nowrap; text-align:center;">
      <div style="display:inline-flex; gap:0.5rem; justify-content:center; align-items:center; flex-wrap:wrap;">
        <button type="button" class="action-btn save save-user-btn" data-uid="${u.id}" title="Save Changes"><i class="fas fa-save"></i> Save</button>
        <button type="button" class="action-btn view view-user-btn" data-uid="${u.id}" title="View Full Profile"><i class="fas fa-eye"></i> View</button>
        ${!OWNERS.includes(u.id) ? `<button type="button" class="action-btn delete del-user-btn" data-uid="${u.id}" title="Delete User"><i class="fas fa-trash-alt"></i> Delete</button>` : ''}
      </div>
    </td></tr>`;
  };

  if (window.acUI?.mountVirtualList) {
    window.acUI.mountVirtualList(tbody, {
      items: f,
      mode: 'table',
      colSpan: 4,
      itemHeight: 62,
      overscan: 8,
      threshold: 30,
      renderItem: renderUserRow
    });
  } else {
    tbody.innerHTML = f.slice(0, usersLimit).map(renderUserRow).join('');
  }
}
const us = $('userSearch'), ust = $('userSort'), incUsers = $('showIncompleteUsers');
let userSearchTimer;
if (us) us.addEventListener('input', () => {
  clearTimeout(userSearchTimer);
  userSearchTimer = setTimeout(renderUsers, 250);
});
if (ust) ust.addEventListener('change', renderUsers);
if (incUsers) incUsers.addEventListener('change', renderUsers);

/* QUERIES */
function loadQueries() {
  db.collection('communityQueries').orderBy('createdAt', 'desc').onSnapshot(snap => {
    const tbody = $('queriesTbody'); if (!tbody) return;
    if (snap.empty) { tbody.innerHTML = '<tr class="empty-row"><td colspan="6">No queries yet.</td></tr>'; return; }
    tbody.innerHTML = snap.docs.map(doc => {
      const q = doc.data(); return `<tr>
      <td>${esc(q.name || '')}</td><td>${esc(q.phone || '')}</td><td>${esc(q.course || '')}</td>
      <td>${esc(q.query || q.question || '')}</td>
      <td><textarea class="table-input qans" rows="3" placeholder="Write an answer…">${esc(q.answer || '')}</textarea></td>
      <td>
        <div class="table-actions">
          <button class="action-btn save save-query-btn" data-id="${doc.id}" title="Save Answer"><i class="fas fa-save"></i> Save</button>
          <button class="action-btn view approve-faq-btn" data-id="${doc.id}" title="Approve as FAQ"><i class="fas fa-check"></i> FAQ</button>
          <button class="action-btn delete del-query-btn" data-id="${doc.id}" title="Delete Query"><i class="fas fa-trash"></i> Delete</button>
        </div>
      </td></tr>`;
    }).join('');
  });
}

/* Q&A */
function loadQA() {
  db.collection('qna').orderBy('createdAt', 'desc').onSnapshot(snap => {
    const tbody = $('qaTbody'); if (!tbody) return;
    if (snap.empty) { tbody.innerHTML = '<tr class="empty-row"><td colspan="5">No Q&A entries.</td></tr>'; return; }
    tbody.innerHTML = snap.docs.map(doc => {
      const q = doc.data(); return `<tr>
      <td>${esc(q.question || '')}</td>
      <td>${esc(q.user || '')}</td>
      <td><span class="badge badge-blue">${q.replyCount || 0}</span></td>
      <td><textarea class="table-input qaans" rows="3" placeholder="Write an answer…">${esc(q.answer || '')}</textarea></td>
      <td style="white-space:nowrap; text-align:center;">
        <div class="table-actions">
        <button class="action-btn save save-qa-btn" data-id="${doc.id}" title="Save Answer"><i class="fas fa-save"></i> Save</button>
        <button class="action-btn delete del-qa-btn" data-id="${doc.id}" title="Delete Entry"><i class="fas fa-trash"></i> Delete</button>
        </div>
      </td></tr>`;
    }).join('');
  });
}

/* FORUM */
function loadForum() {
  db.collection('posts').orderBy('createdAt', 'desc').onSnapshot(snap => {
    const tbody = $('forumTbody'); if (!tbody) return;
    if (snap.empty) { tbody.innerHTML = '<tr class="empty-row"><td colspan="5">No posts yet.</td></tr>'; return; }
    tbody.innerHTML = snap.docs.map(doc => {
      const p = doc.data(), id = doc.id;
      const score = p.moderationScore != null ? p.moderationScore.toFixed(3) : 'N/A';
      return `<tr ${p.flagged ? 'style="background:rgba(232,64,64,.05)"' : ''}>
        <td>${esc(p.authorName || 'Anon')}</td>
        <td><strong>${esc(p.title || '')}</strong><br><small style="color:var(--muted)">${esc((p.content || '').slice(0, 80))}…</small></td>
        <td><span class="badge ${p.moderationScore > 0.8 ? 'badge-red' : 'badge-green'}">${score}</span></td>
        <td><span class="badge ${p.flagged ? 'badge-red' : 'badge-green'}">${p.flagged ? 'Flagged' : 'OK'}</span></td>
        <td style="white-space:nowrap; text-align:center;">
          <div class="table-actions">
          ${p.flagged ? `<button class="action-btn save forum-approve" data-id="${id}" title="Approve Post"><i class="fas fa-check"></i> Approve</button>` : `<button class="action-btn view forum-flag" data-id="${id}" title="Flag Post"><i class="fas fa-flag"></i> Flag</button>`}
          <button class="action-btn delete forum-del" data-id="${id}" title="Delete Post"><i class="fas fa-trash"></i> Delete</button>
          </div>
        </td></tr>`;
    }).join('');
  });
}

/* CONTACT */
function loadContact() {
  db.collection('inquiries').orderBy('createdAt', 'desc').onSnapshot(snap => {
    const tbody = $('contactTbody'); if (!tbody) return;
    if (snap.empty) { tbody.innerHTML = '<tr class="empty-row"><td colspan="8">No inquiries.</td></tr>'; return; }
    tbody.innerHTML = snap.docs.map(doc => {
      const m = doc.data(); return `<tr>
      <td><input type="checkbox" class="row-sel inquiry-cb" value="${doc.id}"></td>
      <td><span class="badge badge-blue">${esc(m.type || '—')}</span></td>
      <td>${esc(m.name || m.pocName || '—')}</td>
      <td>${esc(m.email || '—')}</td>
      <td>${esc(m.phone || '—')}</td>
      <td style="max-width:300px; white-space:normal; word-break:break-word;">${esc(m.message || m.details || '')}</td>
      <td><input class="table-input ireply" value="${esc(m.reply || '')}" placeholder="Reply…"></td>
      <td style="white-space:nowrap; text-align:center;">
        <div style="display:inline-flex; gap:0.5rem; justify-content:center; align-items:center;">
          <button class="action-btn save save-inq-btn" data-id="${doc.id}" title="Save Reply"><i class="fas fa-save"></i> Save</button>
          <button class="action-btn delete del-inq-btn" data-id="${doc.id}" title="Delete Inquiry"><i class="fas fa-trash"></i> Delete</button>
        </div>
      </td></tr>`;
    }).join('');
  });
}
const dai = $('deleteAllInquiries'), dsi = $('deleteSelectedInquiries'), sai = $('selectAllInquiries');
setupBulkDelete('selectAllInquiries', 'contactTbody', 'deleteSelectedInquiries', 'deleteAllInquiries', 'inquiries', 'Clear Contact Inbox');

/* ═══════════════════════════════════════════
   ANNOUNCEMENTS
═══════════════════════════════════════════ */
function renderAnnGrid(snap) {
  const grid = $('annGrid'); if (!grid) return;
  if (snap.empty) { grid.innerHTML = '<p style="color:var(--muted);text-align:center;padding:2rem 0;">No announcements yet.</p>'; return; }
  window._annDocs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
  const typeCls = { info: 'ann-type-info', event: 'ann-type-event', urgent: 'ann-type-urgent' };
  const typeLbl = { info: 'ℹ️ Info', event: '📅 Event', urgent: '🚨 Urgent' };
  const audMap = { all: 'All', '1st': '1st Year', '2nd': '2nd Year', '3rd': '3rd Year', '4th': '4th Year', members: 'Members' };
  const audCls = { all: 'aud-all', '1st': 'aud-1st', '2nd': 'aud-2nd', '3rd': 'aud-3rd', '4th': 'aud-4th', members: 'aud-all' };
  grid.innerHTML = snap.docs.map(doc => {
    const a = doc.data(), id = doc.id;
    const imgSrc = getAnnImage({ ...a, id });
    const imgHTML = imgSrc ? `<img class="ann-card-img" src="${esc(imgSrc)}" alt="Banner" loading="lazy" decoding="async" onerror="this.outerHTML='<div class=ann-card-img-placeholder><i class=fas fa-bullhorn style=color:rgba(255,255,255,.5)></i></div>'">` : `<div class="ann-card-img-placeholder"><i class="fas fa-bullhorn" style="color:rgba(255,255,255,.5);"></i></div>`;
    const aud = a.audience || 'all';
    return `<div class="ann-card${a.pinned ? ' border-gold' : ''}">
      ${imgHTML}
      <div class="ann-card-body">
        <div style="display:flex;align-items:center;gap:.35rem;flex-wrap:wrap;margin-bottom:.55rem;">
          <div class="ann-type-badge ${typeCls[a.type] || 'ann-type-info'}">${typeLbl[a.type] || 'Info'}</div>
          <span class="audience-badge ${audCls[aud] || 'aud-all'}">${audMap[aud] || aud}</span>
          ${a.pinned ? '<span class="badge badge-gold" style="font-size:.63rem;">📌 Pinned</span>' : ''}
          ${a.priority > 0 ? `<span class="badge badge-blue" style="font-size:.63rem;">P${a.priority}</span>` : ''}
        </div>
        <div class="ann-title">${esc(a.title || '')}</div>
        <div class="ann-msg">${esc(a.message || '')}</div>
        ${a.btnText ? `<div style="margin-bottom:.6rem;"><a href="${esc(acWebUrl(a.btnLink, true) || '#')}" target="_blank" class="btn btn-primary btn-sm">${esc(a.btnText)}</a></div>` : ''}
        <div class="ann-meta">
          <span style="font-weight:700;${a.active ? 'color:var(--green)' : 'color:var(--muted)'}">${a.active ? '● Active' : '○ Inactive'}</span>
          <span>${a.expiry ? `Exp: ${a.expiry}` : 'No expiry'}</span>
          <div class="read-stats"><i class="fas fa-eye"></i>${a.readCount || 0} views</div>
        </div>
      </div>
      <div class="ann-actions">
        <button class="btn btn-ghost btn-sm edit-ann-btn" data-id="${id}"><i class="fas fa-edit"></i></button>
        <button class="btn btn-ghost btn-sm dup-ann-btn" data-id="${id}" title="Duplicate"><i class="fas fa-copy"></i></button>
        <button class="btn btn-ghost btn-sm toggle-ann-btn" data-id="${id}" data-active="${!!a.active}">${a.active ? '<i class="fas fa-eye-slash"></i>' : '<i class="fas fa-eye"></i>'}</button>
        <button class="btn btn-danger btn-sm del-ann-btn" data-id="${id}"><i class="fas fa-trash"></i></button>
      </div>
    </div>`;
  }).join('');
}

function loadAnnouncements() {
  db.collection('announcements').orderBy('priority', 'desc').onSnapshot(
    snap => renderAnnGrid(snap),
    err => {
      db.collection('announcements').orderBy('createdAt', 'desc').onSnapshot(snap => renderAnnGrid(snap));
    }
  );
}
function clearAnnModal() {
  $('annDocId').value = ''; $('annModalTitle').innerHTML = '<i class="fas fa-bullhorn" style="margin-right:.5rem;opacity:.8;"></i> New Announcement';
  ['ann-title', 'ann-msg', 'ann-btn-text', 'ann-btn-link', 'ann-expiry', 'ann-img-path', 'ann-img'].forEach(id => { const el = $(id); if (el) el.value = ''; });
  $('ann-type').value = 'info'; $('ann-active').checked = true; $('ann-pinned').checked = false;
  $('ann-audience').value = 'all'; $('ann-priority').value = '0'; $('ann-color').value = '';
  $('annImgPathPreviewWrap').style.display = 'none';
  // reset color swatches
  document.querySelectorAll('.color-swatch').forEach((s, i) => { s.classList.toggle('selected', i === 0); });
}
$('openAnnModal').addEventListener('click', () => { clearAnnModal(); $('annModal').classList.add('open'); });
['closeAnnModal', 'closeAnnModal2'].forEach(id => { const el = $(id); if (el) el.addEventListener('click', () => $('annModal').classList.remove('open')); });
$('annModal').addEventListener('click', e => { if (e.target === $('annModal')) $('annModal').classList.remove('open'); });
$('saveAnnBtn').addEventListener('click', async () => {
  const title = ($('ann-title') || {}).value?.trim(), msg = ($('ann-msg') || {}).value?.trim();
  if (!title || !msg) { toast('Title and message are required', 'err'); return; }
  const imgVal = ($('ann-img') || {}).value?.trim() || ($('ann-img-path') || {}).value?.trim() || null;
  const data = {
    title, message: msg, imageUrl: imgVal,
    btnText: ($('ann-btn-text') || {}).value?.trim() || null, btnLink: ($('ann-btn-link') || {}).value?.trim() || null,
    type: ($('ann-type') || {}).value || 'info',
    audience: ($('ann-audience') || {}).value || 'all',
    color: ($('ann-color') || {}).value || '',
    expiry: ($('ann-expiry') || {}).value || null,
    priority: parseInt(($('ann-priority') || {}).value || '0') || 0,
    active: ($('ann-active') || {}).checked || false,
    pinned: ($('ann-pinned') || {}).checked || false,
    readCount: 0,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  };
  const docId = ($('annDocId') || {}).value;
  $('saveAnnBtn').disabled = true; $('saveAnnBtn').innerHTML = '<i class="fas fa-spinner spin"></i> Saving…';
  try {
    if (docId) {
      delete data.readCount;// don't reset read count on edit
      await db.collection('announcements').doc(docId).update(data); toast('Updated', 'ok');
    } else {
      data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      await db.collection('announcements').add(data); toast('Published!', 'ok');
    }
    $('annModal').classList.remove('open');
  } catch (e) { toast(e.message, 'err'); }
  $('saveAnnBtn').disabled = false; $('saveAnnBtn').innerHTML = '<i class="fas fa-save"></i> Publish';
});


/* ═══════════════════════════════════════════
   PENDING RESOURCES
═══════════════════════════════════════════ */
function loadPendingResources() {
  db.collection('resources').where('status', '==', 'pending').orderBy('createdAt', 'desc').onSnapshot(snap => {
    const el = $('pendingResourceList'); if (!el) return;
    if (snap.empty) { el.innerHTML = '<p style="color:var(--muted);text-align:center;padding:2rem 0;">No pending resources.</p>'; return; }
    el.innerHTML = snap.docs.map(doc => {
      const r = doc.data(); return `<div class="pending-item">
      <h4>${esc(r.title || 'Untitled')} <span class="badge badge-blue">${esc(r.type || '')}</span> <span class="badge badge-muted">Year ${esc(r.year || '?')}</span></h4>
      <div class="meta">By <strong>${esc(r.uploaderName || 'User')}</strong> · Subject: ${esc(r.subject || '—')} · ${r.createdAt?.toDate ? r.createdAt.toDate().toLocaleDateString() : ''}</div>
      <a href="${esc(acWebUrl(r.link) || '#')}" target="_blank" class="pending-link">${esc(r.link || '#')}</a>
      <div class="pending-actions">
        <button class="btn btn-success btn-sm approve-res-btn" data-id="${doc.id}"><i class="fas fa-check"></i> Approve</button>
        <button class="btn btn-danger btn-sm reject-res-btn" data-id="${doc.id}"><i class="fas fa-times"></i> Reject</button>
      </div></div>`;
    }).join('');
  });
}

/* ═══════════════════════════════════════════
   PENDING EVENTS (PROPOSALS)
═══════════════════════════════════════════ */
function loadPendingEvents() {
  db.collection('event-proposals').orderBy('createdAt', 'desc').onSnapshot(snap => {
    const el = $('pendingEvList'); if (!el) return;
    const countEl = $('pendingEvCount');
    if (countEl) countEl.textContent = snap.size;

    if (snap.empty) {
      el.innerHTML = '<p style="color:var(--muted);text-align:center;padding:2rem 0;">No pending event proposals.</p>';
      return;
    }

    el.innerHTML = snap.docs.map(doc => {
      const ev = doc.data();
      const dateTxt = ev.dateText || ev.date || (ev.dateMode === 'month' ? `${MNAMES[ev.evMonth - 1]} ${ev.evYear}` : ev.customDt || 'TBD');
      return `
          <div class="pending-item">
              <div style="display:flex; justify-content:space-between; align-items:flex-start; margin-bottom:0.5rem;">
                <h4 style="margin:0;">${esc(ev.title || 'Untitled Event')}</h4>
                <span class="badge badge-gold">${esc(ev.category || 'General')}</span>
              </div>
              <div class="meta">
                Proposed by <strong>${esc(ev.proposedBy || 'Team Member')}</strong> · 
                <i class="fas fa-calendar-alt"></i> ${esc(dateTxt)} · 
                <i class="fas fa-map-marker-alt"></i> ${esc(ev.venue || 'TBD')}
                ${ev.partner ? ` · <i class="fas fa-handshake"></i> ${esc(ev.partner)}` : ''}
              </div>
              <div class="meta" style="margin-top: 0.5rem; opacity: 0.8; line-height:1.5;">
                ${esc((ev.desc || '').substring(0, 140))}${ev.desc?.length > 140 ? '...' : ''}
              </div>
              ${ev.image ? `
                <div class="pending-link" style="margin-top: 0.8rem; display: flex; align-items: center; gap: 0.6rem;">
                  <i class="fas fa-image" style="opacity:0.6;"></i> <span>Banner: ${esc(ev.image.slice(0, 40))}${ev.image.length > 40 ? '...' : ''}</span>
                </div>
              ` : ''}
        <div class="pending-actions" style="margin-top: 1.2rem;">
          <button class="btn btn-gold btn-sm approve-ev-proposal-btn" data-id="${doc.id}">
            <i class="fas fa-check"></i> Approve & Publish
          </button>
          <button class="btn btn-ghost btn-sm preview-ev-proposal-btn" data-id="${doc.id}">
            <i class="fas fa-eye"></i> Preview
          </button>
          <button class="btn btn-danger btn-sm reject-ev-proposal-btn" data-id="${doc.id}">
            <i class="fas fa-times"></i> Reject
          </button>
        </div>
            </div>
          `;
    }).join('');
  });
}

/* ═══════════════════════════════════════════
   PENDING WALL OF FAME NOMINATIONS
═══════════════════════════════════════════ */
function loadPendingWof() {
  db.collection('walloffame-proposals').orderBy('createdAt', 'desc').onSnapshot(snap => {
    const el = $('pendingWofList'); if (!el) return;
    const countEl = $('pendingWofCount'); if (countEl) countEl.textContent = snap.size;
    if (snap.empty) { el.innerHTML = '<p style="color:var(--muted);text-align:center;padding:2rem 0;">No pending Wall of Fame nominations.</p>'; return; }
    el.innerHTML = snap.docs.map(doc => {
      const p = doc.data(); const value = p.cgpa || p.prize || '';
      return `<div class="pending-item">
        <div style="display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:.5rem;"><h4 style="margin:0;">${esc(p.name || 'Untitled')}</h4><span class="badge badge-gold">${esc(p.category || 'General')}</span></div>
        <div class="meta">Proposed by <strong>${esc(p.proposedBy || 'Member')}</strong>${value ? ` · ${esc(value)}` : ''}${p.year ? ` · ${esc(p.year)}` : ''}${p.course ? ` · ${esc(p.course)}` : ''}</div>
        ${p.photo ? `<div class="pending-link" style="margin-top:.7rem;"><i class="fas fa-image" style="opacity:.6;"></i> ${esc(p.photo)}</div>` : ''}
        ${p.description ? `<div class="meta" style="margin-top:.5rem;line-height:1.5;">${esc(p.description.slice(0, 180))}${p.description.length > 180 ? '...' : ''}</div>` : ''}
        <div class="pending-actions" style="margin-top:1rem;"><button class="btn btn-gold btn-sm approve-wof-proposal-btn" data-id="${doc.id}"><i class="fas fa-check"></i> Approve & Publish</button><button class="btn btn-danger btn-sm reject-wof-proposal-btn" data-id="${doc.id}"><i class="fas fa-times"></i> Reject</button></div>
      </div>`;
    }).join('');
  });
}

/* APPROVED RESOURCES */
let allApprovedResources = [];

function loadApprovedResources() {
  db.collection('resources').where('status', '==', 'approved').orderBy('createdAt', 'desc').onSnapshot(snap => {
    allApprovedResources = snap.docs.map(doc => ({ id: doc.id, ...doc.data() }));
    renderApprovedResources();
  });
}

function renderApprovedResources() {
  const tbody = $('approvedTbody'); if (!tbody) return;
  const search = ($('approvedSearch') ? $('approvedSearch').value : '').toLowerCase().trim();
  const fYear = $('approvedFilterYear') ? $('approvedFilterYear').value : 'all';
  const fType = $('approvedFilterType') ? $('approvedFilterType').value : 'all';

  let filtered = allApprovedResources.filter(r => {
    const title = (r.title || '').toLowerCase();
    const subject = (r.subject || '').toLowerCase();
    const uploader = (r.uploaderName || '').toLowerCase();
    const link = (r.link || '').toLowerCase();
    const matchesSearch = !search || title.includes(search) || subject.includes(search) || uploader.includes(search) || link.includes(search);
    const matchesYear = fYear === 'all' || String(r.year) === String(fYear);
    const matchesType = fType === 'all' || (r.type || '') === fType;
    return matchesSearch && matchesYear && matchesType;
  });

  const stats = $('approvedStats');
  if (stats) stats.textContent = `Showing ${filtered.length} of ${allApprovedResources.length} resources`;

  if (filtered.length === 0) {
    tbody.innerHTML = '<tr class="empty-row"><td colspan="7">No approved resources found.</td></tr>';
    return;
  }

  tbody.innerHTML = filtered.map(r => {
    const featureButton = `<button class="action-btn save feature-ar-btn" data-id="${r.id}" title="${r.featured ? 'Remove from featured resources' : 'Feature this resource'}" aria-label="${r.featured ? 'Remove from featured resources' : 'Feature this resource'}" aria-pressed="${!!r.featured}"><i class="fas fa-star"></i> ${r.featured ? 'Featured' : 'Feature'}</button>`;
    return `<tr data-id="${r.id}">
      <td><input class="table-input ar-title" value="${esc(r.title || '')}" placeholder="Title"></td>
      <td><input class="table-input ar-subject" value="${esc(r.subject || '')}" placeholder="Subject"></td>
      <td>
        <select class="table-input ar-year" style="padding:2px 4px; font-size:0.8rem; border-radius:6px;">
          <option value="1" ${String(r.year) === '1' ? 'selected' : ''}>Year 1</option>
          <option value="2" ${String(r.year) === '2' ? 'selected' : ''}>Year 2</option>
          <option value="3" ${String(r.year) === '3' ? 'selected' : ''}>Year 3</option>
          <option value="4" ${String(r.year) === '4' ? 'selected' : ''}>Year 4</option>
        </select>
      </td>
      <td>
        <select class="table-input ar-type" style="padding:2px 4px; font-size:0.8rem; border-radius:6px;">
          <option value="Notes" ${r.type === 'Notes' ? 'selected' : ''}>Notes</option>
          <option value="Past Paper" ${r.type === 'Past Paper' ? 'selected' : ''}>Past Paper</option>
          <option value="Assignment" ${r.type === 'Assignment' ? 'selected' : ''}>Assignment</option>
          <option value="Lab Manual" ${r.type === 'Lab Manual' ? 'selected' : ''}>Lab Manual</option>
          <option value="Project Report" ${r.type === 'Project Report' ? 'selected' : ''}>Project Report</option>
          <option value="Other" ${r.type === 'Other' ? 'selected' : ''}>Other</option>
        </select>
      </td>
      <td>${esc(r.uploaderName || '—')}</td>
      <td><input class="table-input ar-link" value="${esc(r.link || '')}" placeholder="Link"></td>
      <td style="white-space:nowrap; text-align:center;">
        <div class="table-actions">
        ${featureButton}
        <button class="action-btn save save-ar-btn" data-id="${r.id}" title="Save Changes"><i class="fas fa-save"></i> Save</button>
        <button class="action-btn delete del-ar-btn" data-id="${r.id}" title="Delete Resource"><i class="fas fa-trash"></i> Delete</button>
        </div>
      </td></tr>`;
  }).join('');
}

/* ═══════════════════════════════════════════
   EVENTS — hardcoded images, flexible dates
═══════════════════════════════════════════ */
const MNAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const CAT_FALLBACK = { hackathon: 'fallback-hackathon', workshop: 'fallback-workshop', webinar: 'fallback-webinar', competition: 'fallback-competition', seminar: 'fallback-seminar', collab: 'fallback-collab', collaboration: 'fallback-collab' };
function buildDateText(mode, start, end, month, year, custom) {
  if (mode === 'exact') {
    if (start && end && start !== end) { const s = new Date(start), e = new Date(end); if (s.getMonth() === e.getMonth() && s.getFullYear() === e.getFullYear()) return `${s.getDate()}–${e.getDate()} ${MNAMES[s.getMonth()]} ${s.getFullYear()} `; return `${s.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} – ${e.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })} `; }
    if (start) return new Date(start).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' });
    return '—';
  }
  if (mode === 'month') return (month && year) ? `${MNAMES[parseInt(month) - 1]} ${year} ` : year || '—';
  if (mode === 'year') return year || '—';
  if (mode === 'custom') return custom || '—';
  return '—';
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
let allEventsCache = [];
function loadEvents() {
  const tryQ = q => q.onSnapshot(snap => { allEventsCache = snap.docs.map(d => ({ id: d.id, ...d.data() })); renderEventsGrid(); }, () => db.collection('events').onSnapshot(snap => { allEventsCache = snap.docs.map(d => ({ id: d.id, ...d.data() })); renderEventsGrid(); }));
  try { tryQ(db.collection('events').orderBy('createdAt', 'desc')); }
  catch (e) { db.collection('events').onSnapshot(snap => { allEventsCache = snap.docs.map(d => ({ id: d.id, ...d.data() })); renderEventsGrid(); }); }
}
function renderEventsGrid() {
  const grid = $('eventsAdminGrid'); if (!grid) return;
  if (!allEventsCache.length) { grid.innerHTML = '<p style="color:var(--muted);text-align:center;padding:2rem 0;">No events yet.</p>'; return; }
  const sColor = { upcoming: '#16a96b', live: '#e84040', completed: 'var(--muted)' };
  const sLabel = { upcoming: 'Upcoming', live: 'Live Now', completed: 'Completed' };
  grid.innerHTML = allEventsCache.map(ev => {
    const s = deriveStatus(ev);
    const tags = (ev.tags || []).map(t => `<span class="badge badge-blue" style="font-size:.65rem;">${esc(t)}</span>`).join(' ');
    const catKey = (ev.tags && ev.tags[0]) ? ev.tags[0].toLowerCase() : '';
    const fallCls = CAT_FALLBACK[catKey] || '';
    // show placeholder only (images mapped in events.html)
    const imgHTML = `<div class="event-admin-img-placeholder ${fallCls}"><i class="fas fa-${catKey === 'hackathon' ? 'code' : catKey === 'workshop' ? 'chalkboard-teacher' : catKey === 'webinar' ? 'video' : 'calendar-alt'}"></i><span>${esc(ev.title || '')}</span></div>`;
    return `<div class="event-admin-card">
      <div class="event-admin-img-wrap">${imgHTML}</div>
      <div class="event-admin-body">
        <div style="margin-bottom: 0.8rem;">
          <span class="badge" style="background:${sColor[s] || 'var(--muted)'}; color:#fff; font-size:0.65rem; padding: 0.2rem 0.8rem;">${sLabel[s] || s}</span>
          ${ev.featured ? '<span class="badge badge-gold" style="font-size:.65rem;margin-left:.3rem;">★ Featured</span>' : ''}
        </div>
        <div class="event-admin-title">${esc(ev.title || '—')}</div>
        <div class="event-admin-meta"><i class="fas fa-calendar-alt"></i> ${esc(ev.dateText || ev.startDate || 'No date')}</div>
        ${ev.location ? `<div class="event-admin-meta"><i class="fas fa-map-marker-alt"></i> ${esc(ev.location)}</div>` : ''}
        ${ev.partner ? `<div class="event-admin-meta"><i class="fas fa-handshake"></i> ${esc(ev.partner)}</div>` : ''}
        ${ev.prize ? `<div class="event-admin-meta" style="color:var(--gold)"><i class="fas fa-trophy"></i> ${esc(ev.prize)}</div>` : ''}
        ${tags ? `<div style="margin-top:1rem; display:flex; flex-wrap:wrap; gap:0.4rem;">${tags}</div>` : ''}
        <div class="event-admin-meta" style="margin-top:auto; padding-top:1rem; font-size:.65rem; opacity:.5; font-family:monospace;">ID: ${esc(ev.id)}</div>
      </div>
      <div class="event-admin-actions">
        <button class="action-btn view edit-event-btn" data-id="${ev.id}" title="Edit Event"><i class="fas fa-edit"></i> Edit</button>
        <button class="action-btn delete del-event-btn" data-id="${ev.id}" title="Delete Event"><i class="fas fa-trash"></i> Delete</button>
      </div>
    </div>`;
  }).join('');
}
function syncDateMode() {
  const mode = ($('evDateMode') || {}).value || 'exact';
  ['exact', 'month', 'year', 'custom'].forEach(m => { const el = $('dm-' + m); if (el) el.classList.toggle('active', m === mode); });
}
const edm = $('evDateMode'); if (edm) edm.addEventListener('change', syncDateMode);
function clearEventModal() {
  $('eventDocId').value = ''; $('eventModalTitle').innerHTML = '<i class="fas fa-calendar-alt" style="margin-right:.5rem;opacity:.8;"></i> Add Event';
  ['evTitle', 'evStart', 'evEnd', 'evLocation', 'evPartner', 'evDesc', 'evTags', 'evRegLink', 'evPrize', 'evImgPathRef', 'evImgUrl'].forEach(id => { const el = $(id); if (el) el.value = ''; });
  const evPW = $('evImgPreviewWrap'); if (evPW) evPW.style.display = 'none';
  const emx = $('evMaxPart'); if (emx) emx.value = '';
  $('evDateMode').value = 'exact'; $('evStatusOverride').value = '';
  ['evMonth', 'evMonthYear', 'evYearOnly', 'evCustomDate'].forEach(id => { const el = $(id); if (el) el.value = ''; });
  $('evFeatured').checked = false; syncDateMode();
}
$('openEventModal').addEventListener('click', () => { clearEventModal(); $('eventModal').classList.add('open'); });
['closeEventModal', 'closeEventModal2'].forEach(id => { const el = $(id); if (el) el.addEventListener('click', () => $('eventModal').classList.remove('open')); });
$('eventModal').addEventListener('click', e => { if (e.target === $('eventModal')) $('eventModal').classList.remove('open'); });

// Live banner preview logic
if ($('previewEvImgBtn')) {
  $('previewEvImgBtn').onclick = () => {
    const url = $('evImgPathRef').value.trim();
    if (!url) return;
    const pw = $('evImgPreviewWrap'), pi = $('evImgPreview'), pe = $('evImgPreviewError');
    pw.style.display = 'block'; pe.style.display = 'none'; pi.style.display = 'none';
    pi.onload = () => { pi.style.display = 'block'; pe.style.display = 'none'; $('evImgUrl').value = url; };
    pi.onerror = () => { pi.style.display = 'none'; pe.style.display = 'block'; };
    pi.src = url;
  };
}
if ($('clearEvImg')) {
  $('clearEvImg').onclick = () => {
    $('evImgPathRef').value = ''; $('evImgUrl').value = ''; $('evImgPreviewWrap').style.display = 'none';
  };
}
$('saveEventBtn').addEventListener('click', async () => {
  const title = ($('evTitle') || {}).value?.trim();
  if (!title) { toast('Title is required', 'err'); return; }
  const mode = ($('evDateMode') || {}).value || 'exact';
  const evStart = ($('evStart') || {}).value, evEnd = ($('evEnd') || {}).value;
  const evMonth = ($('evMonth') || {}).value, evMYear = ($('evMonthYear') || {}).value;
  const evYOnly = ($('evYearOnly') || {}).value, evCustom = ($('evCustomDate') || {}).value?.trim();
  if (mode === 'exact' && !evStart) { toast('Start date required', 'err'); return; }
  if (mode === 'month' && (!evMonth || !evMYear)) { toast('Month and year required', 'err'); return; }
  if (mode === 'year' && !evYOnly) { toast('Year required', 'err'); return; }
  if (mode === 'custom' && !evCustom) { toast('Custom date text required', 'err'); return; }
  const tags = (($('evTags') || {}).value || '').split(',').map(t => t.trim()).filter(Boolean);
  const dateText = buildDateText(mode, evStart, evEnd, evMonth, evMYear || evYOnly, evCustom);
  const statusOverride = ($('evStatusOverride') || {}).value?.trim() || null;
  const imgPathRef = ($('evImgPathRef') || {}).value?.trim() || null;
  const imageUrl = ($('evImgUrl') || {}).value?.trim() || imgPathRef || null;
  const data = {
    title, dateMode: mode, dateText,
    startDate: mode === 'exact' ? (evStart || null) : null, endDate: mode === 'exact' ? (evEnd || null) : null,
    dateMonth: mode === 'month' ? (parseInt(evMonth) || null) : null,
    dateYear: mode === 'month' ? (parseInt(evMYear) || null) : (mode === 'year' ? (parseInt(evYOnly) || null) : null),
    customDateText: mode === 'custom' ? evCustom : null,
    location: ($('evLocation') || {}).value?.trim() || null,
    partner: ($('evPartner') || {}).value?.trim() || null,
    description: ($('evDesc') || {}).value?.trim() || null,
    tags, registerLink: ($('evRegLink') || {}).value?.trim() || null,
    prize: ($('evPrize') || {}).value?.trim() || null,
    maxParticipants: ($('evMaxPart') || {}).value ? parseInt(($('evMaxPart') || {}).value) : null,
    featured: ($('evFeatured') || {}).checked || false,
    imgPathRef, imageUrl,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  };
  if (statusOverride) data.statusOverride = statusOverride;
  const docId = ($('eventDocId') || {}).value;
  $('saveEventBtn').disabled = true; $('saveEventBtn').innerHTML = '<i class="fas fa-spinner spin"></i> Saving…';
  try {
    if (docId) {
      await db.collection('events').doc(docId).update(data);
      toast('Event updated!', 'ok');
      await audit('Update Event', title);
      // Sync local cache immediately for instant UI update
      const cachedIdx = allEventsCache.findIndex(x => x.id === docId);
      if (cachedIdx !== -1) Object.assign(allEventsCache[cachedIdx], { ...data, id: docId });
    } else {
      data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      const ref = await db.collection('events').add(data);
      toast('Event added!', 'ok');
      await audit('Add Event', title);
      // Sync local cache with new event
      allEventsCache.unshift({ ...data, id: ref.id, createdAt: new Date().toISOString() });
    }
    renderEventsGrid(); loadStats();
    $('eventModal').classList.remove('open');
  } catch (e) { toast('Error: ' + e.message, 'err'); }
  $('saveEventBtn').disabled = false; $('saveEventBtn').innerHTML = '<i class="fas fa-save"></i> Save Event';
});

/* ═══════════════════════════════════════════
   WALL OF FAME
═══════════════════════════════════════════ */
const wofPhotoInput = $('wofPhoto');
const wofPhotosInput = $('wofPhotos');
const MEDIA_BUCKET = 'media-library';
async function fetchPaginatedApiMedia(limit = 100) {
  const collected = [];
  let page = 1;
  while (page <= 20) {
    const res = await fetch(`/api/media?page=${page}&limit=${limit}`);
    if (!res.ok) break;
    const body = await res.json();
    if (Array.isArray(body.images)) collected.push(...body.images);
    if (!body.pagination || !body.pagination.hasNext) break;
    page = body.pagination.nextPage || (page + 1);
  }
  return collected;
}
async function getPhotoLibraryImages() {
  const run = async () => {
    const doFetch = url => (window.acUI?.fetchDedup ? window.acUI.fetchDedup(url) : fetch(url));
    const [staticImages, uploadedImages] = await Promise.all([
      (async () => {
        try {
          const response = await doFetch(`media-library.json?v=${Date.now()}`);
          if (response.ok) {
            const list = (await response.json()).images || [];
            if (list.length) return list;
          }
        } catch (error) { }
        try { return await fetchPaginatedApiMedia(100); } catch (error) { return []; }
      })(),
      (async () => {
        if (typeof supabaseClient === 'undefined' || !supabaseClient) return [];
        try {
          const { data } = await supabaseClient.storage.from(MEDIA_BUCKET).list('admin-uploads', { limit: 1000, sortBy: { column: 'name', order: 'asc' } });
          return (data || []).filter(file => file.name).map(file => supabaseClient.storage.from(MEDIA_BUCKET).getPublicUrl(`admin-uploads/${file.name}`).data.publicUrl);
        } catch (error) { return []; }
      })()
    ]);
    return [...new Set([...staticImages, ...uploadedImages])];
  };
  return window.acUI?.dedup ? window.acUI.dedup('admin-photo-library', run) : run();
}
function isUploadedMediaUrl(url) { return String(url).includes('/storage/v1/object/public/media-library/admin-uploads/'); }
function mediaDeleteButton(url) {
  return isUploadedMediaUrl(url) ? '<span class="photo-library-delete" title="Delete uploaded photo"><i class="fas fa-trash"></i></span>' : '';
}
async function deleteUploadedMedia(url) {
  if (!isUploadedMediaUrl(url) || typeof supabaseClient === 'undefined' || !supabaseClient) return;
  const marker = '/storage/v1/object/public/media-library/';
  const path = decodeURIComponent(url.substring(url.indexOf(marker) + marker.length));
  const { error } = await supabaseClient.storage.from(MEDIA_BUCKET).remove([path]);
  if (error) throw error;
}
function bindMediaDeleteControls(library, reload) {
  library.querySelectorAll('.photo-library-delete').forEach(button => button.addEventListener('click', async event => {
    event.stopPropagation();
    const option = button.closest('.photo-library-option');
    const url = option?.dataset.photo;
    if (!url || !await customConfirm('Delete this uploaded photo from the media library?')) return;
    try { await deleteUploadedMedia(url); await reload(); } catch (error) { toast(error.message, 'err'); }
  }));
}
function setupPhotoUploadControls(library, onUploaded) {
  if (!library || library.querySelector('.photo-library-upload')) return;
  const upload = document.createElement('div');
  upload.className = 'photo-library-upload';
  upload.innerHTML = '<input type="file" accept="image/*" multiple><button type="button" class="btn btn-primary btn-sm"><i class="fas fa-upload"></i> Upload photos</button><span class="photo-library-upload-status"></span>';
  library.prepend(upload);
  const input = upload.querySelector('input');
  const button = upload.querySelector('button');
  const status = upload.querySelector('.photo-library-upload-status');
  button.addEventListener('click', async () => {
    const files = [...input.files];
    if (!files.length) { status.textContent = 'Choose one or more images first.'; return; }
    if (typeof supabaseClient === 'undefined' || !supabaseClient) { status.textContent = 'Storage is unavailable.'; return; }
    button.disabled = true; status.textContent = 'Uploading…';
    try {
      const uploaded = [];
      for (const file of files) {
        if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) continue;
        const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, '-');
        const path = `admin-uploads/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`;
        const { error } = await supabaseClient.storage.from(MEDIA_BUCKET).upload(path, file, { cacheControl: '3600', upsert: false, contentType: file.type });
        if (!error) uploaded.push(supabaseClient.storage.from(MEDIA_BUCKET).getPublicUrl(path).data.publicUrl);
      }
      if (!uploaded.length) throw new Error('No valid images were uploaded. Use images up to 10 MB.');
      await onUploaded(uploaded);
      input.value = '';
      status.textContent = `${uploaded.length} photo${uploaded.length === 1 ? '' : 's'} uploaded.`;
    } catch (error) { status.textContent = error.message; }
    button.disabled = false;
  });
}
async function loadAdminEventPhotoLibrary() {
  const library = $('adminEventPhotoLibrary');
  if (!library) return;
  library.hidden = false;
  library.innerHTML = '<div style="padding:.7rem;color:var(--muted);">Loading photo library…</div>';
  try {
    const images = await getPhotoLibraryImages();
    library.innerHTML = images.length ? `<div class="photo-library-grid">${images.map(image => `<button type="button" class="photo-library-option" data-photo="${esc(image)}" title="${esc(image)}"><img src="${esc(image)}" alt="" loading="lazy" decoding="async"><span><i class="fas fa-check"></i></span>${mediaDeleteButton(image)}</button>`).join('')}</div>` : '<div style="padding:.7rem;color:var(--muted);">No image assets found.</div>';
    setupPhotoUploadControls(library, async uploaded => { const last = uploaded[uploaded.length - 1]; $('evImgPathRef').value = last; $('evImgUrl').value = last; await loadAdminEventPhotoLibrary(); });
    library.querySelectorAll('.photo-library-option').forEach(option => option.addEventListener('click', () => {
      const input = $('evImgPathRef');
      const preview = $('evImgPreview');
      if (input) input.value = option.dataset.photo;
      if (preview) { preview.src = option.dataset.photo; preview.style.display = 'block'; }
      if ($('evImgUrl')) $('evImgUrl').value = option.dataset.photo;
      if ($('evImgPreviewWrap')) $('evImgPreviewWrap').style.display = 'block';
      library.querySelectorAll('.photo-library-option').forEach(item => item.classList.toggle('selected', item === option));
    }));
    bindMediaDeleteControls(library, loadAdminEventPhotoLibrary);
  } catch (error) { library.innerHTML = `<div style="padding:.7rem;color:var(--red);">${esc(error.message)}</div>`; }
}
if ($('openAdminEventPhotoLibrary')) $('openAdminEventPhotoLibrary').addEventListener('click', loadAdminEventPhotoLibrary);
function getWofPhotos(value) {
  const values = Array.isArray(value) ? value : String(value || '').split(/[\n,]/);
  return [...new Set(values.map(photo => String(photo).trim()).filter(Boolean))];
}
function setWofPhotoFields(photos) {
  const uniquePhotos = getWofPhotos(photos);
  if (wofPhotoInput) wofPhotoInput.value = uniquePhotos.shift() || '';
  if (wofPhotosInput) wofPhotosInput.value = uniquePhotos.join('\n');
  if (wofPhotoInput) wofPhotoInput.dispatchEvent(new Event('input'));
}
async function loadWofPhotoLibrary() {
  const library = $('wofPhotoLibrary');
  if (!library) return;
  library.hidden = false;
  library.innerHTML = '<div style="padding:.7rem;color:var(--muted);">Loading photo library…</div>';
  try {
    const images = await getPhotoLibraryImages();
    if (!images.length) {
      library.innerHTML = '<div style="padding:.7rem;color:var(--muted);">No image assets found.</div>';
      return;
    }
    const selected = new Set(getWofPhotos(`${wofPhotoInput?.value || ''}\n${wofPhotosInput?.value || ''}`));
    library.innerHTML = `<div class="photo-library-grid">${images.map(image => `<button type="button" class="photo-library-option${selected.has(image) ? ' selected' : ''}" data-photo="${esc(image)}" title="${esc(image)}"><img src="${esc(image)}" alt="" loading="lazy" decoding="async"><span><i class="fas fa-check"></i></span>${mediaDeleteButton(image)}</button>`).join('')}</div>`;
    setupPhotoUploadControls(library, async uploaded => { setWofPhotoFields([...getWofPhotos(`${wofPhotoInput?.value || ''}\n${wofPhotosInput?.value || ''}`), ...uploaded]); await loadWofPhotoLibrary(); });
    library.querySelectorAll('.photo-library-option').forEach(option => option.addEventListener('click', () => {
      const current = new Set(getWofPhotos(`${wofPhotoInput?.value || ''}\n${wofPhotosInput?.value || ''}`));
      const photo = option.dataset.photo;
      if (current.has(photo)) {
        current.delete(photo);
        option.classList.remove('selected');
      } else {
        current.add(photo);
        option.classList.add('selected');
      }
      setWofPhotoFields([...current]);
    }));
    bindMediaDeleteControls(library, loadWofPhotoLibrary);
  } catch (error) {
    library.innerHTML = `<div style="padding:.7rem;color:var(--red);">${esc(error.message)}</div>`;
  }
}
if ($('openWofPhotoLibrary')) $('openWofPhotoLibrary').addEventListener('click', loadWofPhotoLibrary);

function adminTeamGalleryPhotos(value) { return [...new Set(String(value || '').split(/[\n,]/).map(item => item.trim()).filter(Boolean))]; }
function renderAdminTeamGallery(photos) {
  const preview = $('adminTeamGalleryPreview');
  if (preview) preview.innerHTML = photos.map(photo => `<img class="team-gallery-admin-preview-image" src="${esc(photo)}" alt="Team gallery preview" loading="lazy" decoding="async" onerror="this.remove()">`).join('');
}
async function loadAdminTeamGallery() {
  const input = $('adminTeamGalleryPhotos');
  if (!input || input.dataset.loaded) return;
  input.dataset.loaded = 'true';
  try {
    const snap = await db.collection('teamGallery').doc('main').get();
    const photos = snap.exists ? snap.data().photos || [] : [];
    input.value = photos.join('\n');
    renderAdminTeamGallery(photos);
  } catch (error) { toast(error.message || 'Unable to load team gallery', 'err'); }
}
async function openAdminTeamGalleryLibrary() {
  const library = $('adminTeamGalleryLibrary');
  const input = $('adminTeamGalleryPhotos');
  if (!library || !input) return;
  library.hidden = false;
  library.innerHTML = '<div style="padding:.7rem;color:var(--muted);">Loading media library…</div>';
  const images = await getPhotoLibraryImages();
  const selected = new Set(adminTeamGalleryPhotos(input.value));
  library.innerHTML = images.length ? `<div class="photo-library-grid">${images.map(image => `<button type="button" class="photo-library-option${selected.has(image) ? ' selected' : ''}" data-photo="${esc(image)}"><img src="${esc(image)}" alt="" loading="lazy" decoding="async"><span><i class="fas fa-check"></i></span>${mediaDeleteButton(image)}</button>`).join('')}</div>` : '<div style="padding:.7rem;color:var(--muted);">No photos found.</div>';
  setupPhotoUploadControls(library, async uploaded => { input.value = [...new Set([...adminTeamGalleryPhotos(input.value), ...uploaded])].join('\n'); renderAdminTeamGallery(adminTeamGalleryPhotos(input.value)); await openAdminTeamGalleryLibrary(); });
  library.querySelectorAll('.photo-library-option').forEach(option => option.addEventListener('click', () => {
    const photos = new Set(adminTeamGalleryPhotos(input.value));
    if (photos.has(option.dataset.photo)) { photos.delete(option.dataset.photo); option.classList.remove('selected'); } else { photos.add(option.dataset.photo); option.classList.add('selected'); }
    input.value = [...photos].join('\n'); renderAdminTeamGallery([...photos]);
  }));
  bindMediaDeleteControls(library, openAdminTeamGalleryLibrary);
}
if ($('openAdminTeamGalleryLibrary')) $('openAdminTeamGalleryLibrary').addEventListener('click', openAdminTeamGalleryLibrary);
if ($('saveAdminTeamGallery')) $('saveAdminTeamGallery').addEventListener('click', async () => {
  const photos = adminTeamGalleryPhotos($('adminTeamGalleryPhotos').value);
  const status = $('adminTeamGalleryStatus');
  try {
    await db.collection('teamGallery').doc('main').set({ photos, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
    status.textContent = `${photos.length} team photo${photos.length === 1 ? '' : 's'} saved.`; status.style.display = 'block'; status.style.color = 'var(--green)';
    toast('Team gallery saved', 'ok');
  } catch (error) { status.textContent = error.message; status.style.display = 'block'; status.style.color = 'var(--red)'; }
});
if (wofPhotoInput) wofPhotoInput.addEventListener('input', () => {
  const wrap = $('wofPhotoPreviewWrap'), img = $('wofPhotoPreview'), path = wofPhotoInput.value.trim();
  if (!path) { wrap.style.display = 'none'; return; }
  img.onload = () => { wrap.style.display = 'block'; };
  img.onerror = () => { wrap.style.display = 'none'; };
  img.src = path;
});

function updateWofAdminFields() {
  const category = $('wofCategory')?.value || 'academic';
  document.querySelectorAll('.wof-field').forEach(field => {
    field.style.display = field.dataset.categories.split(',').includes(category) ? '' : 'none';
  });
}
if ($('wofCategory')) $('wofCategory').addEventListener('change', updateWofAdminFields);

function loadWof() {
  const wcf = $('wofCatFilter'); if (wcf) wcf.addEventListener('change', renderWof);
  db.collection('walloffame').onSnapshot(snap => { window._wofDocs = snap.docs.map(d => ({ id: d.id, ...d.data() })); renderWof(); });
}
function renderWof() {
  const tbody = $('wofTbody'); if (!tbody) return;
  const cat = ($('wofCatFilter') || {}).value || 'all';
  let docs = (window._wofDocs || []);
  if (cat !== 'all') docs = docs.filter(d => d.category === cat);
  if (!docs.length) { tbody.innerHTML = '<tr class="empty-row"><td colspan="5">No entries yet.</td></tr>'; return; }
  const catB = { academic: '<span class="badge badge-blue">Academic</span>', event: '<span class="badge badge-gold">Event</span>', contributor: '<span class="badge badge-green">Contributor</span>', community: '<span class="badge badge-muted">Honour</span>' };
  tbody.innerHTML = docs.map(d => `<tr>
    <td><strong>${esc(d.name || '—')}</strong></td>
    <td>${catB[d.category] || d.category}</td>
    <td>${esc(d.cgpa || d.prize || d.points || d.awardName || '—')}</td>
    <td>${esc(d.course || d.organisation || d.org || '—')}</td>
    <td style="white-space:nowrap; text-align:center;">
      <div class="table-actions">
      <button class="action-btn view edit-wof-btn" data-id="${d.id}" title="Edit Entry"><i class="fas fa-edit"></i></button>
      <button class="action-btn delete del-wof-btn" data-id="${d.id}" title="Delete Entry"><i class="fas fa-trash"></i></button>
      </div>
    </td></tr>`).join('');
}
$('openWofModal').addEventListener('click', () => {
  ['wofDocId', 'wofName', 'wofCgpa', 'wofCourse', 'wofAwardName', 'wofPrize', 'wofTeam', 'wofAwardNameContributor', 'wofPoints', 'wofAwardNameCommunity', 'wofOrganisation', 'wofDesc', 'wofPhoto', 'wofPhotos', 'wofYear'].forEach(id => { const el = $(id); if (el) el.value = ''; });
  $('wofModalTitle').innerHTML = '<i class="fas fa-trophy" style="margin-right:.5rem;opacity:.8;"></i> Add Wall of Fame Entry';
  $('wofCategory').value = 'academic'; updateWofAdminFields(); $('wofModal').classList.add('open');
});
['closeWofModal', 'closeWofModal2'].forEach(id => { const el = $(id); if (el) el.addEventListener('click', () => $('wofModal').classList.remove('open')); });
$('wofModal').addEventListener('click', e => { if (e.target === $('wofModal')) $('wofModal').classList.remove('open'); });
$('saveWofBtn').addEventListener('click', async () => {
  const name = ($('wofName') || {}).value?.trim();
  if (!name) { toast('Name/Title required', 'err'); return; }
  const category = ($('wofCategory') || {}).value || 'academic';
  const cgpa = ($('wofCgpa') || {}).value?.trim();
  const awardName = category === 'event' ? ($('wofAwardName') || {}).value?.trim() : category === 'contributor' ? ($('wofAwardNameContributor') || {}).value?.trim() : ($('wofAwardNameCommunity') || {}).value?.trim();
  const course = ($('wofCourse') || {}).value?.trim();
  const prize = ($('wofPrize') || {}).value?.trim();
  const organisation = ($('wofOrganisation') || {}).value?.trim();
  const photos = getWofPhotos(`${($('wofPhoto') || {}).value || ''}\n${($('wofPhotos') || {}).value || ''}`);
  if (category === 'academic' && (!cgpa || !course)) { toast('Academic entries require CGPA and course', 'err'); return; }
  if (category === 'event' && (!awardName || !prize)) { toast('Event awards require event name and prize/position', 'err'); return; }
  if (category === 'contributor' && !awardName) { toast('Contributor entries require a contribution or role', 'err'); return; }
  if (category === 'community' && (!awardName || !organisation)) { toast('Community honours require the honour and awarding organisation', 'err'); return; }
  const data = {
    name, title: category === 'academic' ? name : awardName || name, category, cgpa: category === 'academic' ? cgpa || null : null,
    prize: category === 'event' ? ($('wofPrize') || {}).value?.trim() || null : null, awardName: awardName || null,
    team: category === 'event' ? ($('wofTeam') || {}).value?.trim() || null : null,
    points: category === 'contributor' ? Number(($('wofPoints') || {}).value || 0) : 0,
    course: category === 'academic' ? course || null : null,
    organisation: category === 'community' ? organisation || null : null,
    description: ($('wofDesc') || {}).value?.trim() || null, quote: ($('wofDesc') || {}).value?.trim() || null,
    photos, photo: photos[0] || null, imageUrl: photos[0] || null,
    imgPathRef: photos[0] || null, year: ($('wofYear') || {}).value?.trim() || null,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  };
  const docId = ($('wofDocId') || {}).value;
  try {
    if (docId) {
      await db.collection('walloffame').doc(docId).update(data);
      toast('Entry updated', 'ok');
      await audit('Update WoF', name);
      const localW = (window._wofDocs || []).find(x => x.id === docId);
      if (localW) Object.assign(localW, { ...data, id: docId });
    } else {
      data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      const ref = await db.collection('walloffame').add(data);
      toast('Entry added', 'ok');
      await audit('Add WoF', name);
      if (window._wofDocs) window._wofDocs.unshift({ ...data, id: ref.id, createdAt: new Date().toISOString() });
    }
    renderWof();
    $('wofModal').classList.remove('open');
  } catch (e) { toast(e.message, 'err'); }
});

/* FAQs */
function loadFaqs() {
  db.collection('faqs').orderBy('createdAt', 'desc').onSnapshot(snap => {
    const tbody = $('faqTbody'); if (!tbody) return;
    if (snap.empty) { tbody.innerHTML = '<tr class="empty-row"><td colspan="4">No FAQs yet.</td></tr>'; return; }
    tbody.innerHTML = snap.docs.map(doc => {
      const f = doc.data(); return `<tr>
      <td>${esc(f.question || '')}</td><td>${esc(f.answer || '')}</td>
      <td>${esc(f.askedBy || 'Admin')}</td>
      <td style="white-space:nowrap; text-align:center;">
        <div class="table-actions">
        <button class="action-btn view edit-faq-btn" data-id="${doc.id}" title="Edit FAQ"><i class="fas fa-edit"></i> Edit</button>
        <button class="action-btn delete del-faq-btn" data-id="${doc.id}" title="Delete FAQ"><i class="fas fa-trash"></i> Delete</button>
        </div>
      </td>
    </tr>`;
    }).join('');
  });
}
const aff = $('addFaqForm');
if (aff) aff.addEventListener('submit', async e => {
  e.preventDefault();
  const q = ($('faqQuestion') || {}).value?.trim(), a = ($('faqAnswer') || {}).value?.trim();
  const docId = ($('faqDocId') || {}).value?.trim();
  if (!q || !a) { toast('Fill both fields', 'err'); return; }
  try {
    if (docId) {
      await db.collection('faqs').doc(docId).update({ question: q, answer: a });
      toast('FAQ updated', 'ok');
      await audit('Update FAQ', q);
      $('faqDocId').value = '';
      if ($('faqSaveBtn')) $('faqSaveBtn').innerHTML = '<i class="fas fa-plus"></i> Add';
      if ($('faqCancelEditBtn')) $('faqCancelEditBtn').style.display = 'none';
    } else {
      await db.collection('faqs').add({ question: q, answer: a, askedBy: _name, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
      toast('FAQ added', 'ok');
      await audit('Add FAQ', q);
    }
    e.target.reset();
  } catch (err) { toast(err.message, 'err'); }
});
const faqCancelEdit = $('faqCancelEditBtn');
if (faqCancelEdit) {
  faqCancelEdit.addEventListener('click', () => {
    if ($('faqQuestion')) $('faqQuestion').value = '';
    if ($('faqAnswer')) $('faqAnswer').value = '';
    if ($('faqDocId')) $('faqDocId').value = '';
    if ($('faqSaveBtn')) $('faqSaveBtn').innerHTML = '<i class="fas fa-plus"></i> Add';
  });
}

function loadContributions() {
  db.collection('contributions').orderBy('createdAt', 'desc').onSnapshot(snap => {
    const tbody = $('contributionsTbody'); if (!tbody) return;
    if (snap.empty) { tbody.innerHTML = '<tr class="empty-row"><td colspan="5">No contributions.</td></tr>'; return; }
    tbody.innerHTML = snap.docs.map(doc => {
      const c = doc.data(); return `<tr>
      <td>${esc(c.title || 'No title')}</td>
      <td style="max-width:260px;">${esc(c.details || '')}</td>
      <td>${esc(c.name || 'Anonymous')}</td>
      <td>${c.fileURL ? `<a href="${esc(acWebUrl(c.fileURL) || "#")}" target="_blank" style="color:var(--blue);">View</a>` : 'No file'}</td>
      <td style="white-space:nowrap; text-align:center;">
        <div class="table-actions">
        <button class="action-btn save approve-contrib-btn" data-id="${doc.id}" title="Approve Contribution"><i class="fas fa-check"></i> Approve</button>
        <button class="action-btn delete del-contrib-btn" data-id="${doc.id}" title="Delete Contribution"><i class="fas fa-trash"></i> Delete</button>
        </div>
      </td></tr>`;
    }).join('');
  });
}

/* PROJECTS */
function loadProjects() {
  db.collection('projects').orderBy('createdAt', 'desc').onSnapshot(snap => {
    const tbody = $('projectsTbody'); if (!tbody) return;
    if (snap.empty) { tbody.innerHTML = '<tr class="empty-row"><td colspan="5">No projects.</td></tr>'; return; }
    tbody.innerHTML = snap.docs.map(doc => {
      const p = doc.data(); return `<tr>
      <td>${esc(p.title || '')}</td>
      <td style="max-width:170px;">${esc(p.description || '')}</td>
      <td>${esc(p.ownerName || '')}</td>
      <td>${(p.requiredSkills || []).map(s => `<span class="badge badge-blue">${esc(s)}</span>`).join(' ')}</td>
      <td style="white-space:nowrap; text-align:center;"><button class="action-btn delete del-proj-btn" data-id="${doc.id}" title="Delete Project"><i class="fas fa-trash"></i> Delete</button></td>
    </tr>`;
    }).join('');
  });
}

/* AUDIT */
function loadAudit() {
  db.collection('auditLogs').orderBy('timestamp', 'desc').limit(200).onSnapshot(snap => {
    const tbody = $('auditTbody'); if (!tbody) return;
    if (snap.empty) { tbody.innerHTML = '<tr class="empty-row"><td colspan="6">No logs.</td></tr>'; return; }
    tbody.innerHTML = snap.docs.map(doc => {
      const l = doc.data(); return `<tr>
      <td><input type="checkbox" class="row-sel audit-cb" value="${doc.id}"></td>
      <td style="white-space:nowrap;font-size:.73rem;">${l.timestamp?.toDate ? l.timestamp.toDate().toLocaleString() : ''}</td>
      <td>${esc(l.userName || '')}</td>
      <td>${esc(l.actionType || '')}</td>
      <td style="max-width:190px;font-size:.78rem;color:var(--muted);">${esc(l.details || '')}</td>
      <td><button class="btn btn-danger btn-sm del-audit-btn" data-id="${doc.id}"><i class="fas fa-trash"></i></button></td>
    </tr>`;
    }).join('');
  });
}
const daa = $('deleteAllAudit'), dsa = $('deleteSelectedAudit'), saa = $('selectAllAudit');
setupBulkDelete('selectAllAudit', 'auditTbody', 'deleteSelectedAudit', 'deleteAllAudit', 'auditLogs', 'Clear Audit Logs');

/* NOTIFICATIONS */
const nf = $('notifForm');
if (nf) nf.addEventListener('submit', async e => {
  e.preventDefault();
  const msg = ($('notifMsg') || {}).value?.trim(), uid = ($('notifUid') || {}).value?.trim();
  if (!msg) { toast('Message required', 'err'); return; }
  try { await db.collection('notifications').add({ to: uid || 'all', message: msg, timestamp: firebase.firestore.FieldValue.serverTimestamp() }); e.target.reset(); toast('Notification sent', 'ok'); await audit('Send Notification', msg.slice(0, 60)); } catch (err) { toast(err.message, 'err'); }
});

/* ═══════════════════════════════════════════
   MASTER CLICK HANDLER
═══════════════════════════════════════════ */
document.getElementById('mainContent').addEventListener('click', async e => {
  const btn = e.target.closest('button'); if (!btn) return;
  const id = btn.dataset.id || btn.dataset.uid;
  const row = btn.closest('tr');

  // ── Users ──
  if (btn.classList.contains('save-user-btn')) {
    const data = { name: row.querySelector('.eu-name').value, phone: row.querySelector('.eu-phone').value, updatedAt: firebase.firestore.FieldValue.serverTimestamp() };
    try {
      btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
      await db.collection('users').doc(id).update(data);
      toast('User saved ✓', 'ok');
      await audit('Update User', `${data.name}→${data.role}`);
      const localU = allUsers.find(x => x.id === id);
      if (localU) Object.assign(localU, { name: data.name, phone: data.phone });
      renderUsers();
      updateSecurityAlert();
    } catch (err) { toast(err.message, 'err'); } finally { btn.disabled = false; btn.innerHTML = '<i class="fas fa-save"></i>'; } return;
  }
  if (btn.classList.contains('del-user-btn')) {
    if (_role !== 'admin' && !isPlatformOwner()) { toast('Only Admin or Owner can delete users', 'err'); return; }
    if (OWNERS.includes(id)) { toast('Cannot delete primary admin', 'err'); return; }
    const userName = row.querySelector('.eu-name')?.value || id;
    if (!await customConfirm(`Permanently delete user "${userName}"? This cannot be undone.`)) return;
    try {
      btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i>';
      await db.collection('users').doc(id).delete();
      toast('User deleted', 'ok');
      await audit('Delete User', `Deleted ${userName} (${id})`);
      const idx = allUsers.findIndex(x => x.id === id);
      if (idx !== -1) allUsers.splice(idx, 1);
      renderUsers(); loadStats();
    } catch (err) { toast(err.message, 'err'); btn.disabled = false; btn.innerHTML = '<i class="fas fa-trash-alt"></i>'; } return;
  }
  if (btn.classList.contains('view-user-btn')) {
    const u = allUsers.find(x => x.id === id); if (!u) return;
    // User Profile Details - Refined
    const b = $('userDetailsBody'); if (!b) return;
    const isAdminView = _role === 'admin' || isPlatformOwner();
    const fmtDate = (d) => { const t = parseDate(d); return t ? new Date(t).toLocaleString('en-IN') : '—'; };
    const joined = fmtDate(u.createdAt);
    const updated = fmtDate(u.updatedAt);
    const lastLogin = fmtDate(u.lastLogin);
    
    // Build detail rows - Always show gender
    let detailHTML = `
      <div><strong>Email:</strong><br>${esc(u.email || '—')}</div>
      <div><strong>Phone:</strong><br>${esc(u.phone || '—')}</div>
      <div><strong>College:</strong><br>${esc(u.college || '—')}</div>
      <div><strong>Course:</strong><br>${esc(u.course || '—')}</div>
      <div><strong>Year:</strong><br>${esc(u.year || '—')}</div>
      <div><strong>Gender:</strong><br>${esc(u.gender || '—')}</div>
      <div><strong>Points:</strong><br>${u.points || 0}</div>
    `;
    
    // Role-based visibility for Email Verification & Auth Details
    if (isAdminView) {
      const pId = u.providerId;
      const pLabel = !pId ? 'Unknown' : pId === 'google.com' ? 'Google Account' : (pId === 'phone' ? 'Phone Number' : 'Email/Password');
      
      detailHTML += `
        <div><strong>Email Verified:</strong><br>${u.emailVerified ? '<span style="color:var(--green); font-weight:700;">Yes</span>' : '<span style="color:var(--red); font-weight:700;">No</span>'}</div>
        <div><strong>Auth Provider:</strong><br>${pLabel}</div>
        <div><strong>Activity Count:</strong><br>${u.activityCount || 0} logins</div>
      `;
    }

    b.innerHTML = `
          <div style="display:flex; gap:1.5rem; margin-bottom:1.5rem; align-items:center;">
            <img src="${esc(acWebUrl(u.avatarURL || u.avatarUrl || u.photoURL, true) || 'assets/images/ascentcirclelogo.png')}" loading="lazy" decoding="async" style="width:80px; height:80px; border-radius:50%; object-fit:cover; border:2px solid var(--gold);">
            <div>
              <h3 style="margin:0; font-size:1.2rem;">${esc(u.name || 'No Name')}</h3>
              <p style="margin:4px 0; color:var(--muted); font-size:0.85rem;">UID: ${esc(u.id)}</p>
              <div style="display:flex; gap:0.5rem; align-items:center;">
                <span class="badge ${u.role === 'admin' ? 'badge-danger' : u.role === 'team' ? 'badge-warning' : 'badge-primary'}">${esc(u.role)}</span>
                ${isAdminView && u.email && !u.emailVerified ? `<button class="action-btn save resend-verification"><i class="fas fa-envelope"></i> Resend verification</button>` : ''}
              </div>
            </div>
          </div>
          <div style="display:grid; grid-template-columns: 1fr 1fr; gap:1rem; font-size:0.85rem;">
            ${detailHTML}
          </div>
          <div style="margin-top:1.5rem; font-size:0.85rem;">
            <strong>Bio:</strong>
            <p style="margin-top:0.5rem; padding:0.8rem; background:var(--bg2); border-radius:8px; line-height:1.5;">${esc(u.bio || 'No bio provided.')}</p>
          </div>
          <div style="margin-top:1rem; font-size:0.85rem;">
            <strong>Interests:</strong>
            <div style="display:flex; flex-wrap:wrap; gap:0.5rem; margin-top:0.5rem;">
              ${(u.interests || []).map(i => `<span style="padding:2px 8px; background:var(--gold); color:var(--navy); border-radius:4px; font-size:0.7rem; font-weight:600;">${esc(i)}</span>`).join('') || '<span style="color:var(--muted)">None</span>'}
            </div>
          </div>
          <div style="margin-top:1.5rem; display:grid; grid-template-columns: 1fr 1fr; gap:1rem; font-size:0.75rem; color:var(--muted); border-top:1px solid var(--border); padding-top:1rem;">
            <div><strong>Joined:</strong> ${joined}</div>
            <div><strong>Updated:</strong> ${updated}</div>
            <div><strong>Last Login:</strong> ${lastLogin}</div>
          </div>
        `;
    const resend = b.querySelector('.resend-verification');
    if (resend) resend.onclick = () => resendVerification(u, resend);
    const avatar = b.querySelector('img');
    if (avatar) avatar.onerror = () => { avatar.onerror = null; avatar.src = 'assets/images/ascentcirclelogo.png'; };
    $('userDetailsModal').classList.add('open');
    return;
  }
  // ── Queries ──
  if (btn.classList.contains('save-query-btn')) { const ans = row.querySelector('.qans').value.trim(); try { await db.collection('communityQueries').doc(id).update({ answer: ans }); toast('Answer saved', 'ok'); } catch (err) { toast(err.message, 'err'); } return; }
  if (btn.classList.contains('approve-faq-btn')) {
    const qDoc = await db.collection('communityQueries').doc(id).get(); const q = qDoc.data();
    const ans = row.querySelector('.qans').value.trim();
    if (!ans) { toast('Add an answer first', 'err'); return; }
    await db.collection('communityQueries').doc(id).update({ answer: ans });
    await db.collection('faqs').add({ question: q.query || q.question || '', answer: ans, askedBy: q.name || 'User', createdAt: firebase.firestore.FieldValue.serverTimestamp() });
    toast('Approved as FAQ', 'ok'); await audit('Approve as FAQ', q.query || q.question || ''); return;
  }
  if (btn.classList.contains('del-query-btn')) { if (!await customConfirm('Delete?')) return; try { await db.collection('communityQueries').doc(id).delete(); toast('Deleted', 'ok'); } catch (err) { toast(err.message, 'err'); } return; }
  // ── Q&A ──
  if (btn.classList.contains('save-qa-btn')) { const ans = row.querySelector('.qaans').value.trim(); try { await db.collection('qna').doc(id).update({ answer: ans }); toast('Saved', 'ok'); } catch (err) { toast(err.message, 'err'); } return; }
  if (btn.classList.contains('del-qa-btn')) { if (!await customConfirm('Delete?')) return; try { const replies = await db.collection('qna').doc(id).collection('replies').get(); const b = db.batch(); replies.forEach(d => b.delete(d.ref)); b.delete(db.collection('qna').doc(id)); await b.commit(); toast('Deleted', 'ok'); } catch (err) { toast(err.message, 'err'); } return; }
  // ── Forum ──
  if (btn.classList.contains('forum-approve')) { try { await db.collection('posts').doc(id).update({ flagged: false, moderationStatus: 'approved_manually' }); toast('Approved', 'ok'); } catch (err) { toast(err.message, 'err'); } return; }
  if (btn.classList.contains('forum-flag')) { try { await db.collection('posts').doc(id).update({ flagged: true, moderationStatus: 'flagged_manually' }); toast('Flagged', 'ok'); } catch (err) { toast(err.message, 'err'); } return; }
  if (btn.classList.contains('forum-del')) { if (!await customConfirm('Delete post?')) return; try { const ref = db.collection('posts').doc(id); const rs = await ref.collection('replies').get(); const b = db.batch(); rs.forEach(d => b.delete(d.ref)); b.delete(ref); await b.commit(); toast('Deleted', 'ok'); } catch (err) { toast(err.message, 'err'); } return; }
  // ── Contact ──
  if (btn.classList.contains('save-inq-btn')) { const reply = row.querySelector('.ireply').value.trim(); try { await db.collection('inquiries').doc(id).update({ reply, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }); toast('Reply saved', 'ok'); } catch (err) { toast(err.message, 'err'); } return; }
  if (btn.classList.contains('del-inq-btn')) {
    if (!isPlatformOwner()) { toast('Only the Owner can delete inquiries', 'err'); return; }
    if (!await customConfirm('Delete inquiry?')) return;
    try { await db.collection('inquiries').doc(id).delete(); toast('Deleted', 'ok'); } catch (err) { toast(err.message, 'err'); } return;
  }
  // ── Announcements ──
  if (btn.classList.contains('toggle-ann-btn')) { const isActive = btn.dataset.active === 'true'; try { await db.collection('announcements').doc(id).update({ active: !isActive, updatedAt: firebase.firestore.FieldValue.serverTimestamp() }); toast(isActive ? 'Deactivated' : 'Activated', 'ok'); } catch (err) { toast(err.message, 'err'); } return; }
  if (btn.classList.contains('del-ann-btn')) { if (!await customConfirm('Delete announcement?')) return; try { await db.collection('announcements').doc(id).delete(); toast('Deleted', 'ok'); await audit('Delete Announcement', id); } catch (err) { toast(err.message, 'err'); } return; }
  if (btn.classList.contains('dup-ann-btn')) {
    const doc = (window._annDocs || []).find(d => d.id === id); if (!doc) return;
    const copy = { ...doc }; delete copy.id; copy.title = 'Copy of ' + copy.title; copy.active = false; copy.readCount = 0; copy.createdAt = firebase.firestore.FieldValue.serverTimestamp(); copy.updatedAt = firebase.firestore.FieldValue.serverTimestamp();
    try { await db.collection('announcements').add(copy); toast('Duplicated!', 'ok'); } catch (e) { toast(e.message, 'err'); } return;
  }
  if (btn.classList.contains('edit-ann-btn')) {
    const doc = (window._annDocs || []).find(d => d.id === id); if (!doc) return;
    clearAnnModal();
    $('annDocId').value = id; $('annModalTitle').innerHTML = '<i class="fas fa-bullhorn" style="margin-right:.5rem;opacity:.8;"></i> Edit Announcement';
    if ($('ann-title')) $('ann-title').value = doc.title || '';
    if ($('ann-msg')) $('ann-msg').value = doc.message || '';
    if ($('ann-img')) $('ann-img').value = doc.imageUrl || '';
    if ($('ann-img-path')) $('ann-img-path').value = doc.imageUrl || '';
    if ($('ann-btn-text')) $('ann-btn-text').value = doc.btnText || '';
    if ($('ann-btn-link')) $('ann-btn-link').value = doc.btnLink || '';
    if ($('ann-type')) $('ann-type').value = doc.type || 'info';
    if ($('ann-expiry')) $('ann-expiry').value = doc.expiry || '';
    if ($('ann-active')) $('ann-active').checked = !!doc.active;
    if ($('ann-pinned')) $('ann-pinned').checked = !!doc.pinned;
    if ($('ann-audience')) $('ann-audience').value = doc.audience || 'all';
    if ($('ann-priority')) $('ann-priority').value = doc.priority || 0;
    if ($('ann-color')) $('ann-color').value = doc.color || '';
    // select matching color swatch
    document.querySelectorAll('.color-swatch').forEach(s => { s.classList.toggle('selected', s.dataset.color === (doc.color || '')); });
    if (doc.imageUrl) { $('annImgPathPreviewWrap').style.display = 'block'; $('annImgPathPreview').src = doc.imageUrl; $('annImgPathPreview').style.display = 'block'; }
    $('annModal').classList.add('open'); return;
  }
  // Scheduled posts
  if (btn.classList.contains('pub-sch-btn')) {
    if (!await customConfirm('Publish this scheduled post now?')) return;
    const snap = await db.collection('scheduledPosts').doc(id).get(); const s = snap.data();
    try {
      await db.collection('announcements').add({ title: s.title, message: s.message, type: s.type || 'info', audience: s.audience || 'all', btnText: s.btnText || null, btnLink: s.btnLink || null, active: true, pinned: false, readCount: 0, priority: 0, color: '', imageUrl: null, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
      await db.collection('scheduledPosts').doc(id).update({ published: true });
      toast('Published!', 'ok');
    } catch (e) { toast(e.message, 'err'); } return;
  }
  if (btn.classList.contains('del-sch-btn')) { if (!await customConfirm('Delete scheduled post?')) return; try { await db.collection('scheduledPosts').doc(id).delete(); toast('Deleted', 'ok'); } catch (err) { toast(err.message, 'err'); } return; }
  // ── Pending Resources ──
  if (btn.classList.contains('approve-res-btn')) { if (!await customConfirm('Approve resource?')) return; btn.disabled = true; btn.textContent = '…'; try { await db.collection('resources').doc(id).update({ status: 'approved' }); toast('Approved', 'ok'); await audit('Approve Resource', id); } catch (err) { toast(err.message, 'err'); btn.disabled = false; } return; }
  if (btn.classList.contains('reject-res-btn')) { if (!await customConfirm('Reject resource?')) return; try { await db.collection('resources').doc(id).update({ status: 'rejected' }); toast('Rejected', 'ok'); await audit('Reject Resource', id); } catch (err) { toast(err.message, 'err'); } return; }
  // ── Approved Resources ──
  if (btn.classList.contains('save-ar-btn')) {
    const title = row.querySelector('.ar-title') ? row.querySelector('.ar-title').value.trim() : '';
    const subject = row.querySelector('.ar-subject') ? row.querySelector('.ar-subject').value.trim() : '';
    const yearVal = row.querySelector('.ar-year') ? row.querySelector('.ar-year').value : '1';
    const typeVal = row.querySelector('.ar-type') ? row.querySelector('.ar-type').value : 'Notes';
    const link = row.querySelector('.ar-link') ? row.querySelector('.ar-link').value.trim() : '';

    if (!title || !link) {
      toast('Title and link are required', 'err');
      return;
    }

    try {
      await db.collection('resources').doc(id).update({
        title,
        subject,
        year: parseInt(yearVal) || yearVal,
        type: typeVal,
        link,
        updatedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      toast('Resource updated successfully!', 'ok');
      await audit('Update Approved Resource', title || id);
    } catch (err) {
      toast(err.message, 'err');
    }
    return;
  }
  if (btn.classList.contains('del-ar-btn')) { if (!await customConfirm('Permanently delete?')) return; try { await db.collection('resources').doc(id).delete(); toast('Deleted', 'ok'); await audit('Delete Resource', id); } catch (err) { toast(err.message, 'err'); } return; }
  if (btn.classList.contains('feature-ar-btn')) {
    const resource = allApprovedResources.find(item => item.id === id);
    if (!resource) { toast('Resource not found. Please refresh and try again.', 'err'); return; }
    const featured = !resource.featured;
    btn.disabled = true;
    try {
      await db.collection('resources').doc(id).update({ featured });
      toast(featured ? 'Added to Featured Notes' : 'Removed from Featured Notes', 'ok');
      await audit(featured ? 'Feature Resource' : 'Unfeature Resource', resource.title || id);
    } catch (err) {
      toast(err.message, 'err');
    } finally {
      btn.disabled = false;
    }
    return;
  }
  // ── Events ──
  if (btn.classList.contains('edit-event-btn')) {
    const ev = allEventsCache.find(x => x.id === id); if (!ev) return;
    clearEventModal();
    $('eventDocId').value = id; $('eventModalTitle').innerHTML = '<i class="fas fa-calendar-alt" style="margin-right:.5rem;opacity:.8;"></i> Edit Event';
    if ($('evTitle')) $('evTitle').value = ev.title || '';
    if ($('evLocation')) $('evLocation').value = ev.location || '';
    if ($('evPartner')) $('evPartner').value = ev.partner || '';
    if ($('evDesc')) $('evDesc').value = ev.description || '';
    if ($('evTags')) $('evTags').value = (ev.tags || []).join(', ');
    if ($('evRegLink')) $('evRegLink').value = ev.registerLink || '';
    if ($('evPrize')) $('evPrize').value = ev.prize || '';
    if ($('evMaxPart')) $('evMaxPart').value = ev.maxParticipants || '';
    if ($('evImgPathRef')) $('evImgPathRef').value = ev.imageUrl || ev.imgPathRef || '';
    if ($('evImgUrl')) $('evImgUrl').value = ev.imageUrl || ev.imgPathRef || '';
    // show preview if image exists
    const existingImg = ev.imageUrl || ev.imgPathRef || '';
    if (existingImg) {
      const pw = $('evImgPreviewWrap'), pi = $('evImgPreview'), pe = $('evImgPreviewError');
      if (pw && pi) {
        pw.style.display = 'block'; pe.style.display = 'none'; pi.style.display = 'none';
        pi.onload = () => { pi.style.display = 'block'; pe.style.display = 'none'; $('evImgUrl').value = existingImg; };
        pi.onerror = () => { pi.style.display = 'none'; pe.style.display = 'block'; };
        pi.src = existingImg;
      }
    }
    if ($('evFeatured')) $('evFeatured').checked = !!ev.featured;
    if ($('evStatusOverride')) $('evStatusOverride').value = ev.statusOverride || '';
    const mode = ev.dateMode || 'exact';
    if ($('evDateMode')) $('evDateMode').value = mode;
    if (mode === 'exact') { if ($('evStart')) $('evStart').value = ev.startDate || ''; if ($('evEnd')) $('evEnd').value = ev.endDate || ''; }
    else if (mode === 'month') { if ($('evMonth')) $('evMonth').value = ev.dateMonth || ''; if ($('evMonthYear')) $('evMonthYear').value = ev.dateYear || ''; }
    else if (mode === 'year') { if ($('evYearOnly')) $('evYearOnly').value = ev.dateYear || ''; }
    else if (mode === 'custom') { if ($('evCustomDate')) $('evCustomDate').value = ev.customDateText || ev.dateText || ''; }
    syncDateMode(); $('eventModal').classList.add('open'); return;
  }
  if (btn.classList.contains('del-event-btn')) {
    if (!await customConfirm('Delete event?')) return;
    try {
      await db.collection('events').doc(id).delete();
      toast('Event deleted', 'ok');
      await audit('Delete Event', id);
      const idx = allEventsCache.findIndex(x => x.id === id);
      if (idx !== -1) allEventsCache.splice(idx, 1);
      renderEventsGrid(); loadStats();
    } catch (err) { toast('Error: ' + err.message, 'err'); }
    return;
  }
  // ── Wall of Fame ──
  if (btn.classList.contains('approve-wof-proposal-btn')) {
    if (!await customConfirm('Approve and publish this Wall of Fame nomination?')) return;
    try {
      const snap = await db.collection('walloffame-proposals').doc(id).get();
      if (!snap.exists) throw new Error('Nomination not found');
      const p = snap.data();
      await db.collection('walloffame').add({
        name: p.name, title: p.title || p.awardName || p.name, category: p.category || 'academic', cgpa: p.cgpa || null, prize: p.prize || null,
        awardName: p.awardName || null, team: p.team || null, points: p.points || 0,
        course: p.course || null, organisation: p.organisation || p.course || null, year: p.year || null,
        photos: getWofPhotos(p.photos || p.photo), photo: getWofPhotos(p.photos || p.photo)[0] || null, imageUrl: getWofPhotos(p.photos || p.photo)[0] || null, imgPathRef: getWofPhotos(p.photos || p.photo)[0] || null,
        description: p.description || null, quote: p.quote || p.description || null,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(), updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
        approvedBy: auth.currentUser.uid, approvedAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      await db.collection('walloffame-proposals').doc(id).delete();
      toast('Wall of Fame entry published!', 'ok'); await audit('Approve Wall of Fame Nomination', p.name || id);
    } catch (err) { toast(err.message, 'err'); }
    return;
  }
  if (btn.classList.contains('reject-wof-proposal-btn')) {
    if (!await customConfirm('Reject this Wall of Fame nomination?')) return;
    try {
      const snap = await db.collection('walloffame-proposals').doc(id).get();
      await db.collection('walloffame-proposals').doc(id).delete();
      toast('Nomination rejected', 'ok'); await audit('Reject Wall of Fame Nomination', snap.exists ? snap.data().name || id : id);
    } catch (err) { toast(err.message, 'err'); }
    return;
  }
  if (btn.classList.contains('edit-wof-btn')) {
    const doc = (window._wofDocs || []).find(d => d.id === id); if (!doc) return;
    if ($('wofDocId')) $('wofDocId').value = id; if ($('wofModalTitle')) $('wofModalTitle').innerHTML = '<i class="fas fa-trophy" style="margin-right:.5rem;opacity:.8;"></i> Edit Entry';
    if ($('wofCategory')) $('wofCategory').value = doc.category || 'academic'; updateWofAdminFields(); if ($('wofName')) $('wofName').value = doc.name || '';
    if ($('wofCgpa')) $('wofCgpa').value = doc.cgpa || ''; if ($('wofCourse')) $('wofCourse').value = doc.course || '';
    if ($('wofAwardName')) $('wofAwardName').value = doc.awardName || ''; if ($('wofPrize')) $('wofPrize').value = doc.prize || '';
    if ($('wofTeam')) $('wofTeam').value = doc.team || ''; if ($('wofAwardNameContributor')) $('wofAwardNameContributor').value = doc.awardName || '';
    if ($('wofPoints')) $('wofPoints').value = doc.points || ''; if ($('wofAwardNameCommunity')) $('wofAwardNameCommunity').value = doc.awardName || '';
    if ($('wofOrganisation')) $('wofOrganisation').value = doc.organisation || '';
    if ($('wofDesc')) $('wofDesc').value = doc.description || doc.quote || ''; if ($('wofPhoto')) { const photos = getWofPhotos(doc.photos || doc.photo || doc.imageUrl || doc.imgPathRef); $('wofPhoto').value = photos.shift() || ''; if ($('wofPhotos')) $('wofPhotos').value = photos.join('\n'); $('wofPhoto').dispatchEvent(new Event('input')); }
    if ($('wofYear')) $('wofYear').value = doc.year || ''; $('wofModal').classList.add('open'); return;
  }
  if (btn.classList.contains('del-wof-btn')) {
    if (!await customConfirm('Delete entry?')) return;
    try {
      await db.collection('walloffame').doc(id).delete();
      toast('Deleted', 'ok');
      await audit('Delete WoF', id);
      const idx = (window._wofDocs || []).findIndex(x => x.id === id);
      if (idx !== -1) window._wofDocs.splice(idx, 1);
      renderWof();
    } catch (err) { toast('Error: ' + err.message, 'err'); } return;
  }
  // ── Contributions ──
  if (btn.classList.contains('approve-contrib-btn')) {
    if (!await customConfirm('Approve this contribution?')) return;
    try {
      const snap = await db.collection('contributions').doc(id).get();
      const c = snap.data();
      await db.collection('resources').add({ title: c.title || 'Contribution', link: c.fileURL || '#', type: 'Contribution', uploaderName: c.name || 'N/A', status: 'approved', createdAt: firebase.firestore.FieldValue.serverTimestamp() });
      await db.collection('contributions').doc(id).delete();
      toast('Approved', 'ok');
      await audit('Approve Contribution', c.title || id);
    } catch (err) { toast(err.message, 'err'); } return;
  }
  if (btn.classList.contains('del-contrib-btn')) { if (!await customConfirm('Reject?')) return; try { await db.collection('contributions').doc(id).delete(); toast('Rejected', 'ok'); } catch (err) { toast(err.message, 'err'); } return; }
  // ── Projects ──
  if (btn.classList.contains('del-proj-btn')) {
    if (!await customConfirm('Delete project?')) return;
    try {
      const ref = db.collection('projects').doc(id);
      const apps = await ref.collection('applications').get();
      const b = db.batch();
      apps.forEach(d => b.delete(d.ref));
      b.delete(ref);
      await b.commit();
      toast('Deleted', 'ok');
      await audit('Delete Project', id);
    } catch (err) { toast(err.message, 'err'); } return;
  }
  // ── Audit ──
  if (btn.classList.contains('del-audit-btn')) {
    if (!isPlatformOwner()) { toast('Only the Owner can delete logs', 'err'); return; }
    if (!await customConfirm('Delete this log entry?')) return;
    try {
      await db.collection('auditLogs').doc(id).delete();
      toast('Log deleted', 'ok');
    } catch (err) { toast('Error: ' + err.message, 'err'); } return;
  }
  // ── FAQ ──
  if (btn.classList.contains('edit-faq-btn')) {
    const doc = await db.collection('faqs').doc(id).get();
    if (!doc.exists) { toast('FAQ not found', 'err'); return; }
    const data = doc.data();
    if ($('faqQuestion')) $('faqQuestion').value = data.question || '';
    if ($('faqAnswer')) $('faqAnswer').value = data.answer || '';
    if ($('faqDocId')) $('faqDocId').value = id;
    if ($('faqSaveBtn')) {
      $('faqSaveBtn').innerHTML = '<i class="fas fa-save"></i> Save';
    }
    if ($('faqCancelEditBtn')) $('faqCancelEditBtn').style.display = 'inline-flex';
    document.querySelector('button[data-pane="faq"]').click();
    return;
  }
  if (btn.classList.contains('del-faq-btn')) {
    if (!await customConfirm('Delete FAQ?')) return;
    try {
      await db.collection('faqs').doc(id).delete();
      toast('Deleted', 'ok');
      await audit('Delete FAQ', id);
    } catch (err) { toast('Error: ' + err.message, 'err'); } return;
  }
  // ── Event Proposals ──
  if (btn.classList.contains('approve-ev-proposal-btn')) {
    if (!await customConfirm('Approve and publish this event?')) return;
    try {
      const snap = await db.collection('event-proposals').doc(id).get();
      if (!snap.exists) throw new Error('Proposal not found');
      const p = snap.data();
      const dateMode = p.dateMode || 'exact';
      const exactDate = p.date || null;
      const month = p.evMonth ? Number(p.evMonth) : null;
      const year = p.evYear ? Number(p.evYear) : null;
      const dateText = p.dateText || (dateMode === 'exact' && exactDate
        ? new Date(`${exactDate}T00:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })
        : dateMode === 'month' && month && year
          ? `${MNAMES[month - 1]} ${year}`
          : dateMode === 'year' && year
            ? String(year)
            : dateMode === 'custom'
              ? p.customDt || 'TBD'
              : 'TBD');

      // Build live event data
      const eventData = {
        title: p.title,
        category: p.category || 'General',
        dateText,
        startDate: dateMode === 'exact' ? exactDate : null,
        endDate: dateMode === 'exact' ? exactDate : null,
        dateMode,
        dateMonth: dateMode === 'month' ? month : null,
        dateYear: (dateMode === 'month' || dateMode === 'year') ? year : null,
        customDateText: dateMode === 'custom' ? p.customDt || null : null,
        location: p.venue || '',
        description: p.desc || '',
        partner: p.partner || '',
        registrationLink: p.regLink || '',
        prize: p.prize || '',
        maxParticipants: Number.isInteger(Number(p.maxPart)) && Number(p.maxPart) > 0 ? Number(p.maxPart) : null,
        tags: (p.tags || '').split(',').map(t => t.trim()).filter(Boolean),
        featured: p.featured || false,
        imageUrl: p.image || null,
        statusOverride: null,
        createdAt: firebase.firestore.FieldValue.serverTimestamp(),
        updatedAt: firebase.firestore.FieldValue.serverTimestamp(),
        approvedBy: auth.currentUser.uid
      };

      await db.collection('events').add(eventData);
      await db.collection('event-proposals').doc(id).delete();

      toast('Event published!', 'ok');
      await audit('Approve Event Proposal', p.title);
    } catch (err) {
      toast(err.message, 'err');
    }
    return;
  }
  if (btn.classList.contains('preview-ev-proposal-btn')) {
    previewProposal(id);
    return;
  }
  if (btn.classList.contains('reject-ev-proposal-btn')) {
    if (!await customConfirm('Reject this proposal?')) return;
    try {
      const snap = await db.collection('event-proposals').doc(id).get();
      const p = snap.data();
      await db.collection('event-proposals').doc(id).delete();

      toast('Proposal rejected', 'ok');
      await audit('Reject Event Proposal', p ? p.title : id);
    } catch (err) {
      toast(err.message, 'err');
    }
    return;
  }
});

/* ── Event Detail Modal (Preview) Logic ── */
async function previewProposal(id) {
  try {
    const snap = await db.collection('event-proposals').doc(id).get();
    if (!snap.exists) return;
    const ev = snap.data();

    const modal = $('eventDetailModal');
    const img = $('dt-img');
    const fallback = $('dt-fallback');

    if (ev.image) {
      img.src = ev.image; img.style.display = 'block'; fallback.style.display = 'none';
    } else {
      img.style.display = 'none'; fallback.style.display = 'block';
      // Find icon based on category
      const cat = (ev.category || 'general').toLowerCase();
      const icons = { hackathon: 'code', workshop: 'chalkboard-teacher', webinar: 'video', competition: 'trophy', seminar: 'microphone-alt' };
      const iconEl = fallback.querySelector('i');
      if (iconEl) iconEl.className = `fas fa - ${icons[cat] || 'calendar-alt'} `;
    }

    $('dt-title').textContent = ev.title || 'Untitled Proposal';
    $('dt-date').textContent = ev.dateText || ev.date || (ev.dateMode === 'month' ? `${MNAMES[ev.evMonth - 1]} ${ev.evYear} ` : ev.customDt || 'TBD');
    $('dt-location').textContent = ev.venue || 'TBD';
    $('dt-partner').textContent = ev.partner || 'The Ascent Circle';
    $('dt-desc').textContent = ev.desc || 'No description provided.';

    const bWrap = $('dt-badges');
    bWrap.innerHTML = `<span class="badge badge-gold" style="background:rgba(245,166,35,0.15); color:var(--gold);">PROPOSAL</span>`;
    if (ev.category) bWrap.innerHTML += `<span class="badge badge-blue" style="margin-left:0.5rem;">${esc(ev.category)}</span>`;

    $('dt-prize-wrap').style.display = ev.prize ? 'flex' : 'none';
    if (ev.prize) $('dt-prize').textContent = ev.prize;

    $('dt-capacity').textContent = 'Previewing Proposal Details';

    modal.classList.add('open');
  } catch (err) {
    toast(err.message, 'err');
  }
}

if ($('closeDetailModal')) $('closeDetailModal').onclick = () => $('eventDetailModal').classList.remove('open');
if ($('eventDetailModal')) $('eventDetailModal').onclick = e => { if (e.target === $('eventDetailModal')) $('eventDetailModal').classList.remove('open'); };

document.addEventListener('DOMContentLoaded', () => {
  // ── Approved Resources Search, Filter & Add Handlers ──
  let approvedSearchTimer;
  if ($('approvedSearch')) $('approvedSearch').addEventListener('input', () => {
    clearTimeout(approvedSearchTimer);
    approvedSearchTimer = setTimeout(renderApprovedResources, 250);
  });
  if ($('approvedFilterYear')) $('approvedFilterYear').addEventListener('change', renderApprovedResources);
  if ($('approvedFilterType')) $('approvedFilterType').addEventListener('change', renderApprovedResources);

  const addResModal = $('addResourceModal');
  if ($('openAddResourceModal') && addResModal) {
    $('openAddResourceModal').onclick = () => addResModal.classList.add('open');
  }
  if ($('closeAddResourceModal') && addResModal) {
    $('closeAddResourceModal').onclick = () => addResModal.classList.remove('open');
  }
  if ($('cancelAddResourceBtn') && addResModal) {
    $('cancelAddResourceBtn').onclick = () => addResModal.classList.remove('open');
  }
  if (addResModal) {
    addResModal.onclick = e => { if (e.target === addResModal) addResModal.classList.remove('open'); };
  }

  if ($('saveNewResourceBtn')) {
    $('saveNewResourceBtn').onclick = async () => {
      const title = ($('newResTitle') || {}).value?.trim();
      const subject = ($('newResSubject') || {}).value?.trim();
      const year = ($('newResYear') || {}).value;
      const type = ($('newResType') || {}).value;
      const link = ($('newResLink') || {}).value?.trim();
      const uploaderName = ($('newResUploader') || {}).value?.trim() || 'Admin';

      if (!title || !subject || !link) {
        toast('Title, Subject, and Link are required', 'err');
        return;
      }

      $('saveNewResourceBtn').disabled = true;
      $('saveNewResourceBtn').innerHTML = '<i class="fas fa-spinner spin"></i> Saving…';

      try {
        await db.collection('resources').add({
          title,
          subject,
          year: parseInt(year) || year,
          type,
          link,
          uploaderName,
          status: 'approved',
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
        toast('New resource added successfully!', 'ok');
        await audit('Add Approved Resource', title);

        // Reset form
        if ($('newResTitle')) $('newResTitle').value = '';
        if ($('newResSubject')) $('newResSubject').value = '';
        if ($('newResLink')) $('newResLink').value = '';
        if ($('newResUploader')) $('newResUploader').value = '';

        if (addResModal) addResModal.classList.remove('open');
      } catch (err) {
        toast('Error: ' + err.message, 'err');
      }
      $('saveNewResourceBtn').disabled = false;
      $('saveNewResourceBtn').innerHTML = '<i class="fas fa-plus"></i> Save Resource';
    };
  }
});
