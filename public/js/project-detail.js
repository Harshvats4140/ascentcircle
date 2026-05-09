/* -- Firebase initialized in js/firebase-config.js -- */

/* ── State ── */
let currentUser   = null;
let projectData   = null;
let projectId     = null;
let ownerData     = null;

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

/* ── Share ── */
document.getElementById('shareBtn').addEventListener('click', () => {
  const url = window.location.href;
  if (navigator.share) {
    navigator.share({ title: projectData?.title || 'Project', url });
  } else {
    navigator.clipboard.writeText(url).then(() => showToast('Link copied!', 'success'));
  }
});

/* ── Helpers ── */
function escHtml(s) {
  return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
}
function getProjectId() {
  return new URLSearchParams(window.location.search).get('id');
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
  return d.toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' });
}
function statusClass(s) {
  const m = { 'Recruiting':'status-recruiting','In Progress':'status-inprogress','Completed':'status-completed' };
  return m[s] || 'status-recruiting';
}

/* ── SKILL TAG (in hero — white on dark) ── */
function heroSkillTag(s) {
  return `<span class="skill-tag">${escHtml(s)}</span>`;
}
/* ── SKILL TAG (in card — blue on light) ── */
function cardSkillTag(s) {
  return `<span style="display:inline-flex;align-items:center;padding:.22rem .75rem;border-radius:50px;background:var(--sky);border:1px solid rgba(45,141,217,.2);color:var(--blue);font-size:.72rem;font-weight:700">${escHtml(s)}</span>`;
}

/* ── Load Project ── */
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
  if (!projectId) { showError('No project ID provided.'); return; }

  try {
    const doc = await db.collection('projects').doc(projectId).get();
    if (!doc.exists) { showError('Project not found.'); return; }
    projectData = doc.data();
    renderProject(projectData);
    loadOwner(projectData.ownerId);
    determineApplyState();
  } catch (err) {
    console.error(err);
    showError('Could not load project. Please try again.');
  }
});

function showError(msg) {
  document.getElementById('heroTitle').textContent = msg;
  document.getElementById('heroDesc').textContent = '';
}

/* ── Render Project ── */
function renderProject(p) {
  // Hero
  document.title = `${p.title} | The Ascent Circle`;
  document.getElementById('heroTitle').textContent = p.title;
  document.getElementById('heroDesc').textContent  = p.description;
  document.getElementById('heroPosted').textContent = p.createdAt ? `Posted ${timeAgo(p.createdAt)}` : '';

  const statusEl = document.getElementById('heroStatus');
  statusEl.className = `project-status-badge ${statusClass(p.status)}`;
  statusEl.innerHTML = `<i class="fas fa-circle" style="font-size:.45rem"></i> ${escHtml(p.status || 'Recruiting')}`;

  document.getElementById('heroSkills').innerHTML = (p.requiredSkills || []).map(heroSkillTag).join('');
  document.getElementById('skillsList').innerHTML  = (p.requiredSkills || []).map(cardSkillTag).join('');

  // Info grid
  document.getElementById('infoStatus').textContent  = p.status || 'Recruiting';
  document.getElementById('infoYear').textContent    = p.ownerYear   ? `${p.ownerYear} Year` : '—';
  document.getElementById('infoCourse').textContent  = p.ownerCourse || '—';
  document.getElementById('infoCollege').textContent = p.ownerCollege || '—';
}

/* ── Load Owner ── */
async function loadOwner(ownerId) {
  try {
    const doc = await db.collection('users').doc(ownerId).get();
    if (!doc.exists) return;
    ownerData = doc.data();
    const d = ownerData;

    // Update info grid with owner academic details
    if (d.year)    document.getElementById('infoYear').textContent    = `${d.year} Year`;
    if (d.course)  document.getElementById('infoCourse').textContent  = d.course;
    if (d.college) document.getElementById('infoCollege').textContent = d.college;

    // Avatar initials
    const initials = (d.name || 'U').split(' ').map(w => w[0]).join('').slice(0,2).toUpperCase();
    document.getElementById('ownerAvatar').textContent = initials;
    document.getElementById('ownerName').textContent   = d.name || 'Unknown';
    document.getElementById('ownerMeta').textContent   = [d.course, d.college].filter(Boolean).join(' · ');

    // Contact chips (visible to all logged-in users)
    const contacts = [];
    if (d.email) contacts.push(`<a class="contact-chip" href="mailto:${escHtml(d.email)}"><i class="fas fa-envelope"></i> ${escHtml(d.email)}</a>`);
    if (d.phone) contacts.push(`<a class="contact-chip" href="tel:${escHtml(d.phone)}"><i class="fas fa-phone"></i> ${escHtml(d.phone)}</a>`);
    document.getElementById('ownerContacts').innerHTML = contacts.join('');

    // Social links
    const socials = [];
    if (d.linkedin)  socials.push(`<a class="soc-chip li" href="${escHtml(d.linkedin)}" target="_blank" rel="noopener"><i class="fab fa-linkedin-in"></i> LinkedIn</a>`);
    if (d.github)    socials.push(`<a class="soc-chip gh" href="${escHtml(d.github)}" target="_blank" rel="noopener"><i class="fab fa-github"></i> GitHub</a>`);
    if (d.instagram) {
      const igHref = d.instagram.startsWith('http') ? d.instagram : `https://instagram.com/${d.instagram.replace(/^@/,'')}`;
      socials.push(`<a class="soc-chip ig" href="${escHtml(igHref)}" target="_blank" rel="noopener"><i class="fab fa-instagram"></i> Instagram</a>`);
    }
    document.getElementById('ownerSocials').innerHTML = socials.join('');

  } catch (err) { console.warn('Owner load failed:', err); }
}

/* ── Determine Apply State ── */
async function determineApplyState() {
  const section = document.getElementById('applySection');

  // Owner
  if (currentUser.uid === projectData.ownerId) {
    section.innerHTML = `
      <div class="state-card info" style="animation:fadeUp .5s ease .2s both">
        <i class="fas fa-crown"></i>
        <div class="state-card-body">
          <h4>Your Project</h4>
          <p>You posted this project. <a href="project-responses.html?id=${projectId}" style="color:var(--blue);font-weight:700">View all applications →</a></p>
        </div>
      </div>`;
    return;
  }

  // Check if already applied (by uid as doc ID, from project-additions.js pattern)
  try {
    const appDoc = await db.collection('projects').doc(projectId)
      .collection('applications').doc(currentUser.uid).get();

    if (appDoc.exists) {
      const appData = appDoc.data();
      const statusText = appData.status === 'accepted' ? '🎉 Accepted'
                       : appData.status === 'rejected' ? '❌ Not Selected'
                       : '⏳ Under Review';
      section.innerHTML = `
        <div class="state-card success" style="animation:fadeUp .5s ease .2s both">
          <i class="fas fa-check-circle"></i>
          <div class="state-card-body">
            <h4>Application Submitted</h4>
            <p>Status: <strong>${statusText}</strong>. The owner will reach out via email/phone.</p>
          </div>
        </div>`;
      return;
    }
  } catch {}

  // Also check legacy applications (where('userId', '==', uid))
  try {
    const legacySnap = await db.collection('projects').doc(projectId)
      .collection('applications').where('applicantId', '==', currentUser.uid).get();
    if (!legacySnap.empty) {
      section.innerHTML = `
        <div class="state-card success" style="animation:fadeUp .5s ease .2s both">
          <i class="fas fa-check-circle"></i>
          <div class="state-card-body">
            <h4>Application Submitted</h4>
            <p>You've already applied. The owner will reach out if interested.</p>
          </div>
        </div>`;
      return;
    }
  } catch {}

  // Completed project — no applications
  if (projectData.status === 'Completed') {
    section.innerHTML = `
      <div class="state-card info" style="animation:fadeUp .5s ease .2s both">
        <i class="fas fa-flag-checkered"></i>
        <div class="state-card-body">
          <h4>Project Completed</h4>
          <p>This project is no longer accepting applications.</p>
        </div>
      </div>`;
    return;
  }

  // Show apply form
  renderApplyForm(section);
}

/* ── Render Apply Form ── */
function renderApplyForm(container) {
  container.innerHTML = `
    <div class="card" style="animation-delay:.2s">
      <div class="card-title"><i class="fas fa-paper-plane"></i> Apply to This Project</div>

      <div class="form-group" style="margin-bottom:.6rem">
        <label>Your Role / What You'll Contribute <span class="req" style="color:var(--red)">*</span></label>
        <div class="role-chips" id="roleChips">
          <span class="role-chip" data-val="Frontend Developer">Frontend Dev</span>
          <span class="role-chip" data-val="Backend Developer">Backend Dev</span>
          <span class="role-chip" data-val="Full Stack">Full Stack</span>
          <span class="role-chip" data-val="UI/UX Designer">UI/UX Designer</span>
          <span class="role-chip" data-val="ML Engineer">ML Engineer</span>
          <span class="role-chip" data-val="Mobile Developer">Mobile Dev</span>
          <span class="role-chip" data-val="DevOps">DevOps</span>
          <span class="role-chip" data-val="Other">Other</span>
        </div>
        <div class="input-wrap">
          <i class="fas fa-user-tag fi"></i>
          <input type="text" id="applyRole" placeholder="Or type your role…" maxlength="80">
        </div>
      </div>

      <div class="form-group">
        <label>Why do you want to join? What can you offer? <span class="req" style="color:var(--red)">*</span></label>
        <div class="input-wrap">
          <i class="fas fa-comment fi"></i>
          <textarea id="applyMessage" placeholder="Describe your skills, relevant experience, and what excites you about this project…" maxlength="600" required></textarea>
        </div>
        <div class="char-counter"><span id="msgCount">0</span>/600</div>
      </div>

      <div class="form-group">
        <label>Portfolio / GitHub Link <span style="font-weight:400;text-transform:none;letter-spacing:0;font-size:.7rem;color:var(--muted)">(optional)</span></label>
        <div class="input-wrap">
          <i class="fas fa-link fi"></i>
          <input type="url" id="applyPortfolio" placeholder="https://github.com/you or portfolio link">
        </div>
      </div>

      <div class="form-msg" id="applyMsg"></div>

      <button class="submit-btn" id="applySubmitBtn">
        <i class="fas fa-paper-plane"></i> Submit Application
      </button>

      <p style="font-size:.75rem;color:var(--muted);margin-top:.6rem;text-align:center">
        <i class="fas fa-lock" style="font-size:.7rem"></i>
        Your profile details (name, email, phone) will be shared with the project owner.
      </p>
    </div>`;

  /* Role chip selection */
  let selectedRole = '';
  document.querySelectorAll('.role-chip').forEach(chip => {
    chip.addEventListener('click', function() {
      document.querySelectorAll('.role-chip').forEach(c => c.classList.remove('selected'));
      this.classList.add('selected');
      selectedRole = this.dataset.val;
      const roleInput = document.getElementById('applyRole');
      roleInput.value = selectedRole;
    });
  });

  /* Char counter */
  document.getElementById('applyMessage').addEventListener('input', function() {
    document.getElementById('msgCount').textContent = this.value.length;
  });

  /* Submit */
  document.getElementById('applySubmitBtn').addEventListener('click', async function() {
    const role      = document.getElementById('applyRole').value.trim() || selectedRole;
    const message   = document.getElementById('applyMessage').value.trim();
    const portfolio = document.getElementById('applyPortfolio').value.trim();
    const msgEl     = document.getElementById('applyMsg');

    function showApplyMsg(type, text) {
      msgEl.className = `form-msg show ${type}`;
      msgEl.innerHTML = `<i class="fas ${type==='error'?'fa-exclamation-circle':'fa-check-circle'}"></i><span>${text}</span>`;
    }

    if (!role)    { showApplyMsg('error','Please enter or select your role.'); return; }
    if (!message) { showApplyMsg('error','Please write a message to the owner.'); return; }

    this.disabled = true;
    this.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Submitting…';

    try {
      // Fetch applicant's full profile
      const userDoc = await db.collection('users').doc(currentUser.uid).get();
      const profile = userDoc.exists ? userDoc.data() : {};

      const applicationData = {
        // Applicant identity
        applicantId:    currentUser.uid,
        applicantName:  profile.name  || currentUser.displayName || 'Anonymous',
        applicantEmail: profile.email || currentUser.email || '',
        applicantPhone: profile.phone || '',
        // Academic
        year:    profile.year    || '',
        course:  profile.course  || '',
        college: profile.college || '',
        // Application
        role,
        message,
        portfolio: portfolio || '',
        // Social (bonus info for owner)
        linkedin:  profile.linkedin  || '',
        github:    profile.github    || '',
        instagram: profile.instagram || '',
        // Metadata
        status:    'pending',
        appliedAt: firebase.firestore.FieldValue.serverTimestamp()
      };

      // Use uid as doc ID → prevents duplicate applications at DB level
      await db.collection('projects').doc(projectId)
        .collection('applications').doc(currentUser.uid).set(applicationData);

      // Send notification to owner (idempotent — doc ID prevents duplicates)
      const notifId  = `proj_${projectId}_app_${currentUser.uid}`;
      const notifRef = db.collection('notifications').doc(notifId);
      const notifSnap = await notifRef.get();
      if (!notifSnap.exists) {
        await notifRef.set({
          type:      'project_application',
          to:        projectData.ownerId,
          from:      currentUser.uid,
          fromName:  applicationData.applicantName,
          projectId,
          projectTitle: projectData.title,
          message:   `${applicationData.applicantName} applied for your project "${projectData.title}"`,
          read:      false,
          createdAt: firebase.firestore.FieldValue.serverTimestamp()
        });
      }

      showToast('Application submitted successfully!', 'success');

      // Replace form with success state
      container.innerHTML = `
        <div class="state-card success" style="animation:fadeUp .5s ease both">
          <i class="fas fa-check-circle"></i>
          <div class="state-card-body">
            <h4>Application Sent! 🎉</h4>
            <p>The owner (<strong>${escHtml(ownerData?.name || 'Owner')}</strong>) will review your application and contact you via email or phone.</p>
          </div>
        </div>`;

    } catch (err) {
      if (err.code === 'permission-denied' || err.message?.includes('already')) {
        showApplyMsg('error', 'You have already applied to this project.');
      } else {
        showApplyMsg('error', 'Failed to submit. Please try again.');
        console.error(err);
      }
      this.disabled = false;
      this.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Application';
    }
  });
}

/* ── Responsive: collapse to single col on small screens ── */
function handleResize() {
  const grid = document.getElementById('contentGrid');
  if (window.innerWidth < 700) {
    grid.style.gridTemplateColumns = '1fr';
  } else {
    grid.style.gridTemplateColumns = '1fr 320px';
  }
}
handleResize();
window.addEventListener('resize', handleResize);