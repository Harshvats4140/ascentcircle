/* ── Loader ── */
window.addEventListener('load', () => {
    setTimeout(() => {
        const loader = document.getElementById('page-loader');
        if (loader) loader.classList.add('hide');
        document.body.classList.add('loaded');
    }, 600);
});

// Fallback: ensure body shows if load already fired
if (document.readyState === 'complete') {
    document.body.classList.add('loaded');
    const loader = document.getElementById('page-loader');
    if (loader) loader.classList.add('hide');
}

// Firebase is initialized in js/firebase-config.js

const groupLinks = {
  "1": "https://chat.whatsapp.com/CtgnWmzpABaHDKkWrR8CIO",
  "2": "https://chat.whatsapp.com/B9eet8ny0nU0Hj15z9FtpI",
  "3": "https://chat.whatsapp.com/B9eet8ny0nU0Hj15z9FtpI",
  "4": "https://chat.whatsapp.com/B9eet8ny0nU0Hj15z9FtpI",
  "other": "https://chat.whatsapp.com/G7riibhO9XS4KzJTbm1m0O"
};

/* ── THEME ─────────────────────────────── */
const htmlEl = document.documentElement;
const themeIcon = document.getElementById('themeIcon');
function applyTheme(t) {
  htmlEl.setAttribute('data-theme', t);
  localStorage.setItem('ac-theme', t);
  themeIcon.className = t === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}
applyTheme(localStorage.getItem('ac-theme') || 'dark');
document.getElementById('themeToggle').addEventListener('click', () =>
  applyTheme(htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'));

/* ── PANE SWITCHING ─────────────────────── */
const paneMap = {
  overview: 'pane-overview',
  analytics: 'pane-analytics',
  qna: 'pane-qna',
  contribution: 'pane-contribution',
  'queries-history': 'pane-queries-history',
  'gpa-calculator': 'pane-gpa-calculator',
  settings: 'pane-settings',
  'other-services': 'pane-other-services'
};
const titleMap = {
  overview: 'Overview',
  analytics: 'My Analytics',
  qna: 'Q&A Board',
  contribution: 'My Contribution',
  'queries-history': 'Queries History',
  'gpa-calculator': 'GPA Calculator',
  settings: 'Account Settings',
  'other-services': 'Other Services'
};

function switchPane(target) {
  document.querySelectorAll('.dash-pane').forEach(p => p.classList.remove('active'));
  document.querySelectorAll('.sidebar-link[data-target]').forEach(l => l.classList.remove('active'));
  const pane = document.getElementById(paneMap[target]);
  if (pane) pane.classList.add('active');
  const link = document.querySelector(`.sidebar-link[data-target="${target}"]`);
  if (link) link.classList.add('active');
  document.getElementById('topbar-title').textContent = titleMap[target] || target;
  if (window.innerWidth <= 768) {
    document.getElementById('sidebar').classList.remove('open');
    document.getElementById('sidebarOverlay').classList.remove('open');
  }
}
document.querySelectorAll('.sidebar-link[data-target]').forEach(l =>
  l.addEventListener('click', () => switchPane(l.getAttribute('data-target'))));

/* ── SIDEBAR MOBILE ─────────────────────── */
const sidebar = document.getElementById('sidebar');
const sidebarOverlay = document.getElementById('sidebarOverlay');
document.getElementById('menuToggle').addEventListener('click', () => {
  sidebar.classList.toggle('open');
  sidebarOverlay.classList.toggle('open');
});
sidebarOverlay.addEventListener('click', () => {
  sidebar.classList.remove('open');
  sidebarOverlay.classList.remove('open');
});

/* ── NOTIFICATIONS ──────────────────────── */
const notifPanel = document.getElementById('notifPanel');
const notifOverlay = document.getElementById('notifOverlay');
let notifUnsub = null;

document.getElementById('notifBell').addEventListener('click', () => {
  notifPanel.classList.add('open');
  notifOverlay.classList.add('open');
  if (auth.currentUser && !notifUnsub) notifUnsub = listenNotifications(auth.currentUser.uid);
});
['notifClose', 'notifOverlay'].forEach(id => document.getElementById(id).addEventListener('click', () => {
  notifPanel.classList.remove('open');
  notifOverlay.classList.remove('open');
}));

function listenNotifications(uid) {
  return db.collection('notifications').where('to', 'in', [uid, 'all'])
    .orderBy('timestamp', 'desc').limit(20).onSnapshot(snap => {
      const list = document.getElementById('notification-list');
      const dot = document.getElementById('notifDot');
      list.innerHTML = '';
      if (snap.empty) {
        list.innerHTML = '<li class="notif-empty">No notifications yet</li>';
        dot.classList.remove('visible');
        return;
      }
      dot.classList.add('visible');
      snap.forEach(doc => {
        const n = doc.data();
        const li = document.createElement('li');
        li.className = 'notif-item';
        li.innerHTML = `
            <div class="notif-icon"><i class="fas fa-bell"></i></div>
            <div style="flex:1;">
              <div class="notif-text">${n.message || ''}</div>
              <div class="notif-time">${n.timestamp?.toDate ? n.timestamp.toDate().toLocaleString() : ''}</div>
            </div>
            <button class="notif-del" data-id="${doc.id}" title="Delete"><i class="fas fa-times"></i></button>`;
        list.appendChild(li);
      });
    });
}
document.getElementById('notification-list').addEventListener('click', async e => {
  const btn = e.target.closest('.notif-del');
  if (btn) await db.collection('notifications').doc(btn.getAttribute('data-id')).delete();
});

/* Auth gate is handled by js/auth-guard.js */
auth.onAuthStateChanged(async user => {
  if (!user) return;
  
  currentUserId = user.uid;
  document.getElementById('sidebar-user-name').textContent = user.displayName || 'Member';
  document.getElementById('welcome-message').textContent = `Welcome back, ${user.displayName || 'Member'}`;
  
  const fb = document.getElementById('user-avatar-fb');
  if (fb) fb.textContent = (user.displayName || 'M').charAt(0).toUpperCase();

  // Disable email field for Google users
  const isGoogleUser = user.providerData.some(p => p.providerId === 'google.com');
  const emailInput = document.getElementById('setting-email');
  if (isGoogleUser && emailInput) {
      emailInput.disabled = true;
      emailInput.title = "Google account emails cannot be changed here.";
      emailInput.style.opacity = "0.7";
      emailInput.style.cursor = "not-allowed";
  }
  
  fetchUserProfile(user.uid);
  listenLeaderboard();
  loadAnalytics(user.uid);
  loadQnA();
  loadUserQueries(user.uid);
  setupProjectNotifications();
});

function fetchUserProfile(uid) {
  db.collection('users').doc(uid).onSnapshot(doc => {
    const data = doc.data();
    if (!data) return;
    const name = data.name || 'Member';
    document.getElementById('sidebar-user-name').textContent = name;
    document.getElementById('welcome-message').textContent = `Welcome back, ${name}`;
    const fb = document.getElementById('user-avatar-fb');
    const avatarImg = document.getElementById('user-avatar');
    // Prioritise gender-based default if the avatarURL is one of our generic ones
    const isDefaultAvatar = data.avatarURL && (
      data.avatarURL.includes('male-avatar.png') ||
      data.avatarURL.includes('female-avatar.png') ||
      data.avatarURL.includes('avatar.jpg') ||
      data.avatarURL.includes('ascentcirclelogo.png')
    );

    const userGender = (data.gender || '').toLowerCase();

    if (data.avatarURL && !isDefaultAvatar) {
      if (avatarImg) {
        avatarImg.src = data.avatarURL;
        avatarImg.style.display = 'block';
      }
      if (fb) fb.style.display = 'none';
    } else if (userGender) {
      if (avatarImg) {
        // FORCE update if gender is female but src is male (or vice versa)
        const currentSrc = (avatarImg.src || '').toLowerCase();
        const needsFemale = userGender === 'female' && (currentSrc.includes('male') || currentSrc.includes('avatar.jpg') || currentSrc.includes('logo'));
        const needsMale   = userGender === 'male'   && (currentSrc.includes('female') || currentSrc.includes('avatar.jpg') || currentSrc.includes('logo'));
        
        if (needsFemale) avatarImg.src = 'assets/images/female-avatar.png';
        else if (needsMale) avatarImg.src = 'assets/images/male-avatar.png';
        else if (!avatarImg.src || avatarImg.src.includes('avatar.jpg')) {
           avatarImg.src = userGender === 'female' ? 'assets/images/female-avatar.png' : 'assets/images/male-avatar.png';
        }
        avatarImg.style.display = 'block';
      }
      if (fb) fb.style.display = 'none';
    } else if (data.avatarURL) {
      // Fallback for avatarURL if gender is missing
      if (avatarImg) {
        avatarImg.src = data.avatarURL;
        avatarImg.style.display = 'block';
      }
      if (fb) fb.style.display = 'none';
    } else {
      if (fb) {
        fb.textContent = name.charAt(0).toUpperCase();
        fb.style.display = 'flex';
      }
      if (avatarImg) avatarImg.style.display = 'none';
    }

    const roleBadge = document.getElementById('sidebar-user-role');
    const role = data.role || 'user';
    roleBadge.textContent = role.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    roleBadge.className = `role-badge role-${role}`;

    // Force an immediate sync check
    if (userGender === 'female' && (avatarImg.src.includes('male') || avatarImg.src.includes('avatar.jpg'))) {
      avatarImg.src = 'assets/images/female-avatar.png';
    }
    roleBadge.onclick = () => {
      if (role === 'admin') window.location.href = 'admin.html';
      else if (role === 'team') window.location.href = 'ascent.html';
      else window.location.href = 'index.html';
    };

    if (data.year && data.college) updateWhatsAppGroup(data.year, data.college);
    document.getElementById('setting-email').value = data.email || '';
    document.getElementById('setting-phone').value = data.phone || '';
    document.getElementById('setting-course').value = data.course || '';
    document.getElementById('setting-gender').value = data.gender || 'male';

    document.getElementById('info-name').textContent = data.name || '—';
    document.getElementById('info-email').textContent = data.email || '—';
    document.getElementById('info-phone').textContent = data.phone || '—';
    document.getElementById('info-course').textContent = data.course || '—';
    document.getElementById('info-college').textContent = data.college || '—';
    document.getElementById('info-year').textContent = data.year ? `${data.year}${['st', 'nd', 'rd', 'th'][data.year - 1] || 'th'} Year` : '—';
    document.getElementById('info-bio').textContent = data.bio || '—';
    document.getElementById('info-gender').textContent = data.gender || '—';



    // Populate Settings Fields
    if (document.getElementById('setting-bio')) document.getElementById('setting-bio').value = data.bio || '';
    if (document.getElementById('setting-college')) {
      const college = data.college || 'Chandigarh University';
      const isPredefined = ['Chandigarh University'].includes(college);
      document.getElementById('setting-college').value = isPredefined ? college : 'Other';
      if (!isPredefined) {
        document.getElementById('setting-other-college').value = college;
        document.getElementById('setting-other-college-wrap').style.display = 'block';
      } else {
        document.getElementById('setting-other-college-wrap').style.display = 'none';
      }
    }
    if (document.getElementById('setting-year')) document.getElementById('setting-year').value = data.year || '1';
  });
}

function updateWhatsAppGroup(year, college) {
  const suffix = ['st', 'nd', 'rd', 'th'][year - 1] || 'th';
  document.getElementById('whatsapp-group-title').textContent = college === 'Chandigarh University'
    ? `${year}${suffix} Year WhatsApp Group` : 'Join Our Community Group';
  document.getElementById('whatsapp-group-link').href = college === 'Chandigarh University'
    ? (groupLinks[year] || '#') : groupLinks.other;
}

function listenLeaderboard() {
  db.collection('users').orderBy('activeness', 'desc').limit(5).onSnapshot(snap => {
    const list = document.getElementById('leaderboard-list');
    list.innerHTML = '';
    const medals = ['🥇', '🥈', '🥉', '4️⃣', '5️⃣'];
    let rank = 0;
    snap.forEach(doc => {
      const u = doc.data();
      const li = document.createElement('li');
      li.className = 'lb-item';
      li.innerHTML = `
          <span class="lb-rank">${medals[rank] || rank + 1}</span>
          <span class="lb-name">${u.name || 'User'}</span>
          <span class="lb-pts">${u.activeness || 0} pts</span>
          ${rank < 3 ? '<span class="lb-wof">Wall of Fame</span>' : ''}`;
      list.appendChild(li);
      rank++;
    });
  });
}

function loadAnalytics(uid) {
  db.collection('users').doc(uid).onSnapshot(doc => {
    const d = doc.data() || {};
    document.getElementById('analytics-contributions').textContent = d.contributions || 0;
    document.getElementById('analytics-questions').textContent = d.questionsAsked || 0;
    document.getElementById('analytics-answers').textContent = d.answersGiven || 0;
    document.getElementById('analytics-activeness').textContent = d.activeness || 0;
    document.getElementById('ov-contributions').textContent = d.contributions || 0;
    document.getElementById('ov-questions').textContent = d.questionsAsked || 0;
    document.getElementById('ov-answers').textContent = d.answersGiven || 0;
    document.getElementById('ov-activeness').textContent = d.activeness || 0;
  });
}

/* ── Q&A ────────────────────────────────── */
function loadQnA() {
  db.collection('qna').orderBy('createdAt', 'desc').limit(15).onSnapshot(snap => {
    const list = document.getElementById('qna-list');
    list.innerHTML = '';
    snap.forEach(doc => {
      const item = doc.data();
      const qid = doc.id;
      const canDel = auth.currentUser && item.userId === auth.currentUser.uid;
      const li = document.createElement('li');
      li.className = 'qna-item';
      li.innerHTML = `
          <div class="qna-question">
            <span>Q: ${item.question}</span>
            ${canDel ? `<button class="delete-btn qna-delete-btn" data-qid="${qid}"><i class="fas fa-trash"></i></button>` : ''}
          </div>
          <div class="qna-meta">${item.user || 'User'} · ${item.createdAt?.toDate ? item.createdAt.toDate().toLocaleString() : ''}</div>
          <ul class="reply-list" id="reply-${qid}"></ul>
          <form class="reply-form" data-id="${qid}">
            <input type="text" placeholder="Reply…" required>
            <button type="submit"><i class="fas fa-reply"></i></button>
          </form>`;
      list.appendChild(li);
      loadReplies(qid);
    });
  });
}

function loadReplies(qid) {
  db.collection('qna').doc(qid).collection('replies').orderBy('createdAt').onSnapshot(snap => {
    const ul = document.getElementById(`reply-${qid}`);
    if (!ul) return;
    ul.innerHTML = '';
    snap.forEach(docR => {
      const r = docR.data();
      const rid = docR.id;
      const canDel = auth.currentUser && r.userId === auth.currentUser.uid;
      const li = document.createElement('li');
      li.innerHTML = `<span style="color:var(--green);font-weight:700;">${r.user || 'User'}:</span> ${r.text}
          ${canDel ? `<button class="delete-btn reply-delete-btn" data-qid="${qid}" data-rid="${rid}"><i class="fas fa-trash"></i></button>` : ''}`;
      ul.appendChild(li);
    });
  });
}

document.getElementById('qna-form').addEventListener('submit', e => {
  e.preventDefault();
  const q = document.getElementById('qna-question').value.trim();
  if (!q) return;
  const user = auth.currentUser;
  db.collection('qna').add({
    question: q,
    user: user?.displayName || 'Anonymous',
    userId: user?.uid || '',
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  });
  db.collection('users').doc(user.uid).update({
    questionsAsked: firebase.firestore.FieldValue.increment(1),
    activeness: firebase.firestore.FieldValue.increment(2)
  });
  e.target.reset();
});

document.getElementById('qna-list').addEventListener('submit', async e => {
  if (!e.target.classList.contains('reply-form')) return;
  e.preventDefault();
  const qid = e.target.getAttribute('data-id');
  const input = e.target.querySelector('input');
  const reply = input.value.trim();
  if (!reply) return;
  const user = auth.currentUser;
  const qDoc = await db.collection('qna').doc(qid).get();
  const question = qDoc.data();
  await db.collection('qna').doc(qid).collection('replies').add({
    user: user?.displayName || 'Anonymous',
    userId: user?.uid || '',
    text: reply,
    createdAt: firebase.firestore.FieldValue.serverTimestamp()
  });
  if (question.userId && question.userId !== user.uid) {
    db.collection('notifications').add({
      to: question.userId,
      message: `${user.displayName || 'Someone'} replied to your question`,
      timestamp: firebase.firestore.FieldValue.serverTimestamp()
    });
  }
  db.collection('users').doc(user.uid).update({
    answersGiven: firebase.firestore.FieldValue.increment(1),
    activeness: firebase.firestore.FieldValue.increment(3)
  });
  input.value = '';
});

document.getElementById('qna-list').addEventListener('click', async e => {
  if (e.target.closest('.qna-delete-btn')) {
    const qid = e.target.closest('.qna-delete-btn').getAttribute('data-qid');
    if (!confirm('Delete this question and all replies?')) return;
    const replies = await db.collection('qna').doc(qid).collection('replies').get();
    const batch = db.batch();
    replies.forEach(d => batch.delete(d.ref));
    await batch.commit();
    await db.collection('qna').doc(qid).delete();
  }
  if (e.target.closest('.reply-delete-btn')) {
    const btn = e.target.closest('.reply-delete-btn');
    if (!confirm('Delete this reply?')) return;
    await db.collection('qna').doc(btn.getAttribute('data-qid')).collection('replies').doc(btn.getAttribute('data-rid')).delete();
  }
});

/* ── CONTRIBUTION ───────────────────────── */
document.getElementById('contribution-form').addEventListener('submit', async e => {
  e.preventDefault();
  const name = document.getElementById('contributor-name').value.trim();
  const phone = document.getElementById('contributor-phone').value.trim();
  const details = document.getElementById('contribution-details').value.trim();
  const status = document.getElementById('contribution-status');
  try {
    await db.collection('contributions').add({
      name,
      phone,
      details,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    status.textContent = 'Thank you! Our team will contact you soon.';
    status.className = 'form-message success';
    e.target.reset();
  } catch (err) {
    status.textContent = 'Error: ' + err.message;
    status.className = 'form-message error';
  }
});

/* ── SETTINGS ───────────────────────────── */
document.getElementById('info-update-form').addEventListener('submit', async e => {
  e.preventDefault();
  const user = auth.currentUser;
  const email = document.getElementById('setting-email').value?.trim();
  const phone = document.getElementById('setting-phone').value?.trim();
  const course = document.getElementById('setting-course').value;
  const gender = document.getElementById('setting-gender').value;
  const status = document.getElementById('profile-status');
  
  const isGoogleUser = user.providerData.some(p => p.providerId === 'google.com');

  try {
    if (user.email !== email && !isGoogleUser) {
      // Use the modern verifyBeforeUpdateEmail if available (Compat SDK may support it)
      if (user.verifyBeforeUpdateEmail) {
        await user.verifyBeforeUpdateEmail(email);
        status.innerHTML = 'A verification link has been sent to <strong>' + email + '</strong>. Please verify it to complete the change.';
      } else {
        await user.updateEmail(email);
        await user.sendEmailVerification();
        status.innerHTML = 'Email updated! <strong>Please verify the new email</strong> before your next login.';
      }
      status.className = 'form-message info';
    } else {
      status.textContent = 'Profile updated successfully!';
      status.className = 'form-message success';
    }
    
    const updateData = { 
      email, 
      phone, 
      course,
      gender,
      emailVerified: user.email === email ? user.emailVerified : false 
    };

    await db.collection('users').doc(user.uid).update(updateData);
  } catch (err) {
    if (err.code === 'auth/requires-recent-login') {
       status.textContent = 'For security, please log out and back in before changing your email.';
    } else {
       status.textContent = err.message;
    }
    status.className = 'form-message error';
  }
});

// Toggle Other College input
const settingCollege = document.getElementById('setting-college');
if (settingCollege) {
  settingCollege.addEventListener('change', (e) => {
    document.getElementById('setting-other-college-wrap').style.display = e.target.value === 'Other' ? 'block' : 'none';
  });
}



// Profile Details Form Submission
const profileDetailsForm = document.getElementById('profile-details-form');
if (profileDetailsForm) {
  profileDetailsForm.addEventListener('submit', async e => {
    e.preventDefault();
    const user = auth.currentUser;
    const bio = document.getElementById('setting-bio').value?.trim();
    const collegeSelect = document.getElementById('setting-college').value;
    const otherCollege = document.getElementById('setting-other-college').value?.trim();
    const year = document.getElementById('setting-year').value;
    const status = document.getElementById('details-status');

    const college = collegeSelect === 'Other' ? otherCollege : collegeSelect;

    try {
      await db.collection('users').doc(user.uid).update({ bio, college, year });
      status.textContent = 'Profile details updated!';
      status.className = 'form-message success';
      // Sync the display card
      document.getElementById('info-college').textContent = college || '—';
      document.getElementById('info-bio').textContent = bio || '—';
      const yearSuffix = ['st', 'nd', 'rd', 'th'][year - 1] || 'th';
      document.getElementById('info-year').textContent = `${year}${yearSuffix} Year`;
    } catch (err) {
      status.textContent = err.message;
      status.className = 'form-message error';
    }
  });
}

/* ── LOGOUT ─────────────────────────────── */
document.getElementById('logout-btn').addEventListener('click', () =>
  auth.signOut().then(() => window.location.href = 'login.html'));

/* ── QUERIES HISTORY ────────────────────── */
function loadUserQueries(uid) {
  const qnaEl = document.getElementById('qna-queries-history-list');
  db.collection('qna').where('userId', '==', uid).orderBy('createdAt', 'desc').limit(10).onSnapshot(snap => {
    if (snap.empty) {
      qnaEl.innerHTML = '<p>No Q&A queries yet.</p>';
      return;
    }
    qnaEl.innerHTML = '';
    snap.forEach(doc => {
      const q = doc.data();
      const div = document.createElement('div');
      div.className = 'query-h-item';
      div.innerHTML = `
          <div class="query-h-q">Q: ${q.question || '—'}</div>
          <div class="query-h-ts">${q.createdAt?.toDate ? q.createdAt.toDate().toLocaleString() : ''}</div>
          ${q.answer ? `<div class="query-h-reply"><i class="fas fa-check-circle"></i> ${q.answer}</div>`
          : '<div class="query-h-pending"><i class="fas fa-clock"></i> Awaiting reply</div>'}`;
      qnaEl.appendChild(div);
    });
  });

  const commEl = document.getElementById('community-queries-history-list');
  db.collection('communityQueries').where('userId', '==', uid).onSnapshot(snap => {
    if (snap.empty) {
      commEl.innerHTML = '<p>No community queries yet.</p>';
      return;
    }
    commEl.innerHTML = '';
    
    // Sort in JS to avoid index requirement
    const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    docs.sort((a, b) => {
      const ta = a.createdAt?.toDate ? a.createdAt.toDate() : 0;
      const tb = b.createdAt?.toDate ? b.createdAt.toDate() : 0;
      return tb - ta;
    });

    docs.forEach(q => {
      const div = document.createElement('div');
      div.className = 'query-h-item';
      div.innerHTML = `
          <div class="query-h-q">Q: ${q.query || q.question || '—'}</div>
          <div class="query-h-ts">${q.createdAt?.toDate ? q.createdAt.toDate().toLocaleString() : ''}</div>
          ${q.answer ? `<div class="query-h-reply"><i class="fas fa-check-circle"></i> ${q.answer}</div>`
          : '<div class="query-h-pending"><i class="fas fa-clock"></i> Awaiting admin reply</div>'}`;
      commEl.appendChild(div);
    });
  }, err => {
    console.error("Community Queries Error:", err);
    commEl.innerHTML = `<p style="color:var(--red);">Error loading queries: ${err.message || 'Check console'}</p>`;
  });
}

/* ── PROJECT NOTIFICATIONS ──────────────── */
function setupProjectNotifications() {
  db.collection('projects').where('ownerId', '==', currentUserId).onSnapshot(pSnap => {
    pSnap.forEach(pDoc => {
      db.collection('projects').doc(pDoc.id).collection('applications').onSnapshot(aSnap => {
        aSnap.docChanges().forEach(change => {
          if (change.type === 'added') {
            const app = change.doc.data();
            db.collection('notifications').add({
              to: currentUserId,
              message: `New application for "${pDoc.data().title}" from ${app.userName || 'a user'}`,
              timestamp: firebase.firestore.FieldValue.serverTimestamp()
            });
          }
        });
      });
    });
  });
}

/* ── GPA CALCULATOR ────────────────────── */
function initGPACalculator() {
  const sgpaTbody = document.getElementById('sgpa-tbody');
  const cgpaTbody = document.getElementById('cgpa-tbody');
  const sgpaRes = document.getElementById('sgpa-result');
  const cgpaRes = document.getElementById('cgpa-result');

  // Tab Switching
  document.querySelectorAll('.gpa-tab-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.gpa-tab-btn').forEach(b => b.classList.remove('active'));
      document.querySelectorAll('.gpa-tab-content').forEach(c => c.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`tab-${btn.getAttribute('data-tab')}`).classList.add('active');
    });
  });

  // SGPA Logic
  function calcSGPA() {
    let totalPoints = 0;
    let totalCredits = 0;
    sgpaTbody.querySelectorAll('tr').forEach(tr => {
      const creditsInput = tr.querySelector('.credit-input');
      const gradeInput = tr.querySelector('.grade-input');
      if (creditsInput && gradeInput) {
        const credits = parseFloat(creditsInput.value) || 0;
        const grade = parseFloat(gradeInput.value) || 0;
        if (credits > 0) {
          totalPoints += (credits * grade);
          totalCredits += credits;
        }
      }
    });
    const res = totalCredits > 0 ? (totalPoints / totalCredits).toFixed(2) : "0.00";
    sgpaRes.textContent = res;
  }

  document.getElementById('add-course-btn').addEventListener('click', () => {
    const tr = document.createElement('tr');
    tr.innerHTML = `
        <td><input type="text" placeholder="e.g. Course Name" class="gpa-input"></td>
        <td><input type="number" placeholder="Credits" class="gpa-input credit-input" min="0" step="0.5"></td>
        <td>
          <select class="gpa-input grade-input">
            <option value="10">A+ (Outstanding) - 10</option>
            <option value="9">A (Excellent) - 9</option>
            <option value="8">B+ (Very Good) - 8</option>
            <option value="7">B (Good) - 7</option>
            <option value="6">C+ (Above Average) - 6</option>
            <option value="5">C (Average) - 5</option>
            <option value="4">P (Pass) - 4</option>
            <option value="0">F (Fail) - 0</option>
          </select>
        </td>
        <td><button class="gpa-del-btn"><i class="fas fa-times"></i></button></td>`;
    sgpaTbody.appendChild(tr);
  });

  sgpaTbody.addEventListener('input', calcSGPA);
  sgpaTbody.addEventListener('click', e => {
    if (e.target.closest('.gpa-del-btn')) {
      e.target.closest('tr').remove();
      calcSGPA();
    }
  });

  // CGPA Logic
  function calcCGPA() {
    let totalSGPAPoints = 0;
    let totalCredits = 0;
    cgpaTbody.querySelectorAll('tr').forEach(tr => {
      const creditsInput = tr.querySelector('.cgpa-credit-input');
      const sgpaInput = tr.querySelector('.cgpa-sgpa-input');
      if (creditsInput && sgpaInput) {
        const credits = parseFloat(creditsInput.value) || 0;
        const sgpa = parseFloat(sgpaInput.value) || 0;
        if (credits > 0 && sgpa > 0) {
          totalSGPAPoints += (credits * sgpa);
          totalCredits += credits;
        }
      }
    });
    const res = totalCredits > 0 ? (totalSGPAPoints / totalCredits).toFixed(2) : "0.00";
    cgpaRes.textContent = res;
  }

  document.getElementById('add-semester-btn').addEventListener('click', () => {
    const semNum = cgpaTbody.querySelectorAll('tr').length + 1;
    const tr = document.createElement('tr');
    tr.innerHTML = `
        <td><div class="sem-label">Semester ${semNum}</div></td>
        <td><input type="number" placeholder="Total Credits" class="gpa-input cgpa-credit-input" min="0" step="0.5"></td>
        <td><input type="number" placeholder="SGPA" class="gpa-input cgpa-sgpa-input" min="0" max="10" step="0.01"></td>
        <td><button class="gpa-del-btn"><i class="fas fa-times"></i></button></td>`;
    cgpaTbody.appendChild(tr);
  });

  cgpaTbody.addEventListener('input', calcCGPA);
  cgpaTbody.addEventListener('click', e => {
    if (e.target.closest('.gpa-del-btn')) {
      e.target.closest('tr').remove();
      // re-index semesters
      cgpaTbody.querySelectorAll('tr').forEach((tr, i) => {
        const label = tr.querySelector('.sem-label');
        if (label) label.textContent = `Semester ${i + 1}`;
      });
      calcCGPA();
    }
  });
}
initGPACalculator();
