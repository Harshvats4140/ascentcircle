/* ═════════════════════════════════════════
   FIREBASE
═════════════════════════════════════════ */
// firebase.initializeApp(...) removed
// const auth = firebase.auth();
// const db = firebase.firestore();

/* ═════════════════════════════════════════
   LOADER & THEME
═════════════════════════════════════════ */
function hideLoader() {
  const loader = document.getElementById('page-loader');
  if (loader) {
    setTimeout(() => loader.classList.add('hide'), 900);
  }
  document.body.classList.add('loaded');
}
if (document.readyState === 'complete') {
  hideLoader();
} else {
  window.addEventListener('load', hideLoader);
}

const htmlEl = document.documentElement;
const themeToggle = document.getElementById('themeToggle');
const themeIcon = document.getElementById('themeIcon');
function applyTheme(t) {
  htmlEl.setAttribute('data-theme', t);
  localStorage.setItem('ac-theme', t);
  themeIcon.className = t === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}
applyTheme(localStorage.getItem('ac-theme') || 'light');
themeToggle.addEventListener('click', () => applyTheme(htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'));

/* ═════════════════════════════════════════
   SIDEBAR
═════════════════════════════════════════ */
const sidebar = document.getElementById('sidebar');
const overlay = document.getElementById('sidebar-overlay');
document.getElementById('sidebarToggle').addEventListener('click', () => {
  const isOpen = sidebar.classList.toggle('open');
  overlay.style.display = isOpen ? 'block' : 'none';
});
function closeSidebar() {
  sidebar.classList.remove('open');
  overlay.style.display = 'none';
}

/* ═════════════════════════════════════════
   TAB SWITCHING
═════════════════════════════════════════ */
const tabTitles = { overview: 'Overview', queries: 'Community Queries', forum: 'Forum Posts', inquiries: 'Contact Inquiries', qaboard: 'Q&A Board', audit: 'Audit Log', 'propose-event': 'Propose Event', 'propose-wof': 'Nominate Wall of Fame', 'team-gallery': 'Manage Team Gallery' };
const loaded = {};

function switchTab(name) {
  document.querySelectorAll('.tab-view').forEach(v => v.classList.remove('active'));
  document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
  document.getElementById('tab-' + name).classList.add('active');
  document.querySelectorAll(`[data-tab="${name}"]`).forEach(b => b.classList.add('active'));
  document.getElementById('topbarTitle').textContent = tabTitles[name] || name;
  closeSidebar();
  if (!loaded[name]) { loadTab(name); loaded[name] = true; }
}

function loadTab(name) {
  if (name === 'queries') loadQueries();
  if (name === 'forum') loadForum();
  if (name === 'inquiries') loadInquiries();
  if (name === 'qaboard') loadQABoard();
  if (name === 'audit') loadAuditFull();
  if (name === 'team-gallery') loadTeamGallery();
}

const TEAM_GALLERY_DOC = 'main';
function teamGalleryPhotos(value) { return [...new Set(String(value || '').split(/[\n,]/).map(item => item.trim()).filter(Boolean))]; }
function renderTeamGalleryAdmin(photos) {
  const preview = document.getElementById('teamGalleryPreview');
  if (preview) preview.innerHTML = photos.map(photo => `<img src="${photo}" alt="Team gallery preview" loading="lazy" decoding="async" onerror="this.remove()">`).join('');
}
async function loadTeamGallery() {
  const input = document.getElementById('teamGalleryPhotos');
  if (!input || input.dataset.loaded) return;
  input.dataset.loaded = 'true';
  try {
    const snap = await db.collection('teamGallery').doc(TEAM_GALLERY_DOC).get();
    const photos = snap.exists ? (snap.data().photos || []) : [];
    input.value = photos.join('\n');
    renderTeamGalleryAdmin(photos);
  } catch (error) { showToast(error.message || 'Unable to load team gallery', 'error'); }
}
document.getElementById('teamGalleryPhotos')?.addEventListener('input', event => renderTeamGalleryAdmin(teamGalleryPhotos(event.target.value)));
document.getElementById('saveTeamGallery')?.addEventListener('click', async () => {
  const photos = teamGalleryPhotos(document.getElementById('teamGalleryPhotos').value);
  const status = document.getElementById('teamGalleryStatus');
  try {
    await db.collection('teamGallery').doc(TEAM_GALLERY_DOC).set({ photos, updatedAt: firebase.firestore.FieldValue.serverTimestamp() });
    status.textContent = `${photos.length} team photo${photos.length === 1 ? '' : 's'} saved.`;
    status.style.display = 'block'; status.style.background = 'rgba(22,169,107,.15)'; status.style.color = '#16a96b';
    showToast('Team gallery saved', 'success');
  } catch (error) { status.textContent = error.message; status.style.display = 'block'; status.style.color = 'var(--red)'; }
});
document.getElementById('openTeamGalleryLibrary')?.addEventListener('click', async () => {
  const library = document.getElementById('teamGalleryLibrary');
  library.hidden = false;
  const response = await fetch(`media-library.json?v=${Date.now()}`);
  const { images: staticImages } = await response.json();
  let images = staticImages || [];
  if (typeof supabaseClient !== 'undefined' && supabaseClient) {
    const { data } = await supabaseClient.storage.from('media-library').list('admin-uploads', { limit: 1000, sortBy: { column: 'name', order: 'asc' } });
    const uploaded = (data || []).filter(file => file.name).map(file => supabaseClient.storage.from('media-library').getPublicUrl(`admin-uploads/${file.name}`).data.publicUrl);
    images = [...new Set([...images, ...uploaded])];
  }
  const input = document.getElementById('teamGalleryPhotos');
  const selected = new Set(teamGalleryPhotos(input.value));
  library.innerHTML = `<div class="photo-library-upload"><input type="file" id="teamGalleryUpload" accept="image/*" multiple><button type="button" class="btn btn-primary btn-sm" id="uploadTeamGalleryPhotos"><i class="fas fa-upload"></i> Upload photos</button><span id="teamGalleryUploadStatus"></span></div><div class="photo-library-grid">${images.map(image => `<button type="button" class="photo-library-option${selected.has(image) ? ' selected' : ''}" data-photo="${image}"><img src="${image}" alt="" loading="lazy" decoding="async"><span><i class="fas fa-check"></i></span>${image.includes('/storage/v1/object/public/media-library/admin-uploads/') ? '<span class="photo-library-delete" title="Delete uploaded photo"><i class="fas fa-trash"></i></span>' : ''}</button>`).join('')}</div>`;
  document.getElementById('uploadTeamGalleryPhotos').addEventListener('click', async () => {
    const files = [...document.getElementById('teamGalleryUpload').files]; const status = document.getElementById('teamGalleryUploadStatus');
    if (!files.length) { status.textContent = 'Choose images first.'; return; }
    const button = document.getElementById('uploadTeamGalleryPhotos'); button.disabled = true; status.textContent = 'Uploading…';
    try {
      const uploaded = [];
      for (const file of files) {
        if (!file.type.startsWith('image/') || file.size > 10 * 1024 * 1024) continue;
        const safeName = file.name.toLowerCase().replace(/[^a-z0-9._-]+/g, '-'); const path = `admin-uploads/${Date.now()}-${Math.random().toString(36).slice(2, 8)}-${safeName}`;
        const { error } = await supabaseClient.storage.from('media-library').upload(path, file, { cacheControl: '3600', upsert: false, contentType: file.type });
        if (!error) uploaded.push(supabaseClient.storage.from('media-library').getPublicUrl(path).data.publicUrl);
      }
      input.value = [...new Set([...teamGalleryPhotos(input.value), ...uploaded])].join('\n'); renderTeamGalleryAdmin(teamGalleryPhotos(input.value)); status.textContent = `${uploaded.length} photo(s) uploaded.`; await document.getElementById('openTeamGalleryLibrary').click();
    } catch (error) { status.textContent = error.message; }
    button.disabled = false;
  });
  library.querySelectorAll('.photo-library-option').forEach(button => button.addEventListener('click', () => {
    const photos = new Set(teamGalleryPhotos(input.value));
    if (photos.has(button.dataset.photo)) { photos.delete(button.dataset.photo); button.classList.remove('selected'); } else { photos.add(button.dataset.photo); button.classList.add('selected'); }
    input.value = [...photos].join('\n');
    renderTeamGalleryAdmin([...photos]);
  }));
  library.querySelectorAll('.photo-library-delete').forEach(button => button.addEventListener('click', async event => {
    event.stopPropagation();
    const option = button.closest('.photo-library-option');
    if (!option || !window.confirm('Delete this uploaded photo from the media library?')) return;
    const marker = '/storage/v1/object/public/media-library/';
    const path = decodeURIComponent(option.dataset.photo.substring(option.dataset.photo.indexOf(marker) + marker.length));
    const { error } = await supabaseClient.storage.from('media-library').remove([path]);
    if (error) { document.getElementById('teamGalleryUploadStatus').textContent = error.message; return; }
    await document.getElementById('openTeamGalleryLibrary').click();
  }));
});

/* ═════════════════════════════════════════
   TOAST
═════════════════════════════════════════ */
function showToast(msg, type = 'info') {
  const t = document.getElementById('toast');
  const i = document.getElementById('toast-icon');
  const m = document.getElementById('toast-msg');
  t.className = `show ${type}`;
  i.className = type === 'success' ? 'fas fa-check-circle' : type === 'error' ? 'fas fa-exclamation-circle' : 'fas fa-info-circle';
  m.textContent = msg;
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove('show'), 4000);
}

/* ═════════════════════════════════════════
   CONFIRM MODAL
═════════════════════════════════════════ */
function confirmModal(title, body, confirmLabel = 'Confirm', btnClass = 'btn-delete') {
  return new Promise(resolve => {
    document.getElementById('modalTitle').textContent = title;
    document.getElementById('modalBody').textContent = body;
    const btn = document.getElementById('modalConfirmBtn');
    btn.className = `btn ${btnClass}`;
    btn.textContent = confirmLabel;
    document.getElementById('confirmModal').classList.add('show');
    const close = val => {
      document.getElementById('confirmModal').classList.remove('show');
      btn.onclick = null;
      resolve(val);
    };
    btn.onclick = () => close(true);
    document.getElementById('confirmModal').querySelector('.modal-close').onclick = () => close(false);
  });
}
function closeConfirmModal() { document.getElementById('confirmModal').classList.remove('show'); }
document.getElementById('confirmModal').addEventListener('click', e => { if (e.target === document.getElementById('confirmModal')) closeConfirmModal(); });

/* ═════════════════════════════════════════
   HELPERS
═════════════════════════════════════════ */
function esc(s) { return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); }
function initials(n) { return (n || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase(); }
function fmtDate(ts) {
  if (!ts) return '—';
  try {
    const d = ts.toDate ? ts.toDate() : new Date(ts);
    if (isNaN(d.getTime())) return '—';
    return d.toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  } catch (e) {
    return '—';
  }
}
async function logActivity(uid, action, details) {
  try {
    const u = await db.collection('users').doc(uid).get();
    const uname = u.exists ? (u.data().name || 'Unknown') : 'Unknown';
    await db.collection('auditLogs').add({
      userId: uid, userName: uname, actionType: action, details,
      timestamp: firebase.firestore.FieldValue.serverTimestamp()
    });
  } catch (e) { }
}

/* ═════════════════════════════════════════
   AUTH
═════════════════════════════════════════ */
let currentUser = null;
auth.onAuthStateChanged(async user => {
  if (!user) { window.location.href = 'login.html'; return; }
  if (!user.emailVerified) { auth.signOut().then(() => window.location.href = 'login.html'); return; }
  
  // 🛡️ Force token refresh to ensure Firestore rules see the latest claims (like emailVerified)
  try { await user.getIdToken(true); } catch (e) { console.error("Token refresh failed:", e); }
  try {
    const uDoc = await db.collection('users').doc(user.uid).get();
    if (!uDoc.exists) { window.location.href = 'complete-profile.html'; return; }
    const d = uDoc.data();
    if (!d.name || !d.phone || !d.year || !d.gender || !d.course || !d.college) { window.location.href = 'complete-profile.html'; return; }
  } catch (e) { }
  currentUser = user;
  try {
    const doc = await db.collection('users').doc(user.uid).get();
    if (!doc.exists) throw new Error('Profile not found');
    const data = doc.data();
    const role = (data.role || '').toLowerCase();
    if (role !== 'team' && role !== 'admin') throw new Error('Access denied');

    // Set sidebar user info
    document.getElementById('sidebarName').textContent = data.name || user.email;
    document.getElementById('sidebarRole').textContent = role;
    document.getElementById('sidebarAvatar').textContent = initials(data.name || user.email);

    if (role === 'admin') {
      document.getElementById('admin-link').style.display = 'flex';
      document.getElementById('adminSection').style.display = 'block';
      const adminOpts = document.getElementById('admin-event-options');
      if (adminOpts) adminOpts.style.display = 'flex';
    }

    // Load overview
    loadOverview();
    loaded['overview'] = true;
    showToast('Dashboard loaded', 'success');
  } catch (e) {
    showToast(e.message, 'error');
    setTimeout(() => window.location.href = 'index.html', 2000);
  }
});

document.getElementById('logout-btn')?.addEventListener('click', () => auth.signOut().then(() => window.location.href = 'login.html'));

/* ═════════════════════════════════════════
   OVERVIEW
═════════════════════════════════════════ */
async function loadOverview() {
  // Stats
  try {
    const [qSnap, pSnap, iSnap] = await Promise.all([
      db.collection('communityQueries').get(),
      db.collection('posts').get(),
      db.collection('inquiries').get()
    ]);
    const answered = qSnap.docs.filter(d => d.data().answer).length;
    document.getElementById('stat-queries').textContent = qSnap.size;
    document.getElementById('stat-answered').textContent = answered;
    document.getElementById('stat-posts').textContent = pSnap.size;
    document.getElementById('stat-inquiries').textContent = iSnap.size;

    // Badges
    const unanswered = qSnap.size - answered;
    const newInq = iSnap.docs.filter(d => d.data().status === 'new').length;
    if (unanswered > 0) { document.getElementById('badge-queries').style.display = 'inline'; document.getElementById('badge-queries').textContent = unanswered; }
    if (newInq > 0) { document.getElementById('badge-inquiries').style.display = 'inline'; document.getElementById('badge-inquiries').textContent = newInq; }
  } catch (e) { }

  // Pending queries
  try {
    const snap = await db.collection('communityQueries').orderBy('createdAt', 'desc').limit(20).get();
    const pending = snap.docs.filter(d => !d.data().answer).slice(0, 5);
    const el = document.getElementById('pending-queries-list');
    if (!pending.length) { el.innerHTML = `<div class="empty-state"><i class="fas fa-check-circle"></i><p>All queries answered! 🎉</p></div>`; }
    else {
      el.innerHTML = '<div class="table-wrap"><table><thead><tr><th>Name</th><th>Query</th><th>Date</th></tr></thead><tbody>' +
        pending.map(d => {
          const q = d.data();
          return `<tr><td><strong>${esc(q.name || '—')}</strong><div class="cell-muted">${esc(q.phone || '')}</div></td><td class="truncate">${esc(q.query || '—')}</td><td style="white-space:nowrap;font-size:.78rem;color:var(--muted)">${fmtDate(q.createdAt)}</td></tr>`;
        }).join('') + '</tbody></table></div>';
    }
  } catch (e) { document.getElementById('pending-queries-list').innerHTML = `<div class="empty-state"><i class="fas fa-exclamation"></i><p>Error loading</p></div>`; }

  // Recent audit
  try {
    const snap = await db.collection('auditLogs').orderBy('timestamp', 'desc').limit(6).get();
    const el = document.getElementById('recent-audit-list');
    if (!el) return;
    if (snap.empty) { el.innerHTML = `<div class="empty-state"><i class="fas fa-history"></i><p>No activity yet</p></div>`; return; }
    el.innerHTML = snap.docs.map(d => {
      const a = d.data();
      return `<div class="audit-item"><div class="audit-dot"></div><div style="flex:1"><div class="audit-action">${esc(a.actionType || 'Action')}</div><div class="audit-detail">${esc(a.userName || 'User')} — ${esc(a.details || '')}</div></div><div class="audit-time">${fmtDate(a.timestamp)}</div></div>`;
    }).join('');
  } catch (e) {
    console.error("Error loading recent audit:", e);
  }
}

/* ═════════════════════════════════════════
   QUERIES
═════════════════════════════════════════ */
let allQueries = [];
function loadQueries() {
  db.collection('communityQueries').orderBy('createdAt', 'desc').onSnapshot(snap => {
    allQueries = snap.docs.map(d => ({ ...d.data(), id: d.id }));
    renderQueries(allQueries);
  });
}
function renderQueries(list) {
  const t = document.getElementById('queries-table');
  if (!list.length) { t.innerHTML = `<tr><td colspan="6"><div class="empty-state"><i class="fas fa-question-circle"></i><p>No queries found</p></div></td></tr>`; return; }
  t.innerHTML = list.map(q => {
    const answered = !!(q.answer || q.question && false);
    const isAns = !!q.answer;
    return `<tr>
      <td>
        <div style="display:flex;align-items:center;gap:0.5rem;">
          <div class="user-row-avatar">${initials(q.name)}</div>
          <div><div style="font-weight:600;font-size:.88rem">${esc(q.name || '—')}</div><div class="cell-muted">${esc(q.phone || '')}</div></div>
        </div>
      </td>
      <td><span style="font-size:.82rem;color:var(--muted)">${esc(q.course || '—')}</span></td>
      <td><div class="truncate" title="${esc(q.query || q.question || '')}">${esc(q.query || q.question || '—')}</div></td>
      <td><span class="status-badge ${isAns ? 'status-answered' : 'status-pending'}">${isAns ? '✓ Answered' : '⏳ Pending'}</span></td>
      <td>
        <div class="answer-cell">
          <input type="text" class="edit-answer" value="${esc(q.answer || '')}" placeholder="Type answer…" data-id="${q.id}">
        </div>
      </td>
      <td>
        <div class="btn-actions">
          <button class="btn btn-save" data-id="${q.id}"><i class="fas fa-save"></i> Save</button>
          <button class="btn btn-delete" data-id="${q.id}" data-action="del-query"><i class="fas fa-trash"></i></button>
        </div>
      </td>
    </tr>`;
  }).join('');
}
document.getElementById('queries-table').addEventListener('click', async e => {
  const btn = e.target.closest('.btn');
  if (!btn) return;
  const id = btn.dataset.id;
  if (btn.classList.contains('btn-save')) {
    const row = btn.closest('tr');
    const answer = row.querySelector('.edit-answer').value.trim();
    try {
      await db.collection('communityQueries').doc(id).update({ answer });
      await logActivity(currentUser.uid, 'Save Query Answer', `Query ID: ${id}`);
      showToast('Answer saved!', 'success');
    } catch { showToast('Failed to save', 'error'); }
  }
  if (btn.dataset.action === 'del-query') {
    const ok = await confirmModal('Delete Query', 'Delete this query and its answer permanently?', 'Delete');
    if (ok) {
      try { await db.collection('communityQueries').doc(id).delete(); await logActivity(currentUser.uid, 'Delete Query', `ID: ${id}`); showToast('Query deleted', 'success'); }
      catch { showToast('Delete failed', 'error'); }
    }
  }
});
let querySearchTimer;
document.getElementById('querySearch').addEventListener('input', e => {
  const q = e.target.value.toLowerCase();
  clearTimeout(querySearchTimer);
  querySearchTimer = setTimeout(() => {
    renderQueries(allQueries.filter(r => Object.values(r).some(v => String(v).toLowerCase().includes(q))));
  }, 250);
});

/* ═════════════════════════════════════════
   FORUM
═════════════════════════════════════════ */
let allPosts = [];
function loadForum() {
  db.collection('posts').orderBy('createdAt', 'desc').onSnapshot(snap => {
    allPosts = snap.docs.map(d => ({ ...d.data(), id: d.id }));
    renderForum(allPosts);
  });
}
function renderForum(list) {
  const t = document.getElementById('forum-table');
  if (!list.length) {
    if (typeof t._acVirtualCleanup === 'function') t._acVirtualCleanup();
    t.innerHTML = `<tr><td colspan="5"><div class="empty-state"><i class="fas fa-comments"></i><p>No posts yet</p></div></td></tr>`;
    return;
  }
  const renderRow = p => `<tr>
    <td><div style="font-weight:600;font-size:.88rem">${esc(p.title || 'Untitled')}</div></td>
    <td><div style="font-size:.82rem">${esc(p.authorName || 'Anonymous')}</div></td>
    <td><div class="truncate-sm" style="font-size:.82rem;color:var(--muted)">${esc((p.content || '').slice(0, 60))}…</div></td>
    <td><span class="reply-count"><i class="fas fa-reply"></i> ${p.replyCount || 0}</span></td>
    <td>
      <div class="btn-actions">
        <button type="button" class="btn btn-view" data-id="${p.id}" data-action="view-replies"><i class="fas fa-eye"></i> Replies</button>
        <button type="button" class="btn btn-delete" data-id="${p.id}" data-action="del-post"><i class="fas fa-trash"></i></button>
      </div>
    </td>
  </tr>`;

  if (window.acUI?.mountVirtualList) {
    window.acUI.mountVirtualList(t, {
      items: list,
      mode: 'table',
      colSpan: 5,
      itemHeight: 64,
      overscan: 6,
      threshold: 25,
      renderItem: renderRow
    });
  } else {
    t.innerHTML = list.map(renderRow).join('');
  }
}
document.getElementById('forum-table').addEventListener('click', async e => {
  const btn = e.target.closest('.btn');
  if (!btn) return;
  const id = btn.dataset.id;
  if (btn.dataset.action === 'view-replies') {
    const replies = await db.collection('posts').doc(id).collection('replies').get();
    const msg = replies.empty ? 'No replies on this post.' : replies.docs.map(d => `• ${d.data().user || 'User'}: ${d.data().text || ''}`).join('\n');
    const ok = await confirmModal('Manage Replies', msg + '\n\nDelete all replies for this post?', 'Delete All', 'btn-delete');
    if (ok && !replies.empty) {
      try {
        const batch = db.batch(); replies.forEach(doc => batch.delete(doc.ref)); await batch.commit();
        await logActivity(currentUser.uid, 'Delete Forum Replies', `Post ID: ${id}`);
        showToast('Replies deleted', 'success');
      } catch { showToast('Failed', 'error'); }
    }
  }
  if (btn.dataset.action === 'del-post') {
    const ok = await confirmModal('Delete Post', 'Delete this post and all its replies? This cannot be undone.', 'Delete');
    if (ok) {
      try {
        const replies = await db.collection('posts').doc(id).collection('replies').get();
        const batch = db.batch(); replies.forEach(doc => batch.delete(doc.ref)); await batch.commit();
        await db.collection('posts').doc(id).delete();
        await logActivity(currentUser.uid, 'Delete Forum Post', `Post ID: ${id}`);
        showToast('Post deleted', 'success');
      } catch { showToast('Failed', 'error'); }
    }
  }
});
let forumSearchTimer;
document.getElementById('forumSearch').addEventListener('input', e => {
  const q = e.target.value.toLowerCase();
  clearTimeout(forumSearchTimer);
  forumSearchTimer = setTimeout(() => {
    renderForum(allPosts.filter(p => Object.values(p).some(v => String(v).toLowerCase().includes(q))));
  }, 250);
});

/* ═════════════════════════════════════════
   INQUIRIES (Contact Page)
═════════════════════════════════════════ */
let allInquiries = [];
function loadInquiries() {
  db.collection('inquiries').orderBy('createdAt', 'desc').onSnapshot(snap => {
    allInquiries = snap.docs.map(d => ({ ...d.data(), id: d.id }));
    renderInquiries(allInquiries);
  });
}
function renderInquiries(list) {
  const el = document.getElementById('inquiries-grid');
  if (!list.length) { el.innerHTML = `<div class="empty-state" style="grid-column:1/-1"><i class="fas fa-envelope"></i><p>No inquiries yet</p></div>`; return; }
  el.innerHTML = list.map(inq => {
    const typeClass = (inq.type || '').toLowerCase().replace(/\s+/g, '').replace('partnershipproposal', 'proposal').replace('bugreport', 'bug');
    const msg = inq.message || inq.details || inq.description || '—';
    return `<div class="inq-card">
      <div class="inq-card-head">
        <span class="inq-type ${typeClass}">${esc(inq.type || 'General')}</span>
        <span class="status-badge ${inq.status === 'resolved' ? 'status-answered' : 'status-pending'}">${inq.status === 'resolved' ? '✓ Resolved' : '⏳ Open'}</span>
      </div>
      <div class="inq-name">${esc(inq.name || inq.pocName || 'Anonymous')}</div>
      <div class="inq-contact">${inq.phone ? `<a href="tel:${esc(String(inq.phone).replace(/[^+\d]/g, ''))}" style="color:inherit;text-decoration:none;"><i class="fas fa-phone" style="font-size:.7rem;margin-right:.3rem"></i>${esc(inq.phone)}</a>` : '<i class="fas fa-phone" style="font-size:.7rem;margin-right:.3rem"></i>—'} &nbsp;·&nbsp; ${inq.email ? `<a href="mailto:${esc(inq.email)}" style="color:inherit;text-decoration:none;"><i class="fas fa-envelope" style="font-size:.7rem;margin-right:.3rem"></i>${esc(inq.email)}</a>` : '<i class="fas fa-envelope" style="font-size:.7rem;margin-right:.3rem"></i>—'}</div>
      <div class="inq-msg">${esc(msg.slice(0, 180))}${msg.length > 180 ? '…' : ''}</div>
      <div class="inq-date"><i class="fas fa-clock" style="font-size:.7rem;margin-right:.25rem"></i>${fmtDate(inq.createdAt)}</div>
      <div class="inq-actions">
        <button class="btn btn-view" data-id="${inq.id}" data-action="view-inq" style="font-size:.75rem;padding:.35rem .75rem"><i class="fas fa-expand-alt"></i> View</button>
        <button class="btn btn-amber" data-id="${inq.id}" data-action="resolve-inq" style="font-size:.75rem;padding:.35rem .75rem"><i class="fas fa-check"></i> Resolve</button>
        <button class="btn btn-delete" data-id="${inq.id}" data-action="del-inq" style="font-size:.75rem;padding:.35rem .75rem"><i class="fas fa-trash"></i></button>
      </div>
    </div>`;
  }).join('');
}
document.getElementById('inquiries-grid').addEventListener('click', async e => {
  const btn = e.target.closest('.btn');
  if (!btn) return;
  const id = btn.dataset.id;
  const inq = allInquiries.find(i => i.id === id);
  if (!inq) return;
  if (btn.dataset.action === 'view-inq') {
    const msg = [
      `Type: ${inq.type || '—'}`,
      `From: ${inq.name || inq.pocName || '—'} (${inq.phone || '—'})`,
      `Email: ${inq.email || '—'}`,
      inq.course ? `Course: ${inq.course}` : '',
      inq.category ? `Category: ${inq.category}` : '',
      inq.organisation ? `Org: ${inq.organisation}` : '',
      '',
      inq.message || inq.details || inq.description || '—'
    ].filter(Boolean).join('\n');
    await confirmModal('Inquiry Details', msg, 'Close', 'btn-view');
  }
  if (btn.dataset.action === 'resolve-inq') {
    try { await db.collection('inquiries').doc(id).update({ status: 'resolved' }); await logActivity(currentUser.uid, 'Resolve Inquiry', `ID: ${id}`); showToast('Marked resolved', 'success'); }
    catch { showToast('Failed', 'error'); }
  }
  if (btn.dataset.action === 'del-inq') {
    const ok = await confirmModal('Delete Inquiry', 'Delete this inquiry permanently?', 'Delete');
    if (ok) {
      try { await db.collection('inquiries').doc(id).delete(); await logActivity(currentUser.uid, 'Delete Inquiry', `ID: ${id}`); showToast('Deleted', 'success'); }
      catch { showToast('Failed', 'error'); }
    }
  }
});
function filterInquiries() {
  const q = document.getElementById('inqSearch').value.toLowerCase();
  const f = document.getElementById('inqFilter').value;
  renderInquiries(allInquiries.filter(i => {
    const matchFilter = !f || i.type === f;
    const matchSearch = !q || Object.values(i).some(v => String(v).toLowerCase().includes(q));
    return matchFilter && matchSearch;
  }));
}
let inqSearchTimer;
document.getElementById('inqSearch').addEventListener('input', () => {
  clearTimeout(inqSearchTimer);
  inqSearchTimer = setTimeout(filterInquiries, 250);
});
document.getElementById('inqFilter').addEventListener('change', filterInquiries);

/* ═════════════════════════════════════════
   Q&A BOARD — reads from 'qna' collection
   Fields: question, answer, user, userId, createdAt, likes
   Subcollection: replies { user, userId, text, createdAt }
═════════════════════════════════════════ */
let allQA = [];
let qaUnsubscribe = null;

function loadQABoard() {
  const listEl = document.getElementById('qaboard-list');
  listEl.innerHTML = window.acUI
    ? window.acUI.skeletons('qna', 3)
    : '<div class="loading-wrap"><i class="fas fa-spinner spin"></i></div>';

  qaUnsubscribe = db.collection('qna')
    .orderBy('createdAt', 'desc')
    .onSnapshot(snap => {
      allQA = snap.docs.map(d => ({ ...d.data(), id: d.id }));
      applyQAFilters();
    }, err => {
      if (window.acUI?.renderErrorState) {
        window.acUI.renderErrorState(listEl, {
          title: 'Could not load Q&A board',
          description: err?.message || 'Unable to sync community questions right now.',
          retryText: 'Retry Q&A',
          onRetry: loadQABoard
        });
      } else {
        listEl.innerHTML = `<div class="empty-state"><i class="fas fa-exclamation-triangle"></i><p>Error loading Q&A board</p></div>`;
      }
    });
}

function applyQAFilters() {
  const q = document.getElementById('qaSearch').value.toLowerCase();
  const filter = document.getElementById('qaFilter').value;
  let list = [...allQA];
  if (filter === 'answered') list = list.filter(r => !!r.answer);
  if (filter === 'unanswered') list = list.filter(r => !r.answer);
  if (q) list = list.filter(r => Object.values(r).some(v => String(v).toLowerCase().includes(q)));
  renderQABoard(list);
}

function renderQABoard(list) {
  const el = document.getElementById('qaboard-list');
  const countEl = document.getElementById('qa-count');
  const unanswered = allQA.filter(r => !r.answer).length;

  const badge = document.getElementById('badge-qaboard');
  if (unanswered > 0) { badge.style.display = 'inline'; badge.textContent = unanswered; }
  else { badge.style.display = 'none'; }

  countEl.textContent = list.length;

  if (!list.length) {
    el.innerHTML = `<div class="empty-state"><i class="fas fa-chalkboard-teacher"></i><p>No questions found</p></div>`;
    return;
  }

  el.innerHTML = list.map(q => {
    const isAnswered = !!q.answer;
    // qna collection uses 'question' field and 'user' field (displayName)
    const qText = q.question || '—';
    const qUser = q.user || 'Anonymous';
    return `
      <div class="qa-card sec-card" data-id="${q.id}" style="margin-bottom:1rem;">
        <div class="sec-card-body" style="padding:1.3rem 1.5rem;">
          <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:1rem;flex-wrap:wrap;margin-bottom:0.9rem;">
            <div style="display:flex;align-items:center;gap:0.75rem;">
              <div class="user-row-avatar" style="width:38px;height:38px;font-size:.85rem;">${initials(qUser)}</div>
              <div>
                <div style="font-weight:700;font-size:.9rem;color:var(--navy)">${esc(qUser)}</div>
                <div style="font-size:.75rem;color:var(--muted)">${fmtDate(q.createdAt)}</div>
              </div>
            </div>
            <span class="status-badge ${isAnswered ? 'status-answered' : 'status-pending'}">${isAnswered ? '✓ Answered' : '⏳ Pending'}</span>
          </div>
 
          <div style="background:var(--sky);border-left:3px solid var(--blue-light);border-radius:0 10px 10px 0;padding:0.85rem 1rem;margin-bottom:1rem;font-size:.9rem;line-height:1.6;color:var(--text);">
            <i class="fas fa-question-circle" style="color:var(--blue-light);margin-right:.4rem;font-size:.85rem;"></i>${esc(qText)}
          </div>
 
          <div style="display:flex;gap:0.75rem;align-items:flex-start;flex-wrap:wrap;">
            <div style="flex:1;min-width:200px;">
              <textarea class="edit-answer qa-answer-input" data-id="${q.id}" rows="2"
                style="width:100%;resize:vertical;border-radius:10px;padding:0.65rem 0.9rem;font-size:.85rem;min-height:60px;"
                placeholder="${isAnswered ? 'Edit answer…' : 'Write your answer…'}">${esc(q.answer || '')}</textarea>
            </div>
            <div style="display:flex;flex-direction:column;gap:0.4rem;flex-shrink:0;">
              <button class="btn btn-save qa-save-btn" data-id="${q.id}"><i class="fas fa-save"></i> Save</button>
              <button class="btn btn-delete qa-del-btn" data-id="${q.id}" style="font-size:.75rem;padding:.4rem .8rem;"><i class="fas fa-trash"></i> Delete</button>
            </div>
          </div>
        </div>
      </div>`;
  }).join('');
}

// Q&A board event delegation
document.getElementById('qaboard-list').addEventListener('click', async e => {
  const saveBtn = e.target.closest('.qa-save-btn');
  const delBtn = e.target.closest('.qa-del-btn');

  if (saveBtn) {
    const id = saveBtn.dataset.id;
    const card = saveBtn.closest('.qa-card');
    const answer = card.querySelector('.qa-answer-input').value.trim();
    if (!answer) { showToast('Please write an answer first', 'error'); return; }
    try {
      await db.collection('qna').doc(id).update({ answer });
      await logActivity(currentUser.uid, 'Save Q&A Answer', `QnA ID: ${id}`);
      showToast('Answer saved!', 'success');
    } catch { showToast('Failed to save', 'error'); }
  }

  if (delBtn) {
    const id = delBtn.dataset.id;
    const ok = await confirmModal('Delete Question', 'Delete this question and all its replies permanently?', 'Delete');
    if (ok) {
      try {
        // Delete replies subcollection first
        const replies = await db.collection('qna').doc(id).collection('replies').get();
        const batch = db.batch();
        replies.forEach(r => batch.delete(r.ref));
        await batch.commit();
        await db.collection('qna').doc(id).delete();
        await logActivity(currentUser.uid, 'Delete Q&A Question', `ID: ${id}`);
        showToast('Question deleted', 'success');
      } catch { showToast('Failed to delete', 'error'); }
    }
  }
});

// Q&A search + filter listeners
let qaSearchTimer;
document.getElementById('qaSearch').addEventListener('input', () => {
  clearTimeout(qaSearchTimer);
  qaSearchTimer = setTimeout(applyQAFilters, 250);
});
document.getElementById('qaFilter').addEventListener('change', applyQAFilters);

/* ═════════════════════════════════════════
   AUDIT LOG
═════════════════════════════════════════ */
async function loadAuditFull() {
  const el = document.getElementById('audit-log-container');
  if (!el) return;
  try {
    const snap = await db.collection('auditLogs').orderBy('timestamp', 'desc').limit(50).get();
    if (snap.empty) { el.innerHTML = `<div class="empty-state"><i class="fas fa-history"></i><p>No activity logged yet</p></div>`; return; }
    el.innerHTML = snap.docs.map(d => {
      const a = d.data();
      return `<div class="audit-item"><div class="audit-dot"></div><div style="flex:1"><div class="audit-action">${esc(a.actionType || 'Action')}</div><div class="audit-detail"><strong>${esc(a.userName || 'User')}</strong> — ${esc(a.details || '')}</div></div><div class="audit-time">${fmtDate(a.timestamp)}</div></div>`;
    }).join('');
  } catch (e) {
    console.error("Audit log error:", e);
    if (el) el.innerHTML = `<div class="empty-state"><i class="fas fa-exclamation-triangle"></i><p>Error loading audit log. ${e.code === 'permission-denied' ? 'Access Denied.' : ''}</p></div>`;
  }
}

/* ═════════════════════════════════════════
   PROPOSE EVENT
═════════════════════════════════════════ */
document.getElementById('event-proposal-form')?.addEventListener('submit', async e => {
  e.preventDefault();
  if (!currentUser) return;

  const btn = e.target.querySelector('button[type="submit"]');
  const status = document.getElementById('event-status');

  const title = document.getElementById('ev-title').value.trim();
  const category = document.getElementById('ev-category').value;
  const date = document.getElementById('ev-date').value;
  const venue = document.getElementById('ev-venue').value.trim();
  const image = document.getElementById('ev-image').value.trim();
  const dateMode = document.getElementById('ev-datemode').value;
  const evMonth = document.getElementById('ev-month').value;
  const evYear = document.getElementById('ev-year').value;
  const customDt = document.getElementById('ev-custom-date').value.trim();
  const partner = document.getElementById('ev-partner').value.trim();
  const regLink = document.getElementById('ev-reglink').value.trim();
  const prize = document.getElementById('ev-prize').value.trim();
  const maxPartValue = document.getElementById('ev-maxpart').value.trim();
  const maxPart = maxPartValue ? parseInt(maxPartValue, 10) : null;
  const tags = document.getElementById('ev-tags').value.trim();
  const desc = document.getElementById('ev-desc').value.trim();
  const featured = document.getElementById('ev-featured') ? document.getElementById('ev-featured').checked : false;

  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner spin"></i> Submitting…';

  try {
    const proposalData = {
      title, category, date, venue, image, desc,
      dateMode, evMonth, evYear, customDt,
      partner, regLink, prize, maxPart, tags, featured,
      status: 'pending',
      proposedBy: document.getElementById('sidebarName').textContent || 'Member',
      proposedById: currentUser.uid,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    };

    await db.collection('event-proposals').add(proposalData);

    await logActivity(currentUser.uid, 'Propose Event', `Proposed: ${title}`);

    status.style.display = 'block';
    status.style.background = 'rgba(22, 169, 107, 0.15)';
    status.style.color = '#16a96b';
    status.innerHTML = '<i class="fas fa-check-circle"></i> Proposal submitted successfully! Awaiting admin approval.';

    e.target.reset(); if (typeof updateEventPreview === 'function') updateEventPreview();
    showToast('Proposal submitted!', 'success');
  } catch (err) {
    status.style.display = 'block';
    status.style.background = 'rgba(255, 107, 107, 0.15)';
    status.style.color = '#ff6b6b';
    status.innerHTML = '<i class="fas fa-exclamation-circle"></i> Error: ' + err.message;
    showToast('Submission failed', 'error');
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Proposal';
  }
});

function getWofPhotos(value) {
  const values = Array.isArray(value) ? value : String(value || '').split(/[\n,]/);
  return [...new Set(values.map(photo => String(photo).trim()).filter(Boolean))];
}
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
          const bucket = supabaseClient.storage.from('media-library');
          const [rootListing, uploadsListing] = await Promise.all([
            bucket.list('', { limit: 1000, sortBy: { column: 'name', order: 'asc' } }),
            bucket.list('admin-uploads', { limit: 1000, sortBy: { column: 'name', order: 'asc' } })
          ]);
          const uploaded = [];
          for (const [listing, prefix] of [[rootListing, ''], [uploadsListing, 'admin-uploads/']]) {
            if (listing.error) throw listing.error;
            (listing.data || []).filter(file => file.name && file.metadata).forEach(file => {
              uploaded.push(bucket.getPublicUrl(`${prefix}${file.name}`).data.publicUrl);
            });
          }
          return uploaded;
        } catch (error) { return []; }
      })()
    ]);
    return [...new Set([...staticImages, ...uploadedImages])];
  };
  return window.acUI?.dedup ? window.acUI.dedup('ascent-photo-library', run) : run();
}
function setWpPhotoFields(photos) {
  const uniquePhotos = getWofPhotos(photos);
  const primary = document.getElementById('wp-photo');
  const additional = document.getElementById('wp-photos');
  if (primary) primary.value = uniquePhotos.shift() || '';
  if (additional) additional.value = uniquePhotos.join('\n');
  if (primary) primary.dispatchEvent(new Event('input'));
}
async function loadWpPhotoLibrary() {
  const library = document.getElementById('wp-photo-library');
  if (!library) return;
  library.hidden = false;
  library.innerHTML = '<div style="padding:.7rem;color:var(--muted);">Loading photo library…</div>';
  try {
    const images = await getPhotoLibraryImages();
    const selected = new Set(getWofPhotos(`${document.getElementById('wp-photo')?.value || ''}\n${document.getElementById('wp-photos')?.value || ''}`));
    library.innerHTML = images.length ? `<div class="photo-library-grid">${images.map(image => `<button type="button" class="photo-library-option${selected.has(image) ? ' selected' : ''}" data-photo="${image}" title="${image}"><img src="${image}" alt="" loading="lazy" decoding="async"><span><i class="fas fa-check"></i></span></button>`).join('')}</div>` : '<div style="padding:.7rem;color:var(--muted);">No image assets found.</div>';
    library.querySelectorAll('.photo-library-option').forEach(option => option.addEventListener('click', () => {
      const current = new Set(getWofPhotos(`${document.getElementById('wp-photo')?.value || ''}\n${document.getElementById('wp-photos')?.value || ''}`));
      if (current.has(option.dataset.photo)) { current.delete(option.dataset.photo); option.classList.remove('selected'); }
      else { current.add(option.dataset.photo); option.classList.add('selected'); }
      setWpPhotoFields([...current]);
    }));
  } catch (error) { library.innerHTML = `<div style="padding:.7rem;color:var(--red);">${error.message}</div>`; }
}
document.getElementById('openWpPhotoLibrary')?.addEventListener('click', loadWpPhotoLibrary);
document.getElementById('wp-photo')?.addEventListener('input', e => {
  const wrap = document.getElementById('wp-photo-preview-wrap');
  const img = document.getElementById('wp-photo-preview');
  const path = e.target.value.trim();
  if (!path) { wrap.style.display = 'none'; return; }
  img.onload = () => { wrap.style.display = 'block'; };
  img.onerror = () => { wrap.style.display = 'none'; };
  img.src = path;
});

function updateWofProposalFields() {
  const category = document.getElementById('wp-category')?.value || 'academic';
  document.querySelectorAll('.wp-field').forEach(field => {
    const visible = field.dataset.categories.split(',').includes(category);
    field.style.display = visible ? '' : 'none';
    field.querySelectorAll('input').forEach(input => { input.required = visible && input.id !== 'wp-points' && input.id !== 'wp-team'; });
  });
  const nameLabel = document.querySelector('label[for="wp-name"]');
  if (nameLabel) nameLabel.textContent = category === 'event' ? 'Winner / Team Name' : category === 'community' ? 'Recipient / Group Name' : 'Name';
}
document.getElementById('wp-category')?.addEventListener('change', updateWofProposalFields);
updateWofProposalFields();

document.getElementById('wof-proposal-form')?.addEventListener('submit', async e => {
  e.preventDefault();
  if (!currentUser) return;
  const btn = e.target.querySelector('button[type="submit"]');
  const status = document.getElementById('wof-status');
  const name = document.getElementById('wp-name').value.trim();
  const category = document.getElementById('wp-category').value;
  const cgpa = document.getElementById('wp-cgpa').value.trim();
  const course = document.getElementById('wp-course').value.trim();
  const event = document.getElementById('wp-event').value.trim();
  const prize = document.getElementById('wp-prize').value.trim();
  const team = document.getElementById('wp-team').value.trim();
  const contribution = document.getElementById('wp-contribution').value.trim();
  const points = document.getElementById('wp-points').value.trim();
  const honour = document.getElementById('wp-honour').value.trim();
  const organisation = document.getElementById('wp-organisation').value.trim();
  const year = document.getElementById('wp-year').value.trim();
  const photos = getWofPhotos(`${document.getElementById('wp-photo').value}\n${document.getElementById('wp-photos').value}`);
  const description = document.getElementById('wp-desc').value.trim();
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-spinner spin"></i> Submitting…';
  try {
    await db.collection('walloffame-proposals').add({
      name, category, cgpa: category === 'academic' ? cgpa || null : null,
      prize: category === 'event' ? prize || null : null,
      awardName: category === 'event' ? event || null : category === 'contributor' ? contribution || null : honour || null,
      team: category === 'event' ? team || null : null,
      points: category === 'contributor' && points ? Number(points) : 0,
      course: category === 'academic' ? course || null : null,
      organisation: category === 'community' ? organisation || null : null, year: year || null,
      photos, photo: photos[0] || null, description: description || null, quote: description || null,
      status: 'pending', proposedBy: document.getElementById('sidebarName').textContent || 'Member',
      proposedById: currentUser.uid, createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    await logActivity(currentUser.uid, 'Nominate Wall of Fame', `Nominated: ${name}`);
    status.style.display = 'block'; status.style.background = 'rgba(22, 169, 107, 0.15)'; status.style.color = '#16a96b';
    status.innerHTML = '<i class="fas fa-check-circle"></i> Nomination submitted successfully! Awaiting admin approval.';
    e.target.reset(); document.getElementById('wp-photo-preview-wrap').style.display = 'none'; document.getElementById('wp-photo-library').hidden = true; updateWofProposalFields();
    showToast('Nomination submitted!', 'success');
  } catch (err) {
    status.style.display = 'block'; status.style.background = 'rgba(255, 107, 107, 0.15)'; status.style.color = '#ff6b6b';
    status.innerHTML = '<i class="fas fa-exclamation-circle"></i> Error: ' + err.message;
    showToast('Submission failed', 'error');
  } finally { btn.disabled = false; btn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Nomination'; }
});

async function loadEventPhotoLibrary() {
  const library = document.getElementById('eventPhotoLibrary');
  if (!library) return;
  library.hidden = false;
  library.innerHTML = '<div style="padding:.7rem;color:var(--muted);">Loading photo library…</div>';
  try {
    const images = await getPhotoLibraryImages();
    library.innerHTML = images.length ? `<div class="photo-library-grid">${images.map(image => `<button type="button" class="photo-library-option" data-photo="${image}" title="${image}"><img src="${image}" alt="" loading="lazy" decoding="async"><span><i class="fas fa-check"></i></span></button>`).join('')}</div>` : '<div style="padding:.7rem;color:var(--muted);">No image assets found.</div>';
    library.querySelectorAll('.photo-library-option').forEach(option => option.addEventListener('click', () => {
      const input = document.getElementById('ev-image');
      if (input) { input.value = option.dataset.photo; input.dispatchEvent(new Event('input')); }
      library.querySelectorAll('.photo-library-option').forEach(item => item.classList.toggle('selected', item === option));
    }));
  } catch (error) { library.innerHTML = `<div style="padding:.7rem;color:var(--red);">${error.message}</div>`; }
}
document.getElementById('openEventPhotoLibrary')?.addEventListener('click', loadEventPhotoLibrary);
// Live preview logic
const previewInputs = ['ev-title', 'ev-category', 'ev-datemode', 'ev-date', 'ev-month', 'ev-year', 'ev-custom-date', 'ev-venue', 'ev-image', 'ev-desc', 'ev-partner'];
previewInputs.forEach(id => {
  document.getElementById(id)?.addEventListener('input', updateEventPreview);
});

function updateEventPreview() {
  const title = document.getElementById('ev-title')?.value || 'Event Title';
  const category = document.getElementById('ev-category')?.value || 'Category';
  const dateMode = document.getElementById('ev-datemode')?.value || 'exact';
  const date = document.getElementById('ev-date')?.value || '';
  const evMonth = document.getElementById('ev-month')?.value || '1';
  const evYear = document.getElementById('ev-year')?.value || '2025';
  const customDt = document.getElementById('ev-custom-date')?.value || '';
  const venue = document.getElementById('ev-venue')?.value || 'Venue';
  const image = document.getElementById('ev-image')?.value.trim();
  const desc = document.getElementById('ev-desc')?.value || 'Event description will appear here...';
  const partner = document.getElementById('ev-partner')?.value.trim();


  const titleEl = document.getElementById('prev-title');
  const catEl = document.getElementById('prev-cat');
  const dateEl = document.getElementById('prev-date');
  const venueEl = document.getElementById('prev-venue');
  const descEl = document.getElementById('prev-desc');

  if (titleEl) titleEl.textContent = title;
  if (catEl) catEl.textContent = category;

  if (dateEl) {
    if (dateMode === 'exact') {
      const d = new Date(date);
      dateEl.textContent = date ? d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : 'Date';
    } else if (dateMode === 'month') {
      const months = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
      dateEl.textContent = months[evMonth - 1] + ' ' + evYear;
    } else if (dateMode === 'year') {
      dateEl.textContent = evYear;
    } else {
      dateEl.textContent = customDt || 'TBD';
    }
  }

  if (venueEl) venueEl.textContent = venue;
  if (descEl) descEl.textContent = desc;

  const partnerEl = document.getElementById('prev-partner');
  const partnerWrap = document.getElementById('prev-partner-wrap');
  if (partnerEl && partnerWrap) {
    if (partner) {
      partnerEl.textContent = partner;
      partnerWrap.style.display = 'block';
    } else {
      partnerWrap.style.display = 'none';
    }
  }

  const imgEl = document.getElementById('prev-img');
  const placeholder = document.getElementById('prev-placeholder');
  if (imgEl && placeholder) {
    if (image) {
      imgEl.src = image;
      imgEl.style.display = 'block';
      placeholder.style.display = 'none';
      imgEl.onerror = () => {
        imgEl.style.display = 'none';
        placeholder.style.display = 'block';
      };
    } else {
      imgEl.style.display = 'none';
      placeholder.style.display = 'block';
    }
  }
}

function syncDateModeAscent() {
  const mode = document.getElementById('ev-datemode').value;
  const exact = document.querySelectorAll('.date-field-exact');
  const month = document.querySelectorAll('.date-field-month');
  const year = document.querySelectorAll('.date-field-year');
  const custom = document.querySelectorAll('.date-field-custom');

  exact.forEach(el => el.style.display = (mode === 'exact' ? 'block' : 'none'));
  month.forEach(el => el.style.display = (mode === 'month' ? 'block' : 'none'));
  year.forEach(el => el.style.display = (mode === 'month' || mode === 'year' ? 'block' : 'none'));
  custom.forEach(el => el.style.display = (mode === 'custom' ? 'block' : 'none'));

  // Update required attributes
  document.getElementById('ev-date').required = (mode === 'exact');
  const customInput = document.getElementById('ev-custom-date');
  if (customInput) customInput.required = (mode === 'custom');
  const yearInput = document.getElementById('ev-year');
  if (yearInput) yearInput.required = (mode === 'month' || mode === 'year');
}

function resetProposalForm() {
  const form = document.getElementById('event-proposal-form');
  if (form) {
    form.reset();
    syncDateModeAscent(); // Reset fields visibility
    updateEventPreview();
    const status = document.getElementById('event-status');
    if (status) status.style.display = 'none';
  }
}
