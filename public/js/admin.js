/* ═══════════════════════════════════════════
       FIREBASE INIT
    ═══════════════════════════════════════════ */
// firebase.initializeApp(...) removed
// const auth and const db removed, defined in js/firebase-config.js
const OWNERS = ["fY8BjXzhc9PEauNmGidzhOO9oGA2", "6z6xAMU032bdNHhiqsavrsB2ByA2"]; // Ascent Circle & Harsh Vats
const isPlatformOwner = () => auth.currentUser && OWNERS.includes(auth.currentUser.uid);
let _role = '', _name = '';

window.revokeAccess = async (uid, name) => {
  if (!isPlatformOwner()) { toast('Permission denied', 'err'); return; }
  if (OWNERS.includes(uid)) { toast('Cannot revoke an Owner', 'err'); return; }
  if (!confirm(`Revoke administrative access for ${name}?`)) return;
  try {
    await db.collection('users').doc(uid).update({ role: 'user', updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
    toast(`Access revoked for ${name}`, 'ok');
    await audit('Revoke Access', `Demoted ${name} (${uid}) to user role`);
  } catch (err) { toast(err.message, 'err'); }
};

window.verifyUserEmail = async (uid, name) => {
  if (_role !== 'admin' && !isPlatformOwner()) { toast('Permission denied', 'err'); return; }
  if (!confirm(`Manually verify email for ${name}?`)) return;
  try {
    await db.collection('users').doc(uid).update({ emailVerified: true, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
    toast(`Email verified for ${name}`, 'ok');
    await audit('Verify Email', `Manually verified email for ${name} (${uid})`);
    
    // Update local state and refresh modal if open
    const u = allUsers.find(x => x.id === uid);
    if (u) {
      u.emailVerified = true;
      // Re-trigger view button to refresh modal content
      const viewBtn = document.querySelector(`.view-user-btn[data-id="${uid}"]`);
      if (viewBtn) viewBtn.click();
    }
  } catch (err) { toast(err.message, 'err'); }
};

/* ═══════════════════════════════════════════
   HELPERS
═══════════════════════════════════════════ */
const $ = id => document.getElementById(id);
function esc(s) { return String(s || '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c])); }
function toast(msg, type = 'info') {
  const t = $('toast'), icons = { ok: 'check-circle', err: 'times-circle', info: 'info-circle' };
  t.querySelector('i').className = `fas fa-${icons[type] || 'info-circle'}`;
  $('toast-text').textContent = msg; t.className = `show ${type}`;
  clearTimeout(t._t); t._t = setTimeout(() => t.className = '', 3800);
}
async function audit(action, details) {
  const u = auth.currentUser; if (!u) return;
  try { await db.collection('auditLogs').add({ userId: u.uid, userName: _name || u.email, userRole: _role, actionType: action, details: details || '', timestamp: firebase.firestore.FieldValue.serverTimestamp() }); } catch (e) { }
}

function customConfirm(msg) {
  return new Promise(resolve => {
    if (confirm(msg)) resolve(true);
    else resolve(false);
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
$('menuToggle').addEventListener('click', () => { sidebar.classList.toggle('open'); sOverlay.classList.toggle('open'); });
sOverlay.addEventListener('click', () => { sidebar.classList.remove('open'); sOverlay.classList.remove('open'); });

/* ═══════════════════════════════════════════
   NAV PANES
═══════════════════════════════════════════ */
const PANE_NAMES = { overview: 'Dashboard', users: 'Users', queries: 'User Queries', qa: 'Q&A Board', forum: 'Forum Moderation', contact: 'Contact Inbox', announcements: 'Announcements', 'resources-pending': 'Pending Resources', 'resources-approved': 'Approved Resources', events: 'Events', walloffame: 'Wall of Fame', faq: 'FAQs', contributions: 'Contributions', projects: 'Projects', audit: 'Audit Log', notifications: 'Send Notification' };
document.querySelectorAll('.nav-item[data-pane]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.pane').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    const p = $('pane-' + btn.dataset.pane); if (p) p.classList.add('active');
    const tt = $('topbarTitle'); if (tt) tt.textContent = PANE_NAMES[btn.dataset.pane] || btn.dataset.pane;

    // Hide event detail modal when switching away from events
    const evDetail = $('eventDetailModal');
    if (evDetail && btn.dataset.pane !== 'events') {
      evDetail.classList.remove('open');
    }

    if (window.innerWidth <= 900) { sidebar.classList.remove('open'); sOverlay.classList.remove('open'); }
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
  const isPhoneAccount = user.email && user.email.endsWith('@phoneuser.ascentcircle');
  if (!isPhoneAccount && !user.emailVerified) { window.location.href = 'verify-email.html'; return; }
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
function loadAll() { loadStats(); loadUsers(); loadQueries(); loadQA(); loadForum(); loadContact(); loadAnnouncements(); loadPendingResources(); loadApprovedResources(); loadEvents(); loadPendingEvents(); loadWof(); loadFaqs(); loadContributions(); loadProjects(); loadAudit(); updateSecurityAlert(); loadAnalytics(); }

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
          y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' } },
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
          y: { beginAtZero: true, grid: { color: 'rgba(255,255,255,0.05)' } },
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
      const uName = (u.name || 'Unknown').replace(/'/g, "\\'");
      html += `<li style="padding:8px 12px; border-bottom:1px solid var(--bg3); display:flex; justify-content:space-between; align-items:center; ${isOwner ? 'background:rgba(var(--blue-rgb),0.1)' : ''}">
            <div>
              <div style="font-weight:600">${esc(u.name || 'Unknown')} ${isOwner ? '<span class="badge badge-blue" style="font-size:0.6rem">Owner</span>' : ''}</div>
              <div style="font-size:0.7rem; color:var(--muted)">${esc(u.email || 'No email')} | Role: ${esc(u.role)}</div>
            </div>
            ${!isOwner ? `<button class="btn btn-danger btn-sm" onclick="window.revokeAccess('${doc.id}', '${uName}')"><i class="fas fa-user-slash"></i></button>` : ''}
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
        html += `<li style="padding:4px 0; border-bottom:1px solid var(--bg2); display:flex; justify-content:space-between;">
              <span>${esc(u.name || 'Anonymous')} (${esc(u.email || 'No Email')})</span>
              <span style="color:var(--muted)">${u.createdAt ? u.createdAt.toDate().toLocaleTimeString() : 'N/A'}</span>
            </li>`;
      });
      if (count > 10) html += `<li style="padding:4px 0; text-align:center; color:var(--muted);">+ ${count - 10} more...</li>`;
      html += `</ul>`;
    } else {
      html += `<div style="color:var(--green); font-size:0.85rem;"><i class="fas fa-check-circle"></i> No new registrations in the last 24h.</div>`;
    }

    el.innerHTML = html;
  } catch (e) { console.error(e); el.innerHTML = `< div style = "color:var(--muted)" > Unable to load security stats.</div > `; }
}

// Explicitly define revokeAccess on window
window.revokeAccess = async (uid, name) => {
  if (!confirm(`CRITICAL: Remove admin / team privileges for ${name} ? `)) return;
  try {
    await db.collection('users').doc(uid).update({ role: 'user' });
    toast(`Privileges revoked for ${name}`, 'ok');
    await updateSecurityAlert();
  } catch (e) {
    console.error(e);
    toast('Error revoking role. Make sure you are an Admin.', 'err');
  }
};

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
function loadUsers() { db.collection('users').onSnapshot(snap => { allUsers = snap.docs.map(d => ({ id: d.id, ...d.data() })); renderUsers(); }); }
function renderUsers() {
  const tbody = $('usersTbody'); if (!tbody) return;
  const q = (($('userSearch') || {}).value || '').toLowerCase(), sort = (($('userSort') || {}).value) || 'name';
  let f = allUsers.filter(u => [u.name, u.email, u.phone, u.course, u.college].some(v => (v || '').toLowerCase().includes(q)));
  f.sort((a, b) => {
    if (sort === 'createdAt') {
      const da = a.createdAt ? a.createdAt.toMillis() : 0;
      const db = b.createdAt ? b.createdAt.toMillis() : 0;
      return db - da; // Newest first
    }
    return (a[sort] || '').toString().localeCompare((b[sort] || '').toString());
  });
  const st = $('userStats'); if (st) st.textContent = `Total:${f.length} | Admin:${f.filter(u => u.role === 'admin').length} | Team:${f.filter(u => u.role === 'team').length} | User:${f.filter(u => u.role === 'user').length} `;
  if (!f.length) { tbody.innerHTML = '<tr class="empty-row"><td colspan="9">No users found</td></tr>'; return; }
  tbody.innerHTML = f.map(u => {
    const joined = u.createdAt ? u.createdAt.toDate().toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '—';
    
    // Provider Icon Logic
    let providerIcon = '<i class="fas fa-envelope" title="Email/Password"></i>';
    if (u.providerId === 'google.com' || (u.email && u.email.includes('gmail.com') && !u.providerId)) {
        providerIcon = '<i class="fab fa-google" style="color:#4285F4" title="Google"></i>';
    } else if (u.phone && u.phone.includes('@phoneuser')) {
        providerIcon = '<i class="fas fa-phone" title="Phone"></i>';
    }

    const verifiedStatus = u.emailVerified ? 
        '<i class="fas fa-check-circle" style="color:var(--green)" title="Verified"></i>' : 
        '<i class="fas fa-times-circle" style="color:var(--red)" title="Unverified"></i>';

    return `<tr>
    <td style="text-align:center;">${providerIcon}</td>
    <td><input class="table-input eu-name" value="${esc(u.name || '')}"></td>
    <td style="font-size:0.75rem; color:var(--muted)">${esc(u.email || '—')} ${verifiedStatus}</td>
    <td style="font-size:0.72rem; color:var(--muted); opacity:0.8;">${joined}</td>
    <td><input class="table-input eu-phone" value="${esc(u.phone || '')}"></td>
    <td><input class="table-input eu-course" value="${esc(u.course || '')}"></td>
    <td><input class="table-input eu-college" value="${esc(u.college || '')}"></td>
    <td><input class="table-input eu-year" value="${esc(u.year || '')}" style="width:50px;"></td>
    <td><select class="table-input eu-role" ${!isPlatformOwner() ? 'disabled title="Only Owners can change roles"' : ''}><option value="user" ${u.role === 'user' ? 'selected' : ''}>User</option><option value="team" ${u.role === 'team' ? 'selected' : ''}>Team</option><option value="admin" ${u.role === 'admin' ? 'selected' : ''}>Admin</option></select></td>
    <td style="white-space:nowrap; display:flex; gap:0.6rem; justify-content:center; align-items:center;">
      <button class="action-btn view view-user-btn" data-uid="${u.id}" title="View Full Profile"><i class="fas fa-eye"></i></button>
      <button class="action-btn save save-user-btn" data-uid="${u.id}" title="Save Changes"><i class="fas fa-save"></i></button>
      ${!OWNERS.includes(u.id) ? `<button class="action-btn delete del-user-btn" data-uid="${u.id}" title="Delete User"><i class="fas fa-trash-alt"></i></button>` : ''}
    </td></tr>`;
  }).join('');
}
const us = $('userSearch'), ust = $('userSort');
if (us) us.addEventListener('input', renderUsers);
if (ust) ust.addEventListener('change', renderUsers);

/* QUERIES */
function loadQueries() {
  db.collection('communityQueries').orderBy('createdAt', 'desc').onSnapshot(snap => {
    const tbody = $('queriesTbody'); if (!tbody) return;
    if (snap.empty) { tbody.innerHTML = '<tr class="empty-row"><td colspan="6">No queries yet.</td></tr>'; return; }
    tbody.innerHTML = snap.docs.map(doc => {
      const q = doc.data(); return `<tr>
      <td>${esc(q.name || '')}</td><td>${esc(q.phone || '')}</td><td>${esc(q.course || '')}</td>
      <td style="max-width:190px;">${esc(q.query || q.question || '')}</td>
      <td><input class="table-input qans" value="${esc(q.answer || '')}" placeholder="Type answer…"></td>
      <td style="white-space:nowrap; display:flex; gap:0.6rem; align-items:center;">
        <button class="action-btn save save-query-btn" data-id="${doc.id}" title="Save Answer"><i class="fas fa-save"></i></button>
        <button class="action-btn view approve-faq-btn" data-id="${doc.id}" title="Approve as FAQ"><i class="fas fa-check"></i> FAQ</button>
        <button class="action-btn delete del-query-btn" data-id="${doc.id}" title="Delete Query"><i class="fas fa-trash"></i></button>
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
      <td style="max-width:190px;">${esc(q.question || '')}</td>
      <td>${esc(q.user || '')}</td>
      <td><span class="badge badge-blue">${q.replyCount || 0}</span></td>
      <td><input class="table-input qaans" value="${esc(q.answer || '')}" placeholder="Admin answer…"></td>
      <td style="white-space:nowrap; display:flex; gap:0.6rem; align-items:center;">
        <button class="action-btn save save-qa-btn" data-id="${doc.id}" title="Save Answer"><i class="fas fa-save"></i></button>
        <button class="action-btn delete del-qa-btn" data-id="${doc.id}" title="Delete Entry"><i class="fas fa-trash"></i></button>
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
        <td style="white-space:nowrap; display:flex; gap:0.6rem; align-items:center;">
          ${p.flagged ? `<button class="action-btn save forum-approve" data-id="${id}" title="Approve Post"><i class="fas fa-check"></i></button>` : `<button class="action-btn view forum-flag" data-id="${id}" title="Flag Post"><i class="fas fa-flag"></i></button>`}
          <button class="action-btn delete forum-del" data-id="${id}" title="Delete Post"><i class="fas fa-trash"></i></button>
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
      <td style="max-width:170px;">${esc((m.message || m.details || '').slice(0, 80))}</td>
      <td><input class="table-input ireply" value="${esc(m.reply || '')}" placeholder="Reply…"></td>
      <td style="white-space:nowrap; display:flex; gap:0.6rem; align-items:center;">
        <button class="action-btn save save-inq-btn" data-id="${doc.id}" title="Save Reply"><i class="fas fa-save"></i></button>
        <button class="action-btn delete del-inq-btn" data-id="${doc.id}" title="Delete Inquiry"><i class="fas fa-trash"></i></button>
      </td></tr>`;
    }).join('');
  });
}
const dai = $('deleteAllInquiries'), dsi = $('deleteSelectedInquiries'), sai = $('selectAllInquiries');
setupBulkDelete('selectAllInquiries', 'contactTbody', 'deleteSelectedInquiries', 'deleteAllInquiries', 'inquiries', 'Clear Contact Inbox');

/* ═══════════════════════════════════════════
   ANNOUNCEMENTS
═══════════════════════════════════════════ */
function loadAnnouncements() {
  db.collection('announcements').orderBy('priority', 'desc').onSnapshot(snap => {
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
      const imgHTML = imgSrc ? `<img class="ann-card-img" src="${esc(imgSrc)}" alt="Banner" onerror="this.outerHTML='<div class=ann-card-img-placeholder><i class=fas fa-bullhorn style=color:rgba(255,255,255,.5)></i></div>'">` : `<div class="ann-card-img-placeholder"><i class="fas fa-bullhorn" style="color:rgba(255,255,255,.5);"></i></div>`;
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
          ${a.btnText ? `<div style="margin-bottom:.6rem;"><a href="${esc(a.btnLink || '#')}" target="_blank" class="btn btn-primary btn-sm">${esc(a.btnText)}</a></div>` : ''}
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
  }, err => { db.collection('announcements').onSnapshot(snap => {/* fallback without orderBy */ }); });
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
      <a href="${esc(r.link || '#')}" target="_blank" class="pending-link">${esc(r.link || '#')}</a>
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

/* APPROVED RESOURCES */
function loadApprovedResources() {
  db.collection('resources').where('status', '==', 'approved').orderBy('createdAt', 'desc').onSnapshot(snap => {
    const tbody = $('approvedTbody'); if (!tbody) return;
    if (snap.empty) { tbody.innerHTML = '<tr class="empty-row"><td colspan="7">No approved resources.</td></tr>'; return; }
    tbody.innerHTML = snap.docs.map(doc => {
      const r = doc.data(); return `<tr>
      <td><input class="table-input ar-title" value="${esc(r.title || '')}"></td>
      <td>${esc(r.subject || '—')}</td>
      <td><span class="badge badge-blue">Y${esc(r.year || '?')}</span></td>
      <td><span class="badge badge-muted">${esc(r.type || '—')}</span></td>
      <td>${esc(r.uploaderName || '—')}</td>
      <td><input class="table-input ar-link" value="${esc(r.link || '')}"></td>
      <td style="white-space:nowrap; display:flex; gap:0.6rem; align-items:center;">
        <button class="action-btn save save-ar-btn" data-id="${doc.id}" title="Save Changes"><i class="fas fa-save"></i></button>
        <button class="action-btn delete del-ar-btn" data-id="${doc.id}" title="Delete Resource"><i class="fas fa-trash"></i></button>
      </td></tr>`;
    }).join('');
  });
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
function evTs(ev) { if (ev.startDate) return new Date(ev.startDate).getTime(); if (ev.dateYear && ev.dateMonth) return new Date(`${ev.dateYear} -${String(ev.dateMonth).padStart(2, '0')}-01`).getTime(); if (ev.dateYear) return new Date(`${ev.dateYear}-01-01`).getTime(); return 0; }
function evEndTs(ev) { if (ev.endDate) return new Date(ev.endDate).getTime(); if (ev.dateYear && ev.dateMonth) return new Date(`${ev.dateYear} -${String(ev.dateMonth).padStart(2, '0')} -28`).getTime(); if (ev.dateYear) return new Date(`${ev.dateYear} -12 - 31`).getTime(); return evTs(ev); }
function deriveStatus(ev) {
  if (ev.statusOverride) return ev.statusOverride;
  const now = Date.now(), end = evEndTs(ev), start = evTs(ev);
  if (end && end + 86400000 < now) return 'completed';
  if (start && start <= now && (!end || end + 86400000 >= now)) return 'live';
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
  const sColor = { upcoming: 'var(--green)', live: 'var(--red)', completed: 'var(--muted)' };
  const sLabel = { upcoming: '● Upcoming', live: '🔴 Live', completed: '✓ Completed' };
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
        <div class="event-admin-title">${esc(ev.title || '—')}</div>
        <div class="event-admin-meta"><span style="color:${sColor[s] || 'var(--muted)'};font-weight:700;">${sLabel[s] || s}</span>${ev.featured ? '<span class="badge badge-gold" style="font-size:.62rem;margin-left:.3rem;">★ Featured</span>' : ''}</div>
        <div class="event-admin-meta"><i class="fas fa-calendar" style="color:var(--blue-light);font-size:.7rem;margin-right:.3rem;"></i>${esc(ev.dateText || ev.startDate || 'No date')}</div>
        ${ev.location ? `<div class="event-admin-meta"><i class="fas fa-map-marker-alt" style="color:var(--blue-light);font-size:.7rem;margin-right:.3rem;"></i>${esc(ev.location)}</div>` : ''}
        ${ev.partner ? `<div class="event-admin-meta"><i class="fas fa-handshake" style="color:var(--blue-light);font-size:.7rem;margin-right:.3rem;"></i>${esc(ev.partner)}</div>` : ''}
        ${ev.prize ? `<div class="event-admin-meta"><i class="fas fa-trophy" style="color:var(--gold);font-size:.7rem;margin-right:.3rem;"></i>${esc(ev.prize)}</div>` : ''}
        ${tags ? `<div style="margin-top:.45rem;">${tags}</div>` : ''}
        <div class="event-admin-meta" style="margin-top:.4rem;font-size:.68rem;opacity:.6;">ID: ${esc(ev.id)}</div>
      </div>
      <div class="event-admin-actions" style="padding: 1rem; border-top: 1px solid rgba(255,255,255,0.05); display: flex; gap: 0.6rem; justify-content: flex-end;">
        <button class="action-btn view edit-event-btn" data-id="${ev.id}" title="Edit Event"><i class="fas fa-edit"></i></button>
        <button class="action-btn delete del-event-btn" data-id="${ev.id}" title="Delete Event"><i class="fas fa-trash"></i></button>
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
  const statusOverride = ($('evStatusOverride') || {}).value || null;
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
    statusOverride, imgPathRef, imageUrl,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  };
  const docId = ($('eventDocId') || {}).value;
  $('saveEventBtn').disabled = true; $('saveEventBtn').innerHTML = '<i class="fas fa-spinner spin"></i> Saving…';
  try {
    if (docId) {
      await db.collection('events').doc(docId).update(data);
      toast('Event updated!', 'ok');
      await audit('Update Event', title);
    } else {
      data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      const ref = await db.collection('events').add(data);
      toast(`Event added! Doc ID: ${ref.id} `, 'ok');
      await audit('Add Event', title);
    }
    $('eventModal').classList.remove('open');
  } catch (e) { toast('Error: ' + e.message, 'err'); }
  $('saveEventBtn').disabled = false; $('saveEventBtn').innerHTML = '<i class="fas fa-save"></i> Save Event';
});

/* ═══════════════════════════════════════════
   WALL OF FAME
═══════════════════════════════════════════ */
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
    <td>${esc(d.cgpa || d.prize || '—')}</td>
    <td>${esc(d.course || d.organisation || d.org || '—')}</td>
    <td style="white-space:nowrap; display:flex; gap:0.6rem; align-items:center;">
      <button class="action-btn view edit-wof-btn" data-id="${d.id}" title="Edit Entry"><i class="fas fa-edit"></i></button>
      <button class="action-btn delete del-wof-btn" data-id="${d.id}" title="Delete Entry"><i class="fas fa-trash"></i></button>
    </td></tr>`).join('');
}
$('openWofModal').addEventListener('click', () => {
  ['wofDocId', 'wofName', 'wofCgpa', 'wofCourse', 'wofDesc', 'wofPhoto', 'wofYear'].forEach(id => { const el = $(id); if (el) el.value = ''; });
  $('wofModalTitle').innerHTML = '<i class="fas fa-trophy" style="margin-right:.5rem;opacity:.8;"></i> Add Wall of Fame Entry';
  $('wofCategory').value = 'academic'; $('wofModal').classList.add('open');
});
['closeWofModal', 'closeWofModal2'].forEach(id => { const el = $(id); if (el) el.addEventListener('click', () => $('wofModal').classList.remove('open')); });
$('wofModal').addEventListener('click', e => { if (e.target === $('wofModal')) $('wofModal').classList.remove('open'); });
$('saveWofBtn').addEventListener('click', async () => {
  const name = ($('wofName') || {}).value?.trim();
  if (!name) { toast('Name/Title required', 'err'); return; }
  const cgpa = ($('wofCgpa') || {}).value?.trim();
  const data = {
    name, category: ($('wofCategory') || {}).value || 'academic', cgpa: cgpa || null, prize: cgpa || null,
    course: ($('wofCourse') || {}).value?.trim() || null, organisation: ($('wofCourse') || {}).value?.trim() || null,
    description: ($('wofDesc') || {}).value?.trim() || null, quote: ($('wofDesc') || {}).value?.trim() || null,
    photo: ($('wofPhoto') || {}).value?.trim() || null, year: ($('wofYear') || {}).value?.trim() || null,
    updatedAt: firebase.firestore.FieldValue.serverTimestamp()
  };
  const docId = ($('wofDocId') || {}).value;
  try {
    if (docId) { await db.collection('walloffame').doc(docId).update(data); toast('Entry updated', 'ok'); }
    else { data.createdAt = firebase.firestore.FieldValue.serverTimestamp(); await db.collection('walloffame').add(data); toast('Entry added', 'ok'); await audit('Add WoF', name); }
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
      <td><button class="action-btn delete del-faq-btn" data-id="${doc.id}" title="Delete FAQ"><i class="fas fa-trash"></i></button></td>
    </tr>`;
    }).join('');
  });
}
const aff = $('addFaqForm');
if (aff) aff.addEventListener('submit', async e => {
  e.preventDefault();
  const q = ($('faqQuestion') || {}).value?.trim(), a = ($('faqAnswer') || {}).value?.trim();
  if (!q || !a) { toast('Fill both fields', 'err'); return; }
  try { await db.collection('faqs').add({ question: q, answer: a, askedBy: _name, createdAt: firebase.firestore.FieldValue.serverTimestamp() }); e.target.reset(); toast('FAQ added', 'ok'); await audit('Add FAQ', q); } catch (err) { toast(err.message, 'err'); }
});

/* CONTRIBUTIONS */
function loadContributions() {
  db.collection('contributions').orderBy('createdAt', 'desc').onSnapshot(snap => {
    const tbody = $('contributionsTbody'); if (!tbody) return;
    if (snap.empty) { tbody.innerHTML = '<tr class="empty-row"><td colspan="5">No contributions.</td></tr>'; return; }
    tbody.innerHTML = snap.docs.map(doc => {
      const c = doc.data(); return `<tr>
      <td>${esc(c.title || 'N/A')}</td><td>${esc(c.details || 'N/A')}</td><td>${esc(c.name || 'N/A')}</td>
      <td>${c.fileURL ? `<a href="${esc(c.fileURL)}" target="_blank" style="color:var(--blue);">View</a>` : 'No file'}</td>
      <td style="white-space:nowrap; display:flex; gap:0.6rem; align-items:center;">
        <button class="action-btn save approve-contrib-btn" data-id="${doc.id}" title="Approve Contribution"><i class="fas fa-check"></i></button>
        <button class="action-btn delete del-contrib-btn" data-id="${doc.id}" title="Delete Contribution"><i class="fas fa-trash"></i></button>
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
      <td style="max-width:170px;">${esc((p.description || '').slice(0, 80))}</td>
      <td>${esc(p.ownerName || '')}</td>
      <td>${(p.requiredSkills || []).map(s => `<span class="badge badge-blue">${esc(s)}</span>`).join(' ')}</td>
      <td><button class="action-btn delete del-proj-btn" data-id="${doc.id}" title="Delete Project"><i class="fas fa-trash"></i></button></td>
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
    const data = { name: row.querySelector('.eu-name').value, phone: row.querySelector('.eu-phone').value, course: row.querySelector('.eu-course').value, college: row.querySelector('.eu-college').value, year: row.querySelector('.eu-year').value, role: row.querySelector('.eu-role').value };
    try { await db.collection('users').doc(id).update(data); toast('User saved', 'ok'); await audit('Update User', `${data.name}→${data.role} `); } catch (err) { toast(err.message, 'err'); } return;
  }
  if (btn.classList.contains('del-user-btn')) {
    if (!isPlatformOwner()) { toast('Only the Owner can delete users', 'err'); return; }
    if (OWNERS.includes(id)) { toast('Cannot delete primary admin', 'err'); return; }
    if (!confirm('Delete this user?')) return;
    try { await db.collection('users').doc(id).delete(); toast('Deleted', 'ok'); await audit('Delete User', id); } catch (err) { toast(err.message, 'err'); } return;
  }
  if (btn.classList.contains('view-user-btn')) {
    const u = allUsers.find(x => x.id === id); if (!u) return;
    // User Profile Details - Refined
    const b = $('userDetailsBody'); if (!b) return;
    const isAdminView = _role === 'admin' || isPlatformOwner();
    const joined = u.createdAt ? u.createdAt.toDate().toLocaleString() : '—';
    const updated = u.updatedAt ? u.updatedAt.toDate().toLocaleString() : '—';
    const lastLogin = u.lastLogin ? u.lastLogin.toDate().toLocaleString() : '—';
    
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
      const pId = u.providerId || (u.email && u.email.includes('gmail.com') ? 'google.com' : 'password');
      const pLabel = pId === 'google.com' ? 'Google Account' : (pId === 'phone' ? 'Phone Number' : 'Email/Password');
      
      detailHTML += `
        <div><strong>Email Verified:</strong><br>${u.emailVerified ? '<span style="color:var(--green); font-weight:700;">Yes</span>' : '<span style="color:var(--red); font-weight:700;">No</span>'}</div>
        <div><strong>Auth Provider:</strong><br>${pLabel}</div>
        <div><strong>Activity Count:</strong><br>${u.activityCount || 0} logins</div>
      `;
    }

    b.innerHTML = `
          <div style="display:flex; gap:1.5rem; margin-bottom:1.5rem; align-items:center;">
            <img src="${u.avatarURL || u.photoURL || 'assets/images/ascentcirclelogo.png'}" style="width:80px; height:80px; border-radius:50%; object-fit:cover; border:2px solid var(--gold);">
            <div>
              <h3 style="margin:0; font-size:1.2rem;">${esc(u.name || 'No Name')}</h3>
              <p style="margin:4px 0; color:var(--muted); font-size:0.85rem;">UID: ${u.id}</p>
              <div style="display:flex; gap:0.5rem; align-items:center;">
                <span class="badge ${u.role === 'admin' ? 'badge-danger' : u.role === 'team' ? 'badge-warning' : 'badge-primary'}">${u.role}</span>
                ${isAdminView && !u.emailVerified ? `<button class="action-btn save" style="padding: 2px 8px; height: 22px; font-size: 0.65rem;" onclick="verifyUserEmail('${u.id}', '${esc(u.name)}')"><i class="fas fa-check-circle"></i> Verify Email</button>` : ''}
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
    $('userDetailsModal').classList.add('open');
    return;
  }
  // ── Queries ──
  if (btn.classList.contains('save-query-btn')) { const ans = row.querySelector('.qans').value.trim(); try { await db.collection('communityQueries').doc(id).update({ answer: ans }); toast('Answer saved', 'ok'); } catch (err) { toast(err.message, 'err'); } return; }
  if (btn.classList.contains('approve-faq-btn')) {
    const qDoc = await db.collection('communityQueries').doc(id).get(); const q = qDoc.data();
    const ans = q.answer || row.querySelector('.qans').value.trim();
    if (!ans) { toast('Add an answer first', 'err'); return; }
    await db.collection('communityQueries').doc(id).update({ answer: ans });
    await db.collection('faqs').add({ question: q.query || q.question || '', answer: ans, askedBy: q.name || 'User', createdAt: firebase.firestore.FieldValue.serverTimestamp() });
    toast('Approved as FAQ', 'ok'); await audit('Approve as FAQ', q.query || q.question || ''); return;
  }
  if (btn.classList.contains('del-query-btn')) { if (!await customConfirm('Delete?')) return; await db.collection('communityQueries').doc(id).delete(); toast('Deleted', 'ok'); return; }
  // ── Q&A ──
  if (btn.classList.contains('save-qa-btn')) { const ans = row.querySelector('.qaans').value.trim(); try { await db.collection('qna').doc(id).update({ answer: ans }); toast('Saved', 'ok'); } catch (err) { toast(err.message, 'err'); } return; }
  if (btn.classList.contains('del-qa-btn')) { if (!await customConfirm('Delete?')) return; const replies = await db.collection('qna').doc(id).collection('replies').get(); const b = db.batch(); replies.forEach(d => b.delete(d.ref)); b.delete(db.collection('qna').doc(id)); await b.commit(); toast('Deleted', 'ok'); return; }
  // ── Forum ──
  if (btn.classList.contains('forum-approve')) { await db.collection('posts').doc(id).update({ flagged: false, moderationStatus: 'approved_manually' }); toast('Approved', 'ok'); return; }
  if (btn.classList.contains('forum-flag')) { await db.collection('posts').doc(id).update({ flagged: true, moderationStatus: 'flagged_manually' }); toast('Flagged', 'ok'); return; }
  if (btn.classList.contains('forum-del')) { if (!await customConfirm('Delete post?')) return; const ref = db.collection('posts').doc(id); const rs = await ref.collection('replies').get(); const b = db.batch(); rs.forEach(d => b.delete(d.ref)); b.delete(ref); await b.commit(); toast('Deleted', 'ok'); return; }
  // ── Contact ──
  if (btn.classList.contains('save-inq-btn')) { const reply = row.querySelector('.ireply').value.trim(); await db.collection('inquiries').doc(id).update({ reply }); toast('Reply saved', 'ok'); return; }
  if (btn.classList.contains('del-inq-btn')) {
    if (!isPlatformOwner()) { toast('Only the Owner can delete inquiries', 'err'); return; }
    if (!await customConfirm('Delete inquiry?')) return;
    await db.collection('inquiries').doc(id).delete(); toast('Deleted', 'ok'); return;
  }
  // ── Announcements ──
  if (btn.classList.contains('toggle-ann-btn')) { const isActive = btn.dataset.active === 'true'; await db.collection('announcements').doc(id).update({ active: !isActive }); toast(isActive ? 'Deactivated' : 'Activated', 'ok'); return; }
  if (btn.classList.contains('del-ann-btn')) { if (!await customConfirm('Delete announcement?')) return; await db.collection('announcements').doc(id).delete(); toast('Deleted', 'ok'); return; }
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
    if (!confirm('Publish this scheduled post now?')) return;
    const snap = await db.collection('scheduledPosts').doc(id).get(); const s = snap.data();
    try {
      await db.collection('announcements').add({ title: s.title, message: s.message, type: s.type || 'info', audience: s.audience || 'all', btnText: s.btnText || null, btnLink: s.btnLink || null, active: true, pinned: false, readCount: 0, priority: 0, color: '', imageUrl: null, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
      await db.collection('scheduledPosts').doc(id).update({ published: true });
      toast('Published!', 'ok');
    } catch (e) { toast(e.message, 'err'); } return;
  }
  if (btn.classList.contains('del-sch-btn')) { if (!await customConfirm('Delete scheduled post?')) return; await db.collection('scheduledPosts').doc(id).delete(); toast('Deleted', 'ok'); return; }
  // ── Pending Resources ──
  if (btn.classList.contains('approve-res-btn')) { if (!await customConfirm('Approve resource?')) return; btn.disabled = true; btn.textContent = '…'; try { await db.collection('resources').doc(id).update({ status: 'approved' }); toast('Approved', 'ok'); await audit('Approve Resource', id); } catch (err) { toast(err.message, 'err'); btn.disabled = false; } return; }
  if (btn.classList.contains('reject-res-btn')) { if (!await customConfirm('Reject resource?')) return; try { await db.collection('resources').doc(id).update({ status: 'rejected' }); toast('Rejected', 'ok'); await audit('Reject Resource', id); } catch (err) { toast(err.message, 'err'); } return; }
  // ── Approved Resources ──
  if (btn.classList.contains('save-ar-btn')) { const title = row.querySelector('.ar-title').value.trim(), link = row.querySelector('.ar-link').value.trim(); await db.collection('resources').doc(id).update({ title, link }); toast('Updated', 'ok'); return; }
  if (btn.classList.contains('del-ar-btn')) { if (!await customConfirm('Permanently delete?')) return; await db.collection('resources').doc(id).delete(); toast('Deleted', 'ok'); await audit('Delete Resource', id); return; }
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
  if (btn.classList.contains('del-event-btn')) { if (!await customConfirm('Delete event?')) return; await db.collection('events').doc(id).delete(); toast('Event deleted', 'ok'); await audit('Delete Event', id); return; }
  // ── Wall of Fame ──
  if (btn.classList.contains('edit-wof-btn')) {
    const doc = (window._wofDocs || []).find(d => d.id === id); if (!doc) return;
    if ($('wofDocId')) $('wofDocId').value = id; if ($('wofModalTitle')) $('wofModalTitle').innerHTML = '<i class="fas fa-trophy" style="margin-right:.5rem;opacity:.8;"></i> Edit Entry';
    if ($('wofCategory')) $('wofCategory').value = doc.category || 'academic'; if ($('wofName')) $('wofName').value = doc.name || '';
    if ($('wofCgpa')) $('wofCgpa').value = doc.cgpa || doc.prize || ''; if ($('wofCourse')) $('wofCourse').value = doc.course || doc.organisation || '';
    if ($('wofDesc')) $('wofDesc').value = doc.description || doc.quote || ''; if ($('wofPhoto')) $('wofPhoto').value = doc.photo || '';
    if ($('wofYear')) $('wofYear').value = doc.year || ''; $('wofModal').classList.add('open'); return;
  }
  if (btn.classList.contains('del-wof-btn')) { if (!await customConfirm('Delete entry?')) return; await db.collection('walloffame').doc(id).delete(); toast('Deleted', 'ok'); return; }
  // ── Contributions ──
  if (btn.classList.contains('approve-contrib-btn')) { const snap = await db.collection('contributions').doc(id).get(); const c = snap.data(); await db.collection('resources').add({ title: c.title || 'Contribution', link: c.fileURL || '#', type: 'Contribution', uploaderName: c.name || 'N/A', status: 'approved', createdAt: firebase.firestore.FieldValue.serverTimestamp() }); await db.collection('contributions').doc(id).delete(); toast('Approved', 'ok'); return; }
  if (btn.classList.contains('del-contrib-btn')) { if (!await customConfirm('Reject?')) return; await db.collection('contributions').doc(id).delete(); toast('Rejected', 'ok'); return; }
  // ── Projects ──
  if (btn.classList.contains('del-proj-btn')) { if (!await customConfirm('Delete project?')) return; const ref = db.collection('projects').doc(id); const apps = await ref.collection('applications').get(); const b = db.batch(); apps.forEach(d => b.delete(d.ref)); b.delete(ref); await b.commit(); toast('Deleted', 'ok'); return; }
  // ── Audit ──
  if (btn.classList.contains('del-audit-btn')) {
    if (!isPlatformOwner()) { toast('Only the Owner can delete logs', 'err'); return; }
    if (!await customConfirm('Delete this log entry?')) return;
    await db.collection('auditLogs').doc(id).delete(); toast('Log deleted', 'ok'); return;
  }
  // ── FAQ ──
  if (btn.classList.contains('del-faq-btn')) { if (!await customConfirm('Delete FAQ?')) return; await db.collection('faqs').doc(id).delete(); toast('Deleted', 'ok'); return; }
  // ── Event Proposals ──
  if (btn.classList.contains('approve-ev-proposal-btn')) {
    if (!await customConfirm('Approve and publish this event?')) return;
    try {
      const snap = await db.collection('event-proposals').doc(id).get();
      if (!snap.exists) throw new Error('Proposal not found');
      const p = snap.data();

      // Build live event data
      const eventData = {
        title: p.title,
        category: p.category || 'General',
        dateText: p.dateText || (p.dateMode === 'exact' ? new Date(p.date).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' }) : (p.dateMode === 'month' ? `${MNAMES[p.evMonth - 1]} ${p.evYear} ` : p.customDt || 'TBD')),
        startDate: p.date || null,
        endDate: p.date || null,
        dateMode: p.dateMode || 'exact',
        dateMonth: p.evMonth ? parseInt(p.evMonth) : null,
        dateYear: p.evYear ? parseInt(p.evYear) : null,
        location: p.venue || '',
        description: p.desc || '',
        partner: p.partner || '',
        registrationLink: p.regLink || '',
        prize: p.prize || '',
        maxParticipants: p.maxPart || '',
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

      // Notify proposer
      if (p.proposedById) {
        await db.collection('notifications').add({
          to: p.proposedById,
          message: `Your event proposal "${p.title}" has been approved!`,
          timestamp: firebase.firestore.FieldValue.serverTimestamp()
        });
      }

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

      if (p && p.proposedById) {
        await db.collection('notifications').add({
          to: p.proposedById,
          message: `Your event proposal "${p.title}" was not approved at this time.`,
          timestamp: firebase.firestore.FieldValue.serverTimestamp()
        });
      }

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

// ── Mobile Sidebar Logic ──
document.addEventListener('DOMContentLoaded', () => {
  const menuToggle = $('menuToggle');
  const sidebar = $('sidebar');
  const overlay = $('sidebarOverlay');
  
  if (menuToggle && sidebar && overlay) {
    menuToggle.onclick = () => {
      sidebar.classList.add('open');
      overlay.classList.add('open');
    };
    
    overlay.onclick = () => {
      sidebar.classList.remove('open');
      overlay.classList.remove('open');
    };
    
    // Auto-close on nav item click (mobile)
    sidebar.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        if (window.innerWidth <= 900) {
          sidebar.classList.remove('open');
          overlay.classList.remove('open');
        }
      });
    });
  }
});
