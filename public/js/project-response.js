/* ── Firebase initialized in js/firebase-config.js ── */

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
  t.className = type ? `show ${type}` : 'show';
  document.getElementById('toast-msg').textContent = msg;
  document.getElementById('toast-icon').className = `fas ${icons[type] || 'fa-info-circle'}`;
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
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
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
  document.getElementById('pageWrap').innerHTML = `
    <div class="access-denied">
      <i class="fas fa-ban"></i>
      <h3>Access Denied</h3>
      <p>${escHtml(msg)}</p>
      <a href="project.html" style="display:inline-block;margin-top:1rem;color:var(--red);font-weight:700">← Back to Projects</a>
    </div>`;
}

/* ── Render Hero ── */
function renderHero(p) {
  document.title = `${p.title} — Responses | The Ascent Circle`;
  document.getElementById('heroTitle').textContent = p.title;
  document.getElementById('heroDesc').textContent  = p.description || '';
  const statusEl = document.getElementById('heroStatus');
  statusEl.className = `project-status-badge ${statusClass(p.status)}`;
  statusEl.innerHTML = `<i class="fas fa-circle" style="font-size:.4rem"></i> ${escHtml(p.status || 'Recruiting')}`;
  document.getElementById('heroSkills').innerHTML = (p.requiredSkills || [])
    .map(s => `<span class="skill-tag">${escHtml(s)}</span>`).join('');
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
  document.getElementById('heroStatBoxes').innerHTML = `
    <div class="hero-stat-box"><div class="hero-stat-num">${total}</div><div class="hero-stat-label">Applied</div></div>
    <div class="hero-stat-box"><div class="hero-stat-num">${accepted}</div><div class="hero-stat-label">Accepted</div></div>`;
}

/* ── Render App Cards ── */
function renderApps() {
  const grid = document.getElementById('appsGrid');

  let filtered = allApps.filter(a => {
    if (activeFilter !== 'all' && (a.status || 'pending') !== activeFilter) return false;
    if (searchQuery) {
      const hay = `${a.applicantName} ${a.applicantEmail} ${a.applicantPhone} ${a.role} ${a.college} ${a.course}`.toLowerCase();
      if (!hay.includes(searchQuery)) return false;
    }
    return true;
  });

  if (!filtered.length) {
    grid.innerHTML = `
      <div class="empty-state" style="grid-column:1/-1">
        <div class="empty-icon"><i class="fas fa-inbox"></i></div>
        <h3>${activeFilter === 'all' ? 'No applications yet' : `No ${activeFilter} applications`}</h3>
        <p>${activeFilter === 'all' ? 'Share your project to attract collaborators!' : 'Try a different filter.'}</p>
      </div>`;
    return;
  }

  grid.innerHTML = '';
  filtered.forEach((app, idx) => {
    const status   = app.status || 'pending';
    const initials = (app.applicantName || 'U').split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase();
    const msgId    = `msg-${app.id}`;
    const msgShort = app.message && app.message.length > 120 ? app.message.slice(0, 120) + '…' : (app.message || '');
    const msgFull  = app.message || '';

    const card = document.createElement('div');
    card.className = 'app-card';
    card.style.animationDelay = `${idx * 0.05}s`;

    // Contact chips
    let contactsHtml = '';
    if (app.applicantEmail) contactsHtml += `<a class="contact-chip" href="mailto:${escHtml(app.applicantEmail)}"><i class="fas fa-envelope"></i>${escHtml(app.applicantEmail)}</a>`;
    if (app.applicantPhone) contactsHtml += `<a class="contact-chip" href="tel:${escHtml(app.applicantPhone)}"><i class="fas fa-phone"></i>${escHtml(app.applicantPhone)}</a>`;

    // Social chips
    let socialsHtml = '';
    if (app.linkedin)  socialsHtml += `<a class="soc-chip li" href="${escHtml(app.linkedin)}" target="_blank" rel="noopener"><i class="fab fa-linkedin-in"></i>LinkedIn</a>`;
    if (app.github)    socialsHtml += `<a class="soc-chip gh" href="${escHtml(app.github)}" target="_blank" rel="noopener"><i class="fab fa-github"></i>GitHub</a>`;
    if (app.instagram) {
      const igHref = app.instagram.startsWith('http') ? app.instagram : `https://instagram.com/${app.instagram.replace(/^@/,'')}`;
      socialsHtml += `<a class="soc-chip ig" href="${escHtml(igHref)}" target="_blank" rel="noopener"><i class="fab fa-instagram"></i>Instagram</a>`;
    }
    if (app.portfolio) socialsHtml += `<a class="soc-chip" style="background:var(--purple);color:#fff" href="${escHtml(app.portfolio)}" target="_blank" rel="noopener"><i class="fas fa-external-link-alt"></i>Portfolio</a>`;

    // Academic
    let acadHtml = '';
    if (app.year)    acadHtml += `<span class="acad-tag"><i class="fas fa-calendar" style="font-size:.65rem"></i>${escHtml(app.year)} Year</span>`;
    if (app.course)  acadHtml += `<span class="acad-tag"><i class="fas fa-graduation-cap" style="font-size:.65rem"></i>${escHtml(app.course)}</span>`;
    if (app.college) acadHtml += `<span class="acad-tag"><i class="fas fa-university" style="font-size:.65rem"></i>${escHtml(app.college)}</span>`;

    card.innerHTML = `
      <div class="app-card-stripe stripe-${status}"></div>
      <div class="app-card-body">
        <div class="app-card-top">
          <div style="display:flex;align-items:center;gap:.7rem">
            <div class="app-avatar">${initials}</div>
            <div>
              <div class="app-name">${escHtml(app.applicantName || 'Anonymous')}</div>
              <div class="app-role">${escHtml(app.role || 'Applicant')}</div>
            </div>
          </div>
          <span class="app-status-pill pill-${status}">${status.charAt(0).toUpperCase() + status.slice(1)}</span>
        </div>

        ${contactsHtml ? `<div class="contact-row">${contactsHtml}</div>` : ''}
        ${acadHtml     ? `<div class="academic-row">${acadHtml}</div>` : ''}
        ${socialsHtml  ? `<div class="social-row">${socialsHtml}</div>` : ''}

        ${msgFull ? `
          <div class="app-message" id="${msgId}">${escHtml(msgShort)}</div>
          ${msgFull.length > 120 ? `<button class="message-toggle" data-id="${msgId}" data-full="${escHtml(msgFull)}" data-short="${escHtml(msgShort)}">Read more ↓</button>` : ''}
        ` : ''}

        <div class="app-date">${timeAgo(app.appliedAt)}</div>

        <div class="app-actions">
          <button class="action-btn accept-btn" data-action="accept" data-appid="${app.id}" ${status === 'accepted' ? 'disabled' : ''}>
            <i class="fas fa-check"></i> Accept
          </button>
          <button class="action-btn reject-btn" data-action="reject" data-appid="${app.id}" ${status === 'rejected' ? 'disabled' : ''}>
            <i class="fas fa-times"></i> Reject
          </button>
          ${app.applicantEmail ? `<button class="action-btn msg-btn" data-action="email" data-email="${escHtml(app.applicantEmail)}" data-name="${escHtml(app.applicantName || '')}">
            <i class="fas fa-envelope"></i>
          </button>` : ''}
        </div>
      </div>`;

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
    window.location.href = `mailto:${email}?subject=Re: Your application for "${escHtml(projectData?.title || 'our project')}"&body=Hi ${name},

`;
    return;
  }

  /* Accept / Reject */
  if (action === 'accept' || action === 'reject') {
    const status = action === 'accept' ? 'accepted' : 'rejected';
    btn.disabled = true;
    btn.innerHTML = `<i class="fas fa-circle-notch fa-spin"></i>`;

    try {
      const appRef = db.collection('projects').doc(projectId)
        .collection('applications').doc(appid);

      // Fetch app data BEFORE update so we have all applicant details
      const appSnap = await appRef.get();
      if (!appSnap.exists) throw new Error('Application not found');
      const appData = appSnap.data();

      // Guard: don't re-notify if status unchanged
      if (appData.status === status) {
        showToast(`Already ${status}.`, 'warning');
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
        .doc(`proj_${projectId}_${recipientUid}`);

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
        message:      `${emoji} Your application for "${projectData.title}" was ${action_word} by the owner. ${status === 'accepted' ? 'They will contact you soon!' : 'Keep applying — great things ahead!'}`,
        read:         false,
        createdAt:    firebase.firestore.FieldValue.serverTimestamp()
      });

      // 3. Also write to applicant's personal notifications subcollection
      //    (so dashboard notification bell can query by uid easily)
      await db.collection('users').doc(recipientUid)
        .collection('notifications')
        .doc(`proj_${projectId}`)
        .set({
          type:         'application_status',
          projectId,
          projectTitle: projectData.title,
          status,
          emoji,
          title:        status === 'accepted' ? '🎉 Application Accepted!' : '😔 Application Update',
          message:      `${emoji} Your application for "${projectData.title}" was ${action_word}. ${status === 'accepted' ? 'The owner will contact you soon!' : 'Keep applying!'}`,
          ownerName:    projectData.ownerName || currentUser.displayName || 'Owner',
          read:         false,
          createdAt:    firebase.firestore.FieldValue.serverTimestamp()
        });

      // 4. EmailJS notification (REMOVED to stop spam)
      // sendEmailNotification(appData, status);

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
      ? `🎉 Great news! Your application for "${projectData.title}" was accepted`
      : `Update on your application for "${projectData.title}"`;
    const body = status === 'accepted'
      ? `Hi ${appData.applicantName || 'there'},

Congratulations! The project owner has accepted your application for "${projectData.title}".

They will reach out to you shortly via email or phone to discuss next steps.

Keep up the great work!

— The Ascent Circle`
      : `Hi ${appData.applicantName || 'there'},

Thank you for applying to "${projectData.title}". After careful review, the owner has decided to move forward with other candidates at this time.

Don't be discouraged — there are many more projects to explore on The Ascent Circle!

— The Ascent Circle`;

    await emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, {
      form_type:    `Project Application ${status.toUpperCase()}`,
      sender_name:  appData.applicantName || 'Applicant',
      sender_email: appData.applicantEmail,
      sender_phone: appData.applicantPhone || 'N/A',
      message:      `Subject: ${subject}

${body}`,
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
  const csv = [cols, ...rows].map(r => r.map(v => `"${v}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `${(projectData?.title || 'project').replace(/\s+/g,'-')}-applications.csv`;
  a.click();
  showToast('CSV exported!', 'success');
});