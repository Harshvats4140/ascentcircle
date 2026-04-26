// ── FIREBASE INIT ─────────────────────────────
firebase.initializeApp({
  apiKey:"AIzaSyAJFXRelDMx_iI5TU7Ik054qfcJC5mLPk4",
  authDomain:"ascentcircle.firebaseapp.com",
  projectId:"ascentcircle",
  storageBucket:"ascentcircle.appspot.com",
  messagingSenderId:"245447766367",
  appId:"1:245447766367:web:230ff25e32df85e35006ea"
});
const auth = firebase.auth();
const db   = firebase.firestore();
const OWNER_UID = "fY8BjXzhc9PEauNmGidzhOO9oGA2";
let currentUserRole = '', currentUserName = '';

// ── HELPERS ───────────────────────────────────
function esc(s){
  return String(s||'').replace(/[&<>"']/g, c =>
    ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])
  );
}

function toast(msg, type = 'info'){
  const t = document.getElementById('toast');
  const icons = { ok:'check-circle', err:'times-circle', info:'info-circle' };
  t.innerHTML = `<i class="fas fa-${icons[type]||'info-circle'}"></i><span>${msg}</span>`;
  t.className = `show ${type}`;
  clearTimeout(t._t);
  t._t = setTimeout(() => t.className = '', 3500);
}

async function audit(action, details){
  const user = auth.currentUser;
  if(!user) return;
  try {
    await db.collection('auditLogs').add({
      userId: user.uid,
      userName: currentUserName || user.email,
      userRole: currentUserRole,
      actionType: action,
      details: details || '',
      timestamp: firebase.firestore.FieldValue.serverTimestamp()
    });
  } catch(e){}
}

// ── THEME ─────────────────────────────────────
const themeBtn = document.getElementById('themeToggle');
const savedTheme = localStorage.getItem('ac_theme') || 'light';
document.documentElement.setAttribute('data-theme', savedTheme);
updateThemeBtn(savedTheme);
themeBtn.addEventListener('click', () => {
  const cur  = document.documentElement.getAttribute('data-theme');
  const next = cur === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('ac_theme', next);
  updateThemeBtn(next);
});
function updateThemeBtn(theme){
  themeBtn.innerHTML = theme === 'dark'
    ? '<i class="fas fa-sun"></i> Light'
    : '<i class="fas fa-moon"></i> Dark';
}

// ── SIDEBAR TOGGLE ────────────────────────────
const sidebar  = document.getElementById('sidebar');
const overlay  = document.getElementById('sidebarOverlay');
document.getElementById('menuToggle').addEventListener('click', () => {
  sidebar.classList.toggle('open');
  overlay.classList.toggle('open');
});
overlay.addEventListener('click', () => {
  sidebar.classList.remove('open');
  overlay.classList.remove('open');
});

// ── NAV TABS ──────────────────────────────────
const paneNames = {
  'overview':'Dashboard','users':'Users','queries':'User Queries',
  'qa':'Q&A Board','forum':'Forum Moderation','contact':'Contact Inbox',
  'resources-pending':'Pending Resources','resources-approved':'Approved Resources',
  'events':'Events','walloffame':'Wall of Fame','faq':'FAQs',
  'contributions':'Contributions','projects':'Projects',
  'audit':'Audit Log','notifications':'Send Notification',
  'announcements':'Announcements'
};
document.querySelectorAll('.nav-item[data-pane]').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.nav-item').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.pane').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    const pane = btn.dataset.pane;
    const el = document.getElementById('pane-' + pane);
    if(el) el.classList.add('active');
    document.getElementById('topbarTitle').textContent = paneNames[pane] || pane;
    if(window.innerWidth <= 768){ sidebar.classList.remove('open'); overlay.classList.remove('open'); }
  });
});

// ── LOGOUT ────────────────────────────────────
function doLogout(){ auth.signOut().then(() => window.location.href = 'login.html'); }
document.getElementById('logoutBtn').addEventListener('click', doLogout);
document.getElementById('logoutBtn2').addEventListener('click', doLogout);

// ── AUTH CHECK ────────────────────────────────
auth.onAuthStateChanged(async user => {
  if(!user){ window.location.href = 'login.html'; return; }
  try{
    const doc = await db.collection('users').doc(user.uid).get();
    if(!doc.exists) throw new Error('Profile not found');
    const d = doc.data();
    currentUserRole = d.role || '';
    currentUserName = d.name || user.email;
    if(currentUserRole !== 'admin' && currentUserRole !== 'team')
      throw new Error('Access denied');
    document.getElementById('adminName').textContent = currentUserName;
    document.getElementById('adminBadge').textContent =
      currentUserRole === 'admin' ? 'Admin' : 'Team';
    loadAll();
  } catch(e){
    toast(e.message, 'err');
    auth.signOut();
    setTimeout(() => window.location.href = 'index.html', 2000);
  }
});

// ── LOAD ALL ──────────────────────────────────
function loadAll(){
  loadUsers();
  loadQueries();
  loadQA();
  loadForum();
  loadContact();
  loadPendingResources();
  loadApprovedResources();
  loadEvents();
  loadWof();
  loadFaqs();
  loadContributions();
  loadProjects();
  loadAudit();
  loadAnnouncements();
  loadOverviewStats();
}

// ── OVERVIEW STATS ────────────────────────────
async function loadOverviewStats(){
  try{
    const [u, rp, ra, ev, q, f] = await Promise.all([
      db.collection('users').get(),
      db.collection('resources').where('status','==','pending').get(),
      db.collection('resources').where('status','==','approved').get(),
      db.collection('events').get(),
      db.collection('communityQueries').get(),
      db.collection('posts').get()
    ]);
    document.getElementById('ov-users').textContent   = u.size;
    document.getElementById('ov-pending').textContent  = rp.size;
    document.getElementById('ov-approved').textContent = ra.size;
    document.getElementById('ov-events').textContent   = ev.size;
    document.getElementById('ov-queries').textContent  = q.size;
    document.getElementById('ov-forum').textContent    = f.size;
  } catch(e){}
}

// ── USERS ─────────────────────────────────────
let allUsers = [];
function loadUsers(){
  db.collection('users').onSnapshot(snap => {
    allUsers = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderUsers();
  });
}
function renderUsers(){
  const tbody = document.getElementById('usersTbody');
  const q     = (document.getElementById('userSearch').value || '').toLowerCase();
  const sort  = document.getElementById('userSort').value;
  let filtered = allUsers.filter(u =>
    [u.name, u.phone, u.course, u.college].some(v => (v||'').toLowerCase().includes(q))
  );
  filtered.sort((a,b) => (a[sort]||'').toString().localeCompare((b[sort]||'').toString()));
  const el = document.getElementById('userStats');
  if(el) el.textContent =
    `Total: ${filtered.length} | Admin: ${filtered.filter(u=>u.role==='admin').length} | Team: ${filtered.filter(u=>u.role==='team').length} | User: ${filtered.filter(u=>u.role==='user').length}`;
  if(!filtered.length){
    tbody.innerHTML = '<tr class="empty-row"><td colspan="7">No users found</td></tr>';
    return;
  }
  tbody.innerHTML = filtered.map(u => `<tr>
    <td><input class="table-input eu-name"    value="${esc(u.name||'')}"></td>
    <td><input class="table-input eu-phone"   value="${esc(u.phone||'')}"></td>
    <td><input class="table-input eu-course"  value="${esc(u.course||'')}"></td>
    <td><input class="table-input eu-college" value="${esc(u.college||'')}"></td>
    <td><input class="table-input eu-year"    value="${esc(u.year||'')}" style="width:55px;"></td>
    <td><select class="table-input eu-role">
      <option value="user"  ${u.role==='user' ?'selected':''}>User</option>
      <option value="team"  ${u.role==='team' ?'selected':''}>Team</option>
      <option value="admin" ${u.role==='admin'?'selected':''}>Admin</option>
    </select></td>
    <td style="white-space:nowrap;">
      <button class="btn btn-success btn-sm save-user-btn" data-uid="${u.id}"><i class="fas fa-save"></i></button>
      ${u.id !== OWNER_UID
        ? `<button class="btn btn-danger btn-sm del-user-btn" data-uid="${u.id}"><i class="fas fa-trash"></i></button>`
        : ''}
    </td>
  </tr>`).join('');
}
document.getElementById('userSearch').addEventListener('input', renderUsers);
document.getElementById('userSort').addEventListener('change', renderUsers);

// ── QUERIES ───────────────────────────────────
function loadQueries(){
  db.collection('communityQueries').orderBy('createdAt','desc').onSnapshot(snap => {
    const tbody = document.getElementById('queriesTbody');
    if(snap.empty){ tbody.innerHTML = '<tr class="empty-row"><td colspan="6">No queries yet.</td></tr>'; return; }
    tbody.innerHTML = snap.docs.map(doc => {
      const q = doc.data();
      return `<tr>
        <td>${esc(q.name||'')}</td>
        <td>${esc(q.phone||'')}</td>
        <td>${esc(q.course||'')}</td>
        <td style="max-width:200px;">${esc(q.query||q.question||'')}</td>
        <td><input class="table-input qans" value="${esc(q.answer||'')}" placeholder="Type answer…"></td>
        <td style="white-space:nowrap;">
          <button class="btn btn-success btn-sm save-query-btn" data-id="${doc.id}"><i class="fas fa-save"></i></button>
          <button class="btn btn-warn btn-sm approve-faq-btn" data-id="${doc.id}" title="Approve as FAQ"><i class="fas fa-check"></i> FAQ</button>
          <button class="btn btn-danger btn-sm del-query-btn" data-id="${doc.id}"><i class="fas fa-trash"></i></button>
        </td>
      </tr>`;
    }).join('');
  });
}

// ── Q&A ───────────────────────────────────────
function loadQA(){
  db.collection('qna').orderBy('createdAt','desc').onSnapshot(snap => {
    const tbody = document.getElementById('qaTbody');
    if(snap.empty){ tbody.innerHTML = '<tr class="empty-row"><td colspan="5">No Q&A entries.</td></tr>'; return; }
    tbody.innerHTML = snap.docs.map(doc => {
      const q = doc.data();
      return `<tr>
        <td style="max-width:200px;">${esc(q.question||'')}</td>
        <td>${esc(q.user||'')}</td>
        <td><span class="badge badge-blue">${q.replyCount||0}</span></td>
        <td><input class="table-input qaans" value="${esc(q.answer||'')}" placeholder="Admin answer…"></td>
        <td style="white-space:nowrap;">
          <button class="btn btn-success btn-sm save-qa-btn" data-id="${doc.id}"><i class="fas fa-save"></i></button>
          <button class="btn btn-danger btn-sm del-qa-btn" data-id="${doc.id}"><i class="fas fa-trash"></i></button>
        </td>
      </tr>`;
    }).join('');
  });
}

// ── FORUM ─────────────────────────────────────
function loadForum(){
  db.collection('posts').orderBy('createdAt','desc').onSnapshot(snap => {
    const tbody = document.getElementById('forumTbody');
    if(snap.empty){ tbody.innerHTML = '<tr class="empty-row"><td colspan="5">No posts yet.</td></tr>'; return; }
    tbody.innerHTML = snap.docs.map(doc => {
      const p = doc.data(); const id = doc.id;
      const score    = p.moderationScore != null ? p.moderationScore.toFixed(3) : 'N/A';
      const scoreCls = p.moderationScore > 0.8 ? 'badge-red' : 'badge-green';
      const statusCls = p.flagged ? 'badge-red' : 'badge-green';
      return `<tr ${p.flagged ? 'style="background:rgba(229,57,53,.05)"' : ''}>
        <td>${esc(p.authorName||'Anon')}</td>
        <td><strong>${esc(p.title||'')}</strong><br>
          <small style="color:var(--muted)">${esc((p.content||'').slice(0,80))}…</small></td>
        <td><span class="badge ${scoreCls}">${score}</span></td>
        <td><span class="badge ${statusCls}">${p.flagged?'Flagged':'OK'}</span></td>
        <td style="white-space:nowrap;">
          ${p.flagged
            ? `<button class="btn btn-success btn-sm forum-approve" data-id="${id}"><i class="fas fa-check"></i></button>`
            : `<button class="btn btn-warn btn-sm forum-flag" data-id="${id}"><i class="fas fa-flag"></i></button>`}
          <button class="btn btn-danger btn-sm forum-del" data-id="${id}"><i class="fas fa-trash"></i></button>
        </td>
      </tr>`;
    }).join('');
  });
}

// ── CONTACT ───────────────────────────────────
function loadContact(){
  db.collection('inquiries').orderBy('createdAt','desc').onSnapshot(snap => {
    const tbody = document.getElementById('contactTbody');
    if(snap.empty){ tbody.innerHTML = '<tr class="empty-row"><td colspan="8">No inquiries.</td></tr>'; return; }
    tbody.innerHTML = snap.docs.map(doc => {
      const m = doc.data();
      return `<tr>
        <td><input type="checkbox" class="inquiry-cb" data-id="${doc.id}"></td>
        <td><span class="badge badge-blue">${esc(m.type||'—')}</span></td>
        <td>${esc(m.name||m.pocName||'—')}</td>
        <td>${esc(m.email||'—')}</td>
        <td>${esc(m.phone||'—')}</td>
        <td style="max-width:180px;">${esc((m.message||m.details||'').slice(0,80))}</td>
        <td><input class="table-input ireply" value="${esc(m.reply||'')}" placeholder="Reply…"></td>
        <td style="white-space:nowrap;">
          <button class="btn btn-success btn-sm save-inq-btn" data-id="${doc.id}"><i class="fas fa-save"></i></button>
          <button class="btn btn-danger btn-sm del-inq-btn" data-id="${doc.id}"><i class="fas fa-trash"></i></button>
        </td>
      </tr>`;
    }).join('');
  });
}
document.getElementById('deleteAllInquiries').addEventListener('click', async () => {
  if(!confirm('Delete ALL inquiries?')) return;
  const snap = await db.collection('inquiries').get();
  const batch = db.batch(); snap.docs.forEach(d => batch.delete(d.ref)); await batch.commit();
  toast('All deleted', 'ok');
});
document.getElementById('deleteSelectedInquiries').addEventListener('click', async () => {
  const checked = [...document.querySelectorAll('.inquiry-cb:checked')];
  if(!checked.length){ toast('Nothing selected', 'info'); return; }
  const batch = db.batch();
  checked.forEach(c => batch.delete(db.collection('inquiries').doc(c.dataset.id)));
  await batch.commit(); toast('Selected deleted', 'ok');
});
document.getElementById('selectAllInquiries').addEventListener('change', function(){
  document.querySelectorAll('.inquiry-cb').forEach(c => c.checked = this.checked);
});

// ── PENDING RESOURCES ─────────────────────────
function loadPendingResources(){
  db.collection('resources').where('status','==','pending').orderBy('createdAt','desc').onSnapshot(snap => {
    const el = document.getElementById('pendingResourceList');
    if(snap.empty){
      el.innerHTML = '<p style="color:var(--muted);text-align:center;padding:2rem;">No pending resources.</p>';
      return;
    }
    el.innerHTML = snap.docs.map(doc => {
      const r = doc.data();
      return `<div class="pending-item">
        <h4>${esc(r.title||'Untitled')}
          <span class="badge badge-blue">${esc(r.type||'')}</span>
          <span class="badge badge-muted">Year ${esc(r.year||'?')}</span>
        </h4>
        <div class="meta">
          By <strong>${esc(r.uploaderName||'User')}</strong>
          · Subject: ${esc(r.subject||'—')}
          · ${r.createdAt?.toDate ? r.createdAt.toDate().toLocaleDateString() : ''}
        </div>
        <a href="${esc(r.link||'#')}" target="_blank" class="pending-link">${esc(r.link||'#')}</a>
        <div class="pending-actions">
          <button class="btn btn-success btn-sm approve-res-btn" data-id="${doc.id}"><i class="fas fa-check"></i> Approve</button>
          <button class="btn btn-danger btn-sm reject-res-btn"  data-id="${doc.id}"><i class="fas fa-times"></i> Reject</button>
        </div>
      </div>`;
    }).join('');
  });
}

// ── APPROVED RESOURCES ────────────────────────
function loadApprovedResources(){
  db.collection('resources').where('status','==','approved').orderBy('createdAt','desc').onSnapshot(snap => {
    const tbody = document.getElementById('approvedTbody');
    if(snap.empty){ tbody.innerHTML = '<tr class="empty-row"><td colspan="7">No approved resources.</td></tr>'; return; }
    tbody.innerHTML = snap.docs.map(doc => {
      const r = doc.data();
      return `<tr>
        <td><input class="table-input ar-title" value="${esc(r.title||'')}"></td>
        <td>${esc(r.subject||'—')}</td>
        <td><span class="badge badge-blue">Year ${esc(r.year||'?')}</span></td>
        <td><span class="badge badge-muted">${esc(r.type||'—')}</span></td>
        <td>${esc(r.uploaderName||'—')}</td>
        <td><input class="table-input ar-link" value="${esc(r.link||'')}"></td>
        <td style="white-space:nowrap;">
          <button class="btn btn-success btn-sm save-ar-btn" data-id="${doc.id}"><i class="fas fa-save"></i></button>
          <button class="btn btn-danger btn-sm del-ar-btn"   data-id="${doc.id}"><i class="fas fa-trash"></i></button>
        </td>
      </tr>`;
    }).join('');
  });
}

// ─────────────────────────────────────────────
// ── EVENTS — flexible date system ─────────────
// dateText is the human-readable display string.
// We store: startDate (ISO or null), endDate (ISO or null), dateText (string),
//           dateMode: "exact" | "month" | "year" | "custom"
// ─────────────────────────────────────────────

// Month names helper
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

function buildDateText(mode, evStart, evEnd, evMonth, evYear2, evCustom){
  if(mode === 'exact'){
    if(evStart && evEnd && evStart !== evEnd){
      const s = new Date(evStart), e = new Date(evEnd);
      if(s.getMonth() === e.getMonth() && s.getFullYear() === e.getFullYear())
        return `${s.getDate()}–${e.getDate()} ${MONTHS[s.getMonth()]} ${s.getFullYear()}`;
      return `${s.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})} – ${e.toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'})}`;
    }
    if(evStart) return new Date(evStart).toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'});
    return '—';
  }
  if(mode === 'month'){
    const m = parseInt(evMonth); const y = evYear2;
    if(m && y) return `${MONTHS[m-1]} ${y}`;
    if(y)       return String(y);
    return '—';
  }
  if(mode === 'year'){
    return evYear2 ? String(evYear2) : '—';
  }
  if(mode === 'custom'){
    return evCustom || '—';
  }
  return '—';
}

// Toggle visibility of date sub-fields based on mode
function syncDateModeUI(){
  const mode = document.getElementById('evDateMode').value;
  document.getElementById('ev-exact-fields').style.display  = mode === 'exact'  ? '' : 'none';
  document.getElementById('ev-month-fields').style.display  = mode === 'month'  ? '' : 'none';
  document.getElementById('ev-year-fields').style.display   = mode === 'year'   ? '' : 'none';
  document.getElementById('ev-custom-fields').style.display = mode === 'custom' ? '' : 'none';
}

// Parse stored event date to numeric timestamp (for status calc only)
function evTs(ev){
  if(ev.startDate) return new Date(ev.startDate).getTime();
  if(ev.dateYear && ev.dateMonth) return new Date(`${ev.dateYear}-${String(ev.dateMonth).padStart(2,'0')}-01`).getTime();
  if(ev.dateYear) return new Date(`${ev.dateYear}-01-01`).getTime();
  return 0;
}
function evEndTs(ev){
  if(ev.endDate) return new Date(ev.endDate).getTime();
  if(ev.dateYear && ev.dateMonth) return new Date(`${ev.dateYear}-${String(ev.dateMonth).padStart(2,'0')}-28`).getTime();
  if(ev.dateYear) return new Date(`${ev.dateYear}-12-31`).getTime();
  return 0;
}
function deriveStatus(ev){
  const now = Date.now();
  const end = evEndTs(ev);
  if(end && end + 86400000 < now) return 'completed';
  const start = evTs(ev);
  if(start && start <= now && (!end || end + 86400000 >= now)) return 'live';
  return 'upcoming';
}

let allEventsCache = [];
function loadEvents(){
  // Try with orderBy, fall back without
  const load = (query) => query.onSnapshot(snap => {
    allEventsCache = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderEventsTable();
  }, () => {
    db.collection('events').onSnapshot(snap => {
      allEventsCache = snap.docs.map(d => ({ id: d.id, ...d.data() }));
      allEventsCache.sort((a,b) => evTs(b) - evTs(a));
      renderEventsTable();
    });
  });
  try{ load(db.collection('events').orderBy('createdAt','desc')); }
  catch(e){ db.collection('events').onSnapshot(snap => {
    allEventsCache = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderEventsTable();
  }); }
}

function renderEventsTable(){
  const tbody = document.getElementById('eventsTbody');
  if(!allEventsCache.length){
    tbody.innerHTML = '<tr class="empty-row"><td colspan="7">No events yet. Click "Add Event".</td></tr>';
    return;
  }
  const statusBadge = {
    upcoming: '<span class="badge badge-green">Upcoming</span>',
    live:     '<span class="badge badge-red">Live</span>',
    completed:'<span class="badge badge-muted">Completed</span>'
  };
  tbody.innerHTML = allEventsCache.map(ev => {
    const tags = (ev.tags||[]).map(t => `<span class="badge badge-blue">${esc(t)}</span>`).join(' ');
    const dateDisplay = ev.dateText || '—';
    return `<tr>
      <td style="max-width:180px;font-weight:600;">${esc(ev.title||'—')}</td>
      <td style="white-space:nowrap;">${esc(dateDisplay)}</td>
      <td>${esc(ev.location||'—')}</td>
      <td>${statusBadge[deriveStatus(ev)]||''}</td>
      <td>${ev.featured ? '<span class="badge badge-gold"><i class="fas fa-star"></i> Yes</span>' : '<span class="badge badge-muted">No</span>'}</td>
      <td>${tags||'—'}</td>
      <td style="white-space:nowrap;">
        <button class="btn btn-ghost btn-sm edit-event-btn" data-id="${ev.id}"><i class="fas fa-edit"></i></button>
        <button class="btn btn-danger btn-sm del-event-btn" data-id="${ev.id}"><i class="fas fa-trash"></i></button>
      </td>
    </tr>`;
  }).join('');
}

// ── EVENT MODAL ───────────────────────────────
function clearEventModal(){
  document.getElementById('eventDocId').value = '';
  document.getElementById('eventModalTitle').textContent = 'Add Event';
  ['evTitle','evStart','evEnd','evLocation','evPartner','evDesc','evTags','evRegLink','evImg'].forEach(
    id => document.getElementById(id).value = ''
  );
  document.getElementById('evDateMode').value    = 'exact';
  document.getElementById('evMonth').value       = '';
  document.getElementById('evDateYear').value    = '';
  document.getElementById('evYearOnly').value    = '';
  document.getElementById('evCustomDate').value  = '';
  document.getElementById('evFeatured').checked  = false;
  syncDateModeUI();
}

document.getElementById('evDateMode').addEventListener('change', syncDateModeUI);

document.getElementById('openEventModal').addEventListener('click', () => {
  clearEventModal();
  document.getElementById('eventModal').classList.add('open');
});
document.getElementById('closeEventModal').addEventListener('click', () => {
  document.getElementById('eventModal').classList.remove('open');
});

document.getElementById('saveEventBtn').addEventListener('click', async () => {
  const title = document.getElementById('evTitle').value.trim();
  if(!title){ toast('Title is required', 'err'); return; }

  const mode      = document.getElementById('evDateMode').value;
  const evStart   = document.getElementById('evStart').value;
  const evEnd     = document.getElementById('evEnd').value;
  const evMonth   = document.getElementById('evMonth').value;
  const evYear2   = document.getElementById('evDateYear').value;
  const evYearOnly= document.getElementById('evYearOnly').value;
  const evCustom  = document.getElementById('evCustomDate').value.trim();

  // Validate required fields per mode
  if(mode === 'exact'  && !evStart){ toast('Start date is required for Exact mode', 'err'); return; }
  if(mode === 'month'  && (!evMonth || !evYear2)){ toast('Month and year are required', 'err'); return; }
  if(mode === 'year'   && !evYearOnly){ toast('Year is required', 'err'); return; }
  if(mode === 'custom' && !evCustom){ toast('Custom date text is required', 'err'); return; }

  const tags = document.getElementById('evTags').value.split(',').map(t => t.trim()).filter(Boolean);

  const dateText = buildDateText(
    mode, evStart, evEnd,
    parseInt(evMonth)||0,
    parseInt(evYear2||evYearOnly)||0,
    evCustom
  );

  const data = {
    title,
    dateMode   : mode,
    dateText,
    // Exact fields
    startDate  : mode === 'exact' ? (evStart || null)  : null,
    endDate    : mode === 'exact' ? (evEnd   || null)  : null,
    // Month fields
    dateMonth  : mode === 'month' ? (parseInt(evMonth)||null) : null,
    dateYear   : mode === 'month' ? (parseInt(evYear2)||null) : (mode === 'year' ? (parseInt(evYearOnly)||null) : null),
    // Custom
    customDateText : mode === 'custom' ? evCustom : null,
    location       : document.getElementById('evLocation').value.trim() || null,
    partner        : document.getElementById('evPartner').value.trim()  || null,
    description    : document.getElementById('evDesc').value.trim()     || null,
    tags,
    registerLink   : document.getElementById('evRegLink').value.trim()  || null,
    imageUrl       : document.getElementById('evImg').value.trim()      || null,
    featured       : document.getElementById('evFeatured').checked,
    updatedAt      : firebase.firestore.FieldValue.serverTimestamp()
  };

  const docId = document.getElementById('eventDocId').value;
  const btn   = document.getElementById('saveEventBtn');
  btn.disabled = true; btn.textContent = 'Saving…';
  try{
    if(docId){
      await db.collection('events').doc(docId).update(data);
      toast('Event updated', 'ok');
      await audit('Update Event', `Updated: ${title}`);
    } else {
      data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      await db.collection('events').add(data);
      toast('Event added', 'ok');
      await audit('Add Event', `Added: ${title}`);
    }
    document.getElementById('eventModal').classList.remove('open');
  } catch(e){ toast('Error: ' + e.message, 'err'); }
  btn.disabled = false;
  btn.innerHTML = '<i class="fas fa-save"></i> Save Event';
});

// ── WALL OF FAME ──────────────────────────────
function loadWof(){
  document.getElementById('wofCatFilter').addEventListener('change', renderWof);
  db.collection('walloffame').onSnapshot(snap => {
    window._wofDocs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderWof();
  });
}
function renderWof(){
  const cat   = document.getElementById('wofCatFilter').value;
  const tbody = document.getElementById('wofTbody');
  let docs = (window._wofDocs || []);
  if(cat !== 'all') docs = docs.filter(d => d.category === cat);
  if(!docs.length){
    tbody.innerHTML = '<tr class="empty-row"><td colspan="5">No entries yet.</td></tr>';
    return;
  }
  const catLabels = {
    academic:    '<span class="badge badge-blue">Academic</span>',
    event:       '<span class="badge badge-gold">Event</span>',
    contributor: '<span class="badge badge-green">Contributor</span>',
    community:   '<span class="badge badge-muted">Honour</span>'
  };
  tbody.innerHTML = docs.map(d => `<tr>
    <td><strong>${esc(d.name||'—')}</strong></td>
    <td>${catLabels[d.category]||d.category}</td>
    <td>${esc(d.cgpa||d.prize||'—')}</td>
    <td>${esc(d.course||d.organisation||d.org||'—')}</td>
    <td style="white-space:nowrap;">
      <button class="btn btn-ghost btn-sm edit-wof-btn" data-id="${d.id}"><i class="fas fa-edit"></i></button>
      <button class="btn btn-danger btn-sm del-wof-btn" data-id="${d.id}"><i class="fas fa-trash"></i></button>
    </td>
  </tr>`).join('');
}
document.getElementById('openWofModal').addEventListener('click', () => {
  document.getElementById('wofDocId').value = '';
  document.getElementById('wofModalTitle').textContent = 'Add Wall of Fame Entry';
  ['wofName','wofCgpa','wofCourse','wofDesc','wofPhoto','wofYear'].forEach(
    id => document.getElementById(id).value = ''
  );
  document.getElementById('wofCategory').value = 'academic';
  document.getElementById('wofModal').classList.add('open');
});
document.getElementById('closeWofModal').addEventListener('click', () =>
  document.getElementById('wofModal').classList.remove('open')
);
document.getElementById('saveWofBtn').addEventListener('click', async () => {
  const name = document.getElementById('wofName').value.trim();
  if(!name){ toast('Name/Title is required', 'err'); return; }
  const cgpaRaw = document.getElementById('wofCgpa').value.trim();
  const data = {
    name,
    category     : document.getElementById('wofCategory').value,
    cgpa         : cgpaRaw || null,
    prize        : cgpaRaw || null,
    course       : document.getElementById('wofCourse').value.trim() || null,
    organisation : document.getElementById('wofCourse').value.trim() || null,
    description  : document.getElementById('wofDesc').value.trim()   || null,
    quote        : document.getElementById('wofDesc').value.trim()   || null,
    photo        : document.getElementById('wofPhoto').value.trim()  || null,
    year         : document.getElementById('wofYear').value.trim()   || null,
    updatedAt    : firebase.firestore.FieldValue.serverTimestamp()
  };
  const docId = document.getElementById('wofDocId').value;
  try{
    if(docId){
      await db.collection('walloffame').doc(docId).update(data);
      toast('Entry updated', 'ok');
    } else {
      data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      await db.collection('walloffame').add(data);
      toast('Entry added', 'ok');
      await audit('Add WoF Entry', name);
    }
    document.getElementById('wofModal').classList.remove('open');
  } catch(e){ toast('Error: ' + e.message, 'err'); }
});

// ── FAQs ──────────────────────────────────────
function loadFaqs(){
  db.collection('faqs').orderBy('createdAt','desc').onSnapshot(snap => {
    const tbody = document.getElementById('faqTbody');
    if(snap.empty){ tbody.innerHTML = '<tr class="empty-row"><td colspan="4">No FAQs yet.</td></tr>'; return; }
    tbody.innerHTML = snap.docs.map(doc => {
      const f = doc.data();
      return `<tr>
        <td>${esc(f.question||'')}</td>
        <td>${esc(f.answer||'')}</td>
        <td>${esc(f.askedBy||'Admin')}</td>
        <td><button class="btn btn-danger btn-sm del-faq-btn" data-id="${doc.id}"><i class="fas fa-trash"></i></button></td>
      </tr>`;
    }).join('');
  });
}
document.getElementById('addFaqForm').addEventListener('submit', async e => {
  e.preventDefault();
  const q = document.getElementById('faqQuestion').value.trim();
  const a = document.getElementById('faqAnswer').value.trim();
  if(!q || !a){ toast('Fill both fields', 'err'); return; }
  try{
    await db.collection('faqs').add({
      question: q, answer: a, askedBy: currentUserName,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    e.target.reset(); toast('FAQ added', 'ok'); await audit('Add FAQ', q);
  } catch(err){ toast(err.message, 'err'); }
});

// ── CONTRIBUTIONS ─────────────────────────────
function loadContributions(){
  db.collection('contributions').orderBy('createdAt','desc').onSnapshot(snap => {
    const tbody = document.getElementById('contributionsTbody');
    if(snap.empty){ tbody.innerHTML = '<tr class="empty-row"><td colspan="5">No contributions.</td></tr>'; return; }
    tbody.innerHTML = snap.docs.map(doc => {
      const c = doc.data();
      return `<tr>
        <td>${esc(c.title||'N/A')}</td>
        <td>${esc(c.details||'N/A')}</td>
        <td>${esc(c.name||'N/A')}</td>
        <td>${c.fileURL ? `<a href="${esc(c.fileURL)}" target="_blank" style="color:var(--blue-500);">View</a>` : 'No file'}</td>
        <td style="white-space:nowrap;">
          <button class="btn btn-success btn-sm approve-contrib-btn" data-id="${doc.id}"><i class="fas fa-check"></i></button>
          <button class="btn btn-danger btn-sm del-contrib-btn" data-id="${doc.id}"><i class="fas fa-times"></i></button>
        </td>
      </tr>`;
    }).join('');
  });
}

// ── PROJECTS ──────────────────────────────────
function loadProjects(){
  db.collection('projects').orderBy('createdAt','desc').onSnapshot(snap => {
    const tbody = document.getElementById('projectsTbody');
    if(snap.empty){ tbody.innerHTML = '<tr class="empty-row"><td colspan="5">No projects.</td></tr>'; return; }
    tbody.innerHTML = snap.docs.map(doc => {
      const p = doc.data();
      return `<tr>
        <td>${esc(p.title||'')}</td>
        <td style="max-width:180px;">${esc((p.description||'').slice(0,80))}</td>
        <td>${esc(p.ownerName||'')}</td>
        <td>${(p.requiredSkills||[]).map(s=>`<span class="badge badge-blue">${esc(s)}</span>`).join(' ')}</td>
        <td><button class="btn btn-danger btn-sm del-proj-btn" data-id="${doc.id}"><i class="fas fa-trash"></i></button></td>
      </tr>`;
    }).join('');
  });
}

// ── AUDIT ─────────────────────────────────────
function loadAudit(){
  db.collection('auditLogs').orderBy('timestamp','desc').limit(200).onSnapshot(snap => {
    const tbody = document.getElementById('auditTbody');
    if(snap.empty){ tbody.innerHTML = '<tr class="empty-row"><td colspan="6">No logs.</td></tr>'; return; }
    tbody.innerHTML = snap.docs.map(doc => {
      const l = doc.data();
      return `<tr>
        <td><input type="checkbox" class="audit-cb" data-id="${doc.id}"></td>
        <td style="white-space:nowrap;font-size:.75rem;">${l.timestamp?.toDate ? l.timestamp.toDate().toLocaleString() : ''}</td>
        <td>${esc(l.userName||'')}</td>
        <td>${esc(l.actionType||'')}</td>
        <td style="max-width:200px;font-size:.8rem;">${esc(l.details||'')}</td>
        <td><button class="btn btn-danger btn-sm del-audit-btn" data-id="${doc.id}"><i class="fas fa-trash"></i></button></td>
      </tr>`;
    }).join('');
  });
}
document.getElementById('deleteAllAudit').addEventListener('click', async () => {
  if(!confirm('Delete ALL audit logs?')) return;
  const snap = await db.collection('auditLogs').get();
  const batch = db.batch(); snap.docs.forEach(d => batch.delete(d.ref)); await batch.commit();
  toast('All logs deleted', 'ok');
});
document.getElementById('deleteSelectedAudit').addEventListener('click', async () => {
  const checked = [...document.querySelectorAll('.audit-cb:checked')];
  if(!checked.length){ toast('Nothing selected', 'info'); return; }
  const batch = db.batch();
  checked.forEach(c => batch.delete(db.collection('auditLogs').doc(c.dataset.id)));
  await batch.commit(); toast('Selected deleted', 'ok');
});
document.getElementById('selectAllAudit').addEventListener('change', function(){
  document.querySelectorAll('.audit-cb').forEach(c => c.checked = this.checked);
});

// ── ANNOUNCEMENTS ─────────────────────────────
function loadAnnouncements(){
  db.collection('announcements').orderBy('createdAt','desc').onSnapshot(snap => {
    const tbody = document.getElementById('annTbody');
    if(!tbody) return;
    if(snap.empty){ tbody.innerHTML = '<tr class="empty-row"><td colspan="6">No announcements.</td></tr>'; return; }
    tbody.innerHTML = snap.docs.map(doc => {
      const a = doc.data();
      return `<tr>
        <td><strong>${esc(a.title||'')}</strong></td>
        <td style="max-width:180px;">${esc((a.message||'').slice(0,80))}</td>
        <td><span class="badge badge-blue">${esc(a.type||'info')}</span></td>
        <td>${esc(a.expiry||'—')}</td>
        <td>${a.active
          ? '<span class="badge badge-green">Active</span>'
          : '<span class="badge badge-muted">Off</span>'}</td>
        <td style="white-space:nowrap;">
          <button class="btn btn-ghost btn-sm toggle-ann-btn" data-id="${doc.id}" data-active="${a.active}">
            ${a.active ? 'Deactivate' : 'Activate'}
          </button>
          <button class="btn btn-danger btn-sm del-ann-btn" data-id="${doc.id}"><i class="fas fa-trash"></i></button>
        </td>
      </tr>`;
    }).join('');
  });
}
const annForm = document.getElementById('announcementForm');
if(annForm){
  annForm.addEventListener('submit', async e => {
    e.preventDefault();
    await db.collection('announcements').add({
      title   : document.getElementById('ann-title').value.trim(),
      message : document.getElementById('ann-msg').value.trim(),
      type    : document.getElementById('ann-type').value,
      expiry  : document.getElementById('ann-expiry').value || null,
      active  : document.getElementById('ann-active').checked,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    e.target.reset();
    const actEl = document.getElementById('ann-active');
    if(actEl) actEl.checked = true;
    toast('Announcement published', 'ok');
  });
}

// ── NOTIFICATIONS ─────────────────────────────
const notifForm = document.getElementById('notifForm');
if(notifForm){
  notifForm.addEventListener('submit', async e => {
    e.preventDefault();
    const msg = document.getElementById('notifMsg').value.trim();
    const uid = document.getElementById('notifUid').value.trim();
    if(!msg){ toast('Message required', 'err'); return; }
    try{
      await db.collection('notifications').add({
        to: uid || 'all', message: msg,
        timestamp: firebase.firestore.FieldValue.serverTimestamp()
      });
      e.target.reset(); toast('Notification sent', 'ok');
      await audit('Send Notification', msg.slice(0,60));
    } catch(err){ toast(err.message, 'err'); }
  });
}

// ─────────────────────────────────────────────
// ── MASTER CLICK HANDLER ──────────────────────
// ─────────────────────────────────────────────
document.getElementById('mainContent').addEventListener('click', async e => {
  const btn = e.target.closest('button[class]');
  if(!btn) return;
  const id  = btn.dataset.id || btn.dataset.uid;
  const row = btn.closest('tr');

  // ── Users ──
  if(btn.classList.contains('save-user-btn')){
    const data = {
      name   : row.querySelector('.eu-name').value,
      phone  : row.querySelector('.eu-phone').value,
      course : row.querySelector('.eu-course').value,
      college: row.querySelector('.eu-college').value,
      year   : row.querySelector('.eu-year').value,
      role   : row.querySelector('.eu-role').value
    };
    try{
      await db.collection('users').doc(id).update(data);
      toast('User saved', 'ok');
      await audit('Update User', `${data.name} → ${data.role}`);
    } catch(err){ toast(err.message, 'err'); }
    return;
  }
  if(btn.classList.contains('del-user-btn')){
    if(id === OWNER_UID){ toast('Cannot delete primary admin', 'err'); return; }
    if(!confirm('Delete this user?')) return;
    try{
      await db.collection('users').doc(id).delete();
      toast('User deleted', 'ok');
      await audit('Delete User', id);
    } catch(err){ toast(err.message, 'err'); }
    return;
  }

  // ── Queries ──
  if(btn.classList.contains('save-query-btn')){
    const ans = row.querySelector('.qans').value.trim();
    try{ await db.collection('communityQueries').doc(id).update({ answer: ans }); toast('Answer saved', 'ok'); }
    catch(err){ toast(err.message, 'err'); }
    return;
  }
  if(btn.classList.contains('approve-faq-btn')){
    const qDoc = await db.collection('communityQueries').doc(id).get();
    const q = qDoc.data();
    const ans = q.answer || row.querySelector('.qans').value.trim();
    if(!ans){ toast('Add an answer first', 'err'); return; }
    await db.collection('communityQueries').doc(id).update({ answer: ans });
    await db.collection('faqs').add({
      question : q.query || q.question || '',
      answer   : ans,
      askedBy  : q.name || 'User',
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    toast('Approved as FAQ', 'ok');
    await audit('Approve as FAQ', q.query || q.question || '');
    return;
  }
  if(btn.classList.contains('del-query-btn')){
    if(!confirm('Delete?')) return;
    await db.collection('communityQueries').doc(id).delete();
    toast('Deleted', 'ok');
    return;
  }

  // ── Q&A ──
  if(btn.classList.contains('save-qa-btn')){
    const ans = row.querySelector('.qaans').value.trim();
    try{ await db.collection('qna').doc(id).update({ answer: ans }); toast('Saved', 'ok'); }
    catch(err){ toast(err.message, 'err'); }
    return;
  }
  if(btn.classList.contains('del-qa-btn')){
    if(!confirm('Delete?')) return;
    const replies = await db.collection('qna').doc(id).collection('replies').get();
    const batch = db.batch();
    replies.forEach(d => batch.delete(d.ref));
    batch.delete(db.collection('qna').doc(id));
    await batch.commit(); toast('Deleted', 'ok');
    return;
  }

  // ── Forum ──
  if(btn.classList.contains('forum-approve')){
    await db.collection('posts').doc(id).update({ flagged: false, moderationStatus: 'approved_manually' });
    toast('Approved', 'ok'); return;
  }
  if(btn.classList.contains('forum-flag')){
    await db.collection('posts').doc(id).update({ flagged: true, moderationStatus: 'flagged_manually' });
    toast('Flagged', 'ok'); return;
  }
  if(btn.classList.contains('forum-del')){
    if(!confirm('Delete post?')) return;
    const ref   = db.collection('posts').doc(id);
    const rSnap = await ref.collection('replies').get();
    const batch = db.batch();
    rSnap.forEach(d => batch.delete(d.ref));
    batch.delete(ref); await batch.commit(); toast('Deleted', 'ok');
    return;
  }

  // ── Contact ──
  if(btn.classList.contains('save-inq-btn')){
    const reply = row.querySelector('.ireply').value.trim();
    await db.collection('inquiries').doc(id).update({ reply });
    toast('Reply saved', 'ok'); return;
  }
  if(btn.classList.contains('del-inq-btn')){
    if(!confirm('Delete?')) return;
    await db.collection('inquiries').doc(id).delete();
    toast('Deleted', 'ok'); return;
  }

  // ── Pending Resources ──
  if(btn.classList.contains('approve-res-btn')){
    if(!confirm('Approve resource?')) return;
    btn.disabled = true; btn.textContent = '…';
    try{
      await db.collection('resources').doc(id).update({ status: 'approved' });
      toast('Approved', 'ok'); await audit('Approve Resource', id);
    } catch(err){ toast(err.message, 'err'); btn.disabled = false; btn.textContent = 'Approve'; }
    return;
  }
  if(btn.classList.contains('reject-res-btn')){
    if(!confirm('Reject resource?')) return;
    try{
      await db.collection('resources').doc(id).update({ status: 'rejected' });
      toast('Rejected', 'ok'); await audit('Reject Resource', id);
    } catch(err){ toast(err.message, 'err'); }
    return;
  }

  // ── Approved Resources ──
  if(btn.classList.contains('save-ar-btn')){
    const title = row.querySelector('.ar-title').value.trim();
    const link  = row.querySelector('.ar-link').value.trim();
    await db.collection('resources').doc(id).update({ title, link });
    toast('Updated', 'ok'); return;
  }
  if(btn.classList.contains('del-ar-btn')){
    if(!confirm('Permanently delete?')) return;
    await db.collection('resources').doc(id).delete();
    toast('Deleted', 'ok'); await audit('Delete Resource', id);
    return;
  }

  // ── Events ──
  if(btn.classList.contains('edit-event-btn')){
    const ev = allEventsCache.find(x => x.id === id);
    if(!ev) return;
    clearEventModal();
    document.getElementById('eventDocId').value          = id;
    document.getElementById('eventModalTitle').textContent = 'Edit Event';
    document.getElementById('evTitle').value             = ev.title || '';
    document.getElementById('evLocation').value          = ev.location || '';
    document.getElementById('evPartner').value           = ev.partner || '';
    document.getElementById('evDesc').value              = ev.description || '';
    document.getElementById('evTags').value              = (ev.tags||[]).join(', ');
    document.getElementById('evRegLink').value           = ev.registerLink || '';
    document.getElementById('evImg').value               = ev.imageUrl || '';
    document.getElementById('evFeatured').checked        = !!ev.featured;
    const mode = ev.dateMode || 'exact';
    document.getElementById('evDateMode').value = mode;
    if(mode === 'exact'){
      document.getElementById('evStart').value = ev.startDate || '';
      document.getElementById('evEnd').value   = ev.endDate   || '';
    } else if(mode === 'month'){
      document.getElementById('evMonth').value    = ev.dateMonth || '';
      document.getElementById('evDateYear').value = ev.dateYear  || '';
    } else if(mode === 'year'){
      document.getElementById('evYearOnly').value = ev.dateYear  || '';
    } else if(mode === 'custom'){
      document.getElementById('evCustomDate').value = ev.customDateText || ev.dateText || '';
    }
    syncDateModeUI();
    document.getElementById('eventModal').classList.add('open');
    return;
  }
  if(btn.classList.contains('del-event-btn')){
    if(!confirm('Delete event?')) return;
    await db.collection('events').doc(id).delete();
    toast('Event deleted', 'ok'); await audit('Delete Event', id);
    return;
  }

  // ── Wall of Fame ──
  if(btn.classList.contains('edit-wof-btn')){
    const doc = (window._wofDocs||[]).find(d => d.id === id);
    if(!doc) return;
    document.getElementById('wofDocId').value           = id;
    document.getElementById('wofModalTitle').textContent = 'Edit Entry';
    document.getElementById('wofCategory').value        = doc.category || 'academic';
    document.getElementById('wofName').value            = doc.name || '';
    document.getElementById('wofCgpa').value            = doc.cgpa || doc.prize || '';
    document.getElementById('wofCourse').value          = doc.course || doc.organisation || '';
    document.getElementById('wofDesc').value            = doc.description || doc.quote || '';
    document.getElementById('wofPhoto').value           = doc.photo || '';
    document.getElementById('wofYear').value            = doc.year || '';
    document.getElementById('wofModal').classList.add('open');
    return;
  }
  if(btn.classList.contains('del-wof-btn')){
    if(!confirm('Delete entry?')) return;
    await db.collection('walloffame').doc(id).delete();
    toast('Deleted', 'ok'); return;
  }

  // ── Contributions ──
  if(btn.classList.contains('approve-contrib-btn')){
    const docSnap = await db.collection('contributions').doc(id).get();
    const c = docSnap.data();
    await db.collection('resources').add({
      title       : c.title || 'Contribution',
      link        : c.fileURL || '#',
      type        : 'Contribution',
      uploaderName: c.name || 'N/A',
      status      : 'approved',
      createdAt   : firebase.firestore.FieldValue.serverTimestamp()
    });
    await db.collection('contributions').doc(id).delete();
    toast('Approved', 'ok'); return;
  }
  if(btn.classList.contains('del-contrib-btn')){
    if(!confirm('Reject?')) return;
    await db.collection('contributions').doc(id).delete();
    toast('Rejected', 'ok'); return;
  }

  // ── Projects ──
  if(btn.classList.contains('del-proj-btn')){
    if(!confirm('Delete project?')) return;
    const ref  = db.collection('projects').doc(id);
    const apps = await ref.collection('applications').get();
    const batch = db.batch();
    apps.forEach(d => batch.delete(d.ref));
    batch.delete(ref); await batch.commit(); toast('Deleted', 'ok');
    return;
  }

  // ── Audit ──
  if(btn.classList.contains('del-audit-btn')){
    await db.collection('auditLogs').doc(id).delete();
    toast('Log deleted', 'ok'); return;
  }

  // ── FAQ ──
  if(btn.classList.contains('del-faq-btn')){
    if(!confirm('Delete FAQ?')) return;
    await db.collection('faqs').doc(id).delete();
    toast('Deleted', 'ok'); return;
  }

  // ── Announcements ──
  if(btn.classList.contains('toggle-ann-btn')){
    const isActive = btn.dataset.active === 'true';
    await db.collection('announcements').doc(id).update({ active: !isActive });
    toast(isActive ? 'Deactivated' : 'Activated', 'ok'); return;
  }
  if(btn.classList.contains('del-ann-btn')){
    if(!confirm('Delete announcement?')) return;
    await db.collection('announcements').doc(id).delete();
    toast('Deleted', 'ok'); return;
  }
});