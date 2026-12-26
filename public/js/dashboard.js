/* ── Custom Confirm Modal ── */
function customConfirm(message, okLabel) {
  return new Promise(resolve => {
    const overlay = document.getElementById('custom-confirm-overlay');
    const msgEl = document.getElementById('custom-confirm-msg');
    const okBtn = document.getElementById('custom-confirm-ok');
    const cancelBtn = document.getElementById('custom-confirm-cancel');
    if (!overlay) { resolve(window.confirm(message)); return; }
    msgEl.textContent = message;
    okBtn.textContent = okLabel || 'Delete';
    overlay.style.display = 'flex';
    const cleanup = () => { overlay.style.display = 'none'; };
    const onOk = () => { cleanup(); resolve(true); okBtn.removeEventListener('click', onOk); cancelBtn.removeEventListener('click', onCancel); };
    const onCancel = () => { cleanup(); resolve(false); okBtn.removeEventListener('click', onOk); cancelBtn.removeEventListener('click', onCancel); };
    okBtn.addEventListener('click', onOk);
    cancelBtn.addEventListener('click', onCancel);
  });
}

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
  "1": "https://chat.whatsapp.com/Ck1894GvZwOC8Me1RL0LYm?s=cl&p=a&ilr=0",
  "2": "https://chat.whatsapp.com/D5L62GvlDzvCPmViUgct6k",
  "3": "https://chat.whatsapp.com/HRoCeTatHH05ufHoFbmDJ1",
  "4": "https://chat.whatsapp.com/HRoCeTatHH05ufHoFbmDJ1",
  "other": "https://chat.whatsapp.com/FTp46iu8HOc2opY80YOXmm"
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
function dashboardText(value) {
  const node = document.createElement('span');
  node.textContent = value ?? '';
  return node.innerHTML;
}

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
              <div class="notif-text">${dashboardText(n.message || '')}</div>
              <div class="notif-time">${n.timestamp?.toDate ? n.timestamp.toDate().toLocaleString() : ''}</div>
            </div>
            ${n.to === uid ? '<button class="notif-del" data-id="' + acEscape(doc.id) + '" aria-label="Delete notification"><i class="fas fa-times"></i></button>' : ''}`;
        list.appendChild(li);
      });
    });
}
document.getElementById('notification-list').addEventListener('click', async e => {
  const btn = e.target.closest('.notif-del');
  if (!btn) return;
  btn.disabled = true;
  try { await db.collection('notifications').doc(btn.dataset.id).delete(); }
  catch { btn.disabled = false; btn.title = 'Could not delete. Please try again.'; }
});

let currentSidebarAvatarUrl = '';
const failedAvatarUrls = new Set();

function getSidebarInitials(name) {
  const words = String(name || 'Member').trim().split(/\s+/).filter(Boolean);
  if (!words.length) return 'M';
  return words.length > 1
    ? `${words[0][0]}${words[words.length - 1][0]}`.toUpperCase()
    : words[0][0].toUpperCase();
}

function isLegacyDefaultAvatar(url) {
  return /(?:male-avatar\.png|female-avatar\.png|avatar\.jpg|ascentcirclelogo\.png)(?:[?#].*)?$/i.test(url);
}

function setSidebarAvatar(url, name, alternatives = []) {
  const avatarImg = document.getElementById('user-avatar');
  const fallback = document.getElementById('user-avatar-fb');
  if (!avatarImg || !fallback) return;

  const displayName = String(name || 'Member').trim() || 'Member';
  const imageUrl = typeof url === 'string' ? url.trim() : '';
  fallback.textContent = getSidebarInitials(displayName);
  fallback.setAttribute('aria-label', `${displayName} initials`);
  fallback.style.display = 'flex';
  avatarImg.style.display = 'none';

  if (!imageUrl || isLegacyDefaultAvatar(imageUrl)) {
    currentSidebarAvatarUrl = '';
    avatarImg.removeAttribute('src');
    return;
  }

  if (failedAvatarUrls.has(imageUrl)) {
    if (alternatives.length) setSidebarAvatar(alternatives[0], name, alternatives.slice(1));
    return;
  }
  if (imageUrl === currentSidebarAvatarUrl) {
    if (avatarImg.complete && avatarImg.naturalWidth > 0) {
      avatarImg.style.display = 'block';
      fallback.style.display = 'none';
    }
    return;
  }

  currentSidebarAvatarUrl = imageUrl;
  avatarImg.onload = () => {
    if (avatarImg.getAttribute('src') !== imageUrl || avatarImg.naturalWidth < 1) return;
    avatarImg.style.display = 'block';
    fallback.style.display = 'none';
  };
  avatarImg.onerror = () => {
    if (avatarImg.getAttribute('src') !== imageUrl) return;
    failedAvatarUrls.add(imageUrl);
    currentSidebarAvatarUrl = '';
    avatarImg.removeAttribute('src');
    avatarImg.style.display = 'none';
    fallback.style.display = 'flex';
    if (alternatives.length) setSidebarAvatar(alternatives[0], name, alternatives.slice(1));
  };
  avatarImg.src = imageUrl;
}

/* Auth gate is handled by js/auth-guard.js */
auth.onAuthStateChanged(async user => {
  if (!user?.emailVerified) return;
  document.getElementById('sidebar-user-name').textContent = user.displayName || 'Member';
  document.getElementById('welcome-message').textContent = `Welcome back, ${user.displayName || 'Member'}`;

  setSidebarAvatar(user.photoURL || '', user.displayName || 'Member');

  // Disable email field for Google users
  const isGoogleUser = user.providerData.some(p => p.providerId === 'google.com');
  const emailInput = document.getElementById('setting-email');
  if (isGoogleUser && emailInput) {
    emailInput.disabled = true;
    emailInput.title = "Google account emails cannot be changed here.";
    emailInput.style.opacity = "0.7";
    emailInput.style.cursor = "not-allowed";
  }

  fetchUserProfile(user.uid, user.photoURL || '');
  listenLeaderboard();
  loadAnalytics(user.uid);
  loadQnA();
  loadUserQueries(user.uid);
});

function fetchUserProfile(uid, authPhotoURL = '') {
  db.collection('users').doc(uid).onSnapshot(doc => {
    const data = doc.data();
    if (!data) return;
    const name = data.name || 'Member';
    document.getElementById('sidebar-user-name').textContent = name;
    document.getElementById('welcome-message').textContent = `Welcome back, ${name}`;
    const avatarCandidates = [data.avatarURL, data.avatarUrl, data.photoURL, authPhotoURL]
      .filter(url => typeof url === 'string')
      .map(url => url.trim())
      .filter(url => url && !isLegacyDefaultAvatar(url));
    setSidebarAvatar(avatarCandidates[0] || '', name, avatarCandidates.slice(1));

    const roleBadge = document.getElementById('sidebar-user-role');
    const role = data.role || 'user';
    roleBadge.textContent = role.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
    roleBadge.className = `role-badge role-${role}`;

    roleBadge.onclick = () => {
      if (role === 'admin') window.location.href = 'admin.html';
      else if (role === 'team') window.location.href = 'ascent.html';
      else window.location.href = 'index.html';
    };

    if (data.year && data.college) updateWhatsAppGroup(data.year, data.college);
    document.getElementById('setting-email').value = auth.currentUser?.email || data.email || '';
    document.getElementById('setting-phone').value = data.phone || '';
    document.getElementById('setting-course').value = data.course || '';
    document.getElementById('setting-gender').value = data.gender || 'male';

    document.getElementById('info-name').textContent = data.name || '—';
    document.getElementById('info-email').textContent = auth.currentUser?.email || data.email || '—';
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
  db.collection('users').orderBy('activeness', 'desc').limit(3).onSnapshot(snap => {
    const list = document.getElementById('leaderboard-list');
    list.innerHTML = '';
    const medals = ['🥇', '🥈', '🥉'];
    let rank = 0;
    snap.forEach(doc => {
      const u = doc.data();
      const li = document.createElement('li');
      li.className = 'lb-item';
      li.innerHTML = `
          <span class="lb-rank">${medals[rank] || rank + 1}</span>
          <span class="lb-name">${dashboardText(u.name || 'User')}</span>
          <span class="lb-pts">${dashboardText(u.activeness || 0)} pts</span>
          ${rank < 3 ? '<span class="lb-wof">Wall of Fame</span>' : ''}`;
      list.appendChild(li);
      rank++;
    });
  });
}

function loadAnalytics(uid) {
  const counts = { contributions: 0, resources: 0 };
  for (const [table, field] of [['contributions', 'userId'], ['resources', 'uploaderId']]) {
    db.collection(table).where(field, '==', uid).onSnapshot(snap => {
      counts[table] = snap.size;
      const count = counts.contributions + counts.resources;
      document.getElementById('analytics-contributions').textContent = count;
      document.getElementById('ov-contributions').textContent = count;
    });
  }
  db.collection('users').doc(uid).onSnapshot(doc => {
    const d = doc.data() || {};
    document.getElementById('analytics-questions').textContent = d.questionsAsked || 0;
    document.getElementById('analytics-answers').textContent = d.answersGiven || 0;
    document.getElementById('analytics-activeness').textContent = d.activeness || 0;
    document.getElementById('ov-questions').textContent = d.questionsAsked || 0;
    document.getElementById('ov-answers').textContent = d.answersGiven || 0;
    document.getElementById('ov-activeness').textContent = d.activeness || 0;
  });
}

/* ── Q&A ────────────────────────────────── */
function loadQnA() {
  const listEl = document.getElementById('qna-list');
  if (listEl && window.acUI) {
    listEl.innerHTML = window.acUI.skeletons('list', 4);
  }
  const replySubscriptions = [];
  db.collection('qna').orderBy('createdAt', 'desc').limit(15).onSnapshot(snap => {
    replySubscriptions.splice(0).forEach(unsubscribe => unsubscribe());
    const list = document.getElementById('qna-list');
    list.innerHTML = '';
    if (snap.empty) {
      list.innerHTML = window.acUI
        ? window.acUI.emptyState({
            tag: 'li',
            compact: true,
            icon: 'fas fa-comments',
            title: 'No community questions yet',
            description: 'Ask the first question above and get answers from peers across the campus.'
          })
        : '<li class="empty-state">No questions yet.</li>';
      return;
    }
    const qids = [];
    snap.forEach(doc => {
      const item = doc.data();
      const qid = doc.id;
      qids.push(qid);
      const canDel = auth.currentUser && item.userId === auth.currentUser.uid;
      const li = document.createElement('li');
      li.className = 'qna-item';
      li.innerHTML = `
          <div class="qna-question">
            <span>Q: ${dashboardText(item.question)}</span>
            ${canDel ? `<button class="delete-btn qna-delete-btn" data-qid="${qid}"><i class="fas fa-trash"></i></button>` : ''}
          </div>
          <div class="qna-meta">${dashboardText(item.user || 'User')} · ${item.createdAt?.toDate ? item.createdAt.toDate().toLocaleString() : ''}</div>
          <ul class="reply-list" id="reply-${qid}"></ul>
          <form class="reply-form" data-id="${qid}">
            <input type="text" placeholder="Reply…" required>
            <button type="submit"><i class="fas fa-reply"></i></button>
          </form>`;
      list.appendChild(li);
    });
    // Batch-load all Q&A replies in a single query + realtime subscription (fixes N+1)
    if (qids.length) {
      replySubscriptions.push(subscribeQnAReplies(qids));
    }
  });
}

function subscribeQnAReplies(qids) {
  return db.collection('qna_replies')
    .where('qnaId', 'in', qids)
    .orderBy('createdAt')
    .onSnapshot(snap => {
      const grouped = new Map();
      qids.forEach(qid => grouped.set(qid, []));
      snap.forEach(docR => {
        const r = docR.data();
        if (grouped.has(r.qnaId)) grouped.get(r.qnaId).push({ id: docR.id, data: r });
      });
      grouped.forEach((replies, qid) => {
        const ul = document.getElementById(`reply-${qid}`);
        if (!ul) return;
        ul.innerHTML = '';
        replies.forEach(({ id: rid, data: r }) => {
          const canDel = auth.currentUser && (r.authorId || r.userId) === auth.currentUser.uid;
          const li = document.createElement('li');
          li.innerHTML = `<span style="color:var(--green);font-weight:700;">${dashboardText(r.user || r.authorName || 'User')}:</span> ${dashboardText(r.text || r.content || '')}
          ${canDel ? `<button class="delete-btn reply-delete-btn" data-qid="${qid}" data-rid="${rid}"><i class="fas fa-trash"></i></button>` : ''}`;
          ul.appendChild(li);
        });
      });
    });
}

document.getElementById('qna-form').addEventListener('submit', async e => {
  e.preventDefault();
  const q = document.getElementById('qna-question').value.trim();
  if (!q) return;
  const user = auth.currentUser;
  try {
    await db.collection('qna').add({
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
    window.acUI?.toast('Question posted to the community!', 'success');
  } catch (err) {
    window.acUI?.toast(err?.message || 'Could not post question. Please try again.', 'error');
  }
});

document.getElementById('qna-list').addEventListener('submit', async e => {
  if (!e.target.classList.contains('reply-form')) return;
  e.preventDefault();
  const qid = e.target.getAttribute('data-id');
  const input = e.target.querySelector('input');
  const reply = input.value.trim();
  if (!reply) return;
  const user = auth.currentUser;

  // Optimistic Q&A reply insertion
  const ul = document.getElementById(`reply-${qid}`);
  const tempLi = document.createElement('li');
  tempLi.className = 'ac-optimistic-pending';
  tempLi.innerHTML = `<span style="color:var(--green);font-weight:700;">${dashboardText(user?.displayName || 'Anonymous')}:</span> ${dashboardText(reply)}`;
  if (ul) ul.appendChild(tempLi);
  input.value = '';

  try {
    const qDoc = await db.collection('qna').doc(qid).get();
    const question = qDoc.data();
    await db.collection('qna').doc(qid).collection('replies').add({
      user: user?.displayName || 'Anonymous',
      authorId: user.uid,
      text: reply,
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    if (question?.userId && question.userId !== user.uid) {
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
  } catch (err) {
    // Rollback on failure
    tempLi.remove();
    if (!input.value) input.value = reply;
    window.acUI?.toast(err?.message || 'Could not send reply. Please try again.', 'error');
  }
});

document.getElementById('qna-list').addEventListener('click', async e => {
  if (e.target.closest('.qna-delete-btn')) {
    const btn = e.target.closest('.qna-delete-btn');
    const qid = btn.getAttribute('data-qid');
    const item = btn.closest('.qna-item');
    const commitDelete = async () => {
      try {
        const replies = await db.collection('qna').doc(qid).collection('replies').get();
        const batch = db.batch();
        replies.forEach(d => batch.delete(d.ref));
        await batch.commit();
        await db.collection('qna').doc(qid).delete();
      } catch {
        if (item) { item.style.display = ''; item.classList.remove('ac-optimistic-removing'); }
        window.acUI?.toast('Could not delete question.', 'error');
      }
    };
    if (window.acUI?.toastWithUndo) {
      if (item) { item.classList.add('ac-optimistic-removing'); item.style.display = 'none'; }
      window.acUI.toastWithUndo('Question deleted', {
        durationMs: 5000,
        onUndo: () => {
          if (item) { item.style.display = ''; item.classList.remove('ac-optimistic-removing'); }
        },
        onCommit: commitDelete
      });
    } else {
      if (!await customConfirm('Delete this question and all its replies?', 'Delete')) return;
      item?.classList.add('ac-optimistic-removing');
      await commitDelete();
    }
  }
  if (e.target.closest('.reply-delete-btn')) {
    const btn = e.target.closest('.reply-delete-btn');
    const qid = btn.getAttribute('data-qid');
    const rid = btn.getAttribute('data-rid');
    const li = btn.closest('li');
    const commitReplyDelete = async () => {
      try {
        await db.collection('qna').doc(qid).collection('replies').doc(rid).delete();
      } catch {
        if (li) { li.style.display = ''; li.classList.remove('ac-optimistic-removing'); }
        window.acUI?.toast('Could not delete reply.', 'error');
      }
    };
    if (window.acUI?.toastWithUndo) {
      if (li) { li.classList.add('ac-optimistic-removing'); li.style.display = 'none'; }
      window.acUI.toastWithUndo('Reply deleted', {
        durationMs: 5000,
        onUndo: () => {
          if (li) { li.style.display = ''; li.classList.remove('ac-optimistic-removing'); }
        },
        onCommit: commitReplyDelete
      });
    } else {
      if (!await customConfirm('Delete this reply?', 'Delete')) return;
      li?.classList.add('ac-optimistic-removing');
      await commitReplyDelete();
    }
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
      userId: auth.currentUser.uid,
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
    const changingEmail = !isGoogleUser && user.email !== email;
    if (changingEmail) await user.updateEmail(email);
    await db.collection('users').doc(user.uid).update({ phone, course, gender });
    status.textContent = changingEmail
      ? 'Contact details saved. Check your inbox to confirm your email change.'
      : 'Contact details saved.';
    status.className = 'form-message success';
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
    if (!college) {
      status.textContent = 'Please enter your college name.';
      status.className = 'form-message error';
      return;
    }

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
  if (qnaEl && window.acUI) qnaEl.innerHTML = window.acUI.skeletons('list', 2);
  db.collection('qna').where('userId', '==', uid).orderBy('createdAt', 'desc').limit(10).onSnapshot(snap => {
    if (snap.empty) {
      qnaEl.innerHTML = window.acUI
        ? window.acUI.emptyState({
            compact: true,
            icon: 'fas fa-circle-question',
            title: 'No Q&A questions yet',
            description: 'Questions you post in the Q&A tab will appear here with live replies.'
          })
        : '<p>No Q&A queries yet.</p>';
      return;
    }
    qnaEl.innerHTML = '';
    const docs = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    const filtered = docs.filter(q => {
      if (q.userId) return q.userId === uid;
      return q.user && q.user === auth.currentUser?.displayName;
    });

    if (filtered.length === 0) {
      qnaEl.innerHTML = '<p>No Q&A queries yet.</p>';
      return;
    }

    filtered.forEach(q => {
      const div = document.createElement('div');
      div.className = 'query-h-item';
      div.innerHTML = `
          <div class="query-h-q">Q: ${dashboardText(q.question || '—')}</div>
          <div class="query-h-ts">${q.createdAt?.toDate ? q.createdAt.toDate().toLocaleString() : ''}</div>
          ${q.answer ? `<div class="query-h-reply"><i class="fas fa-check-circle"></i> ${dashboardText(q.answer)}</div>`
          : '<div class="query-h-pending"><i class="fas fa-clock"></i> Awaiting reply</div>'}`;
      qnaEl.appendChild(div);
    });
  });

  const commEl = document.getElementById('community-queries-history-list');
  // This table stores the account email, not an account ID.
  const email = auth.currentUser?.email;
  if (!email) return;
  if (commEl && window.acUI) commEl.innerHTML = window.acUI.skeletons('list', 2);
  db.collection('communityQueries').where('email', '==', email).onSnapshot(snap => {
    if (snap.empty) {
      commEl.innerHTML = window.acUI
        ? window.acUI.emptyState({
            compact: true,
            icon: 'fas fa-envelope-open-text',
            title: 'No community queries yet',
            description: 'Reach out anytime through the Contact page if you need guidance or support.',
            actionText: 'Contact Support',
            actionIcon: 'fas fa-paper-plane',
            actionHref: 'contact.html'
          })
        : '<p>No community queries yet.</p>';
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
          <div class="query-h-q">Q: ${dashboardText(q.query || q.question || '—')}</div>
          <div class="query-h-ts">${q.createdAt?.toDate ? q.createdAt.toDate().toLocaleString() : ''}</div>
          ${q.answer ? `<div class="query-h-reply"><i class="fas fa-check-circle"></i> ${dashboardText(q.answer)}</div>`
          : '<div class="query-h-pending"><i class="fas fa-clock"></i> Awaiting admin reply</div>'}`;
      commEl.appendChild(div);
    });
  }, err => {
    console.error("Community Queries Error:", err);
    if (window.acUI?.renderErrorState) {
      window.acUI.renderErrorState(commEl, {
        compact: true,
        title: 'Could not load your queries',
        description: err?.message || 'Connection issue while loading community queries.',
        retryText: 'Retry',
        onRetry: () => loadUserQueries(uid)
      });
    } else {
      commEl.textContent = 'Could not load your queries. Please try again.';
    }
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
        const sgpa = sgpaInput.valueAsNumber;
        if (credits > 0 && sgpa >= 0 && sgpa <= 10) {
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
