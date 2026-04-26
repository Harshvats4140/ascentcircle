const firebaseConfig = {
      apiKey: "AIzaSyAJFXRelDMx_iI5TU7Ik054qfcJC5mLPk4",
      authDomain: "ascentcircle.firebaseapp.com",
      projectId: "ascentcircle",
      storageBucket: "ascentcircle.appspot.com",
      messagingSenderId: "245447766367",
      appId: "1:245447766367:web:230ff25e32df85e35006ea",
      measurementId: "G-7PP9BYWZT3"
    };
    firebase.initializeApp(firebaseConfig);
    const auth = firebase.auth();
    const db = firebase.firestore();

    const groupLinks = {
      "1": "https://chat.whatsapp.com/CtgnWmzpABaHDKkWrR8CIO",
      "2": "https://chat.whatsapp.com/B9eet8ny0nU0Hj15z9FtpI",
      "3": "https://chat.whatsapp.com/B9eet8ny0nU0Hj15z9FtpI",
      "4": "https://chat.whatsapp.com/B9eet8ny0nU0Hj15z9FtpI",
      "other": "https://chat.whatsapp.com/G7riibhO9XS4KzJTbm1m0O"
    };

    // ── Page navigation ────────────────────────
    const paneMap = {
      'overview': 'pane-overview',
      'analytics': 'pane-analytics',
      'qna': 'pane-qna',
      'contribution': 'pane-contribution',
      'queries-history': 'pane-queries-history',
      'settings': 'pane-settings'
    };
    const titleMap = {
      'overview': 'Overview',
      'analytics': 'My Analytics',
      'qna': 'Q&A Board',
      'contribution': 'My Contribution',
      'queries-history': 'Queries History',
      'settings': 'Account Settings'
    };

    function switchPane(target) {
      document.querySelectorAll('.dash-pane').forEach(p => p.classList.remove('active'));
      document.querySelectorAll('.sidebar-link[data-target]').forEach(l => l.classList.remove('active'));
      const pane = document.getElementById(paneMap[target]);
      if (pane) pane.classList.add('active');
      const link = document.querySelector(`.sidebar-link[data-target="${target}"]`);
      if (link) link.classList.add('active');
      document.getElementById('topbar-title').textContent = titleMap[target] || target;
      // Close sidebar on mobile
      if (window.innerWidth <= 768) {
        document.getElementById('sidebar').classList.remove('open');
        document.getElementById('sidebarOverlay').classList.remove('open');
      }
    }

    document.querySelectorAll('.sidebar-link[data-target]').forEach(link => {
      link.addEventListener('click', () => switchPane(link.getAttribute('data-target')));
    });

    // ── Sidebar mobile toggle ──────────────────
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

    // ── Notification panel ─────────────────────
    const notifPanel = document.getElementById('notifPanel');
    const notifOverlay = document.getElementById('notifOverlay');
    let notifUnsub = null;

    document.getElementById('notifBell').addEventListener('click', () => {
      notifPanel.classList.add('open');
      notifOverlay.classList.add('open');
      if (auth.currentUser && !notifUnsub) notifUnsub = listenNotifications(auth.currentUser.uid);
    });
    document.getElementById('notifClose').addEventListener('click', closeNotifPanel);
    notifOverlay.addEventListener('click', closeNotifPanel);
    function closeNotifPanel() {
      notifPanel.classList.remove('open');
      notifOverlay.classList.remove('open');
    }

    function listenNotifications(uid) {
      return db.collection('notifications')
        .where('to', 'in', [uid, 'all'])
        .orderBy('timestamp', 'desc')
        .limit(20)
        .onSnapshot(snapshot => {
          const list = document.getElementById('notification-list');
          const dot = document.getElementById('notifDot');
          list.innerHTML = '';
          if (snapshot.empty) {
            list.innerHTML = '<li class="notif-empty">No notifications yet</li>';
            dot.classList.remove('visible');
            return;
          }
          dot.classList.add('visible');
          snapshot.forEach(doc => {
            const n = doc.data();
            const li = document.createElement('li');
            li.className = 'notif-item';
            li.innerHTML = `
              <div class="notif-icon"><i class="fas fa-bell"></i></div>
              <div style="flex:1;">
                <div class="notif-text">${n.message || ''}</div>
                <div class="notif-time">${n.timestamp?.toDate ? n.timestamp.toDate().toLocaleString() : ''}</div>
              </div>
              <button class="notif-del" data-id="${doc.id}" title="Delete"><i class="fas fa-times"></i></button>
            `;
            list.appendChild(li);
          });
        });
    }

    document.getElementById('notification-list').addEventListener('click', async e => {
      const btn = e.target.closest('.notif-del');
      if (btn) {
        await db.collection('notifications').doc(btn.getAttribute('data-id')).delete();
      }
    });

    // ── Auth ───────────────────────────────────
    let currentUserId = null;

    auth.onAuthStateChanged(user => {
      if (!user) { window.location.href = 'login.html'; return; }
      currentUserId = user.uid;
      document.getElementById('sidebar-user-name').textContent = user.displayName || 'Member';
      document.getElementById('welcome-message').textContent = `Welcome back, ${user.displayName || 'Member'}`;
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

        // Role badge
        const roleBadge = document.getElementById('sidebar-user-role');
        const role = data.role || 'user';
        roleBadge.textContent = role.replace(/-/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
        roleBadge.className = `role-badge role-${role}`;
        roleBadge.onclick = () => {
          if (role === 'admin') window.location.href = 'admin.html';
          else if (role === 'team') window.location.href = 'ascent.html';
          else window.location.href = 'index.html';
        };

        // WhatsApp group
        if (data.year && data.college) updateWhatsAppGroup(data.year, data.college);

        // Settings form
        document.getElementById('setting-email').value = data.email || '';
        document.getElementById('setting-phone').value = data.phone || '';
        document.getElementById('setting-course').value = data.course || '';

        // Account info
        document.getElementById('info-name').textContent = data.name || '—';
        document.getElementById('info-email').textContent = data.email || '—';
        document.getElementById('info-phone').textContent = data.phone || '—';
        document.getElementById('info-course').textContent = data.course || '—';
        document.getElementById('info-college').textContent = data.college || '—';
        document.getElementById('info-year').textContent = data.year ? `${data.year}${['st','nd','rd','th'][data.year-1]||'th'} Year` : '—';
      });
    }

    function updateWhatsAppGroup(year, college) {
      const suffix = ['st','nd','rd','th'][year-1] || 'th';
      const title = document.getElementById('whatsapp-group-title');
      const link = document.getElementById('whatsapp-group-link');
      if (college === "Chandigarh University") {
        title.textContent = `${year}${suffix} Year WhatsApp Group`;
        link.href = groupLinks[year] || '#';
      } else {
        title.textContent = "Join Our Community Group";
        link.href = groupLinks.other;
      }
    }

    function listenLeaderboard() {
      db.collection('users').orderBy('activeness', 'desc').limit(5).onSnapshot(snap => {
        const list = document.getElementById('leaderboard-list');
        list.innerHTML = '';
        const medals = ['🥇','🥈','🥉','4️⃣','5️⃣'];
        let rank = 0;
        snap.forEach(doc => {
          const u = doc.data();
          const li = document.createElement('li');
          li.className = 'leaderboard-item';
          li.innerHTML = `
            <span class="lb-rank">${medals[rank]||rank+1}</span>
            <span class="lb-name">${u.name||'User'}</span>
            <span class="lb-pts">${u.activeness||0} pts</span>
            ${rank < 3 ? '<span class="lb-badge">Wall of Fame</span>' : ''}
          `;
          list.appendChild(li);
          rank++;
        });
      });
    }

    function loadAnalytics(uid) {
      db.collection('users').doc(uid).onSnapshot(doc => {
        const d = doc.data() || {};
        const fields = { contributions: 0, questionsAsked: 0, answersGiven: 0, activeness: 0 };
        Object.keys(fields).forEach(k => {
          const v = d[k] || 0;
          document.getElementById(`analytics-${k === 'questionsAsked' ? 'questions' : k === 'answersGiven' ? 'answers' : k}`).textContent = v;
        });
        document.getElementById('ov-contributions').textContent = d.contributions || 0;
        document.getElementById('ov-questions').textContent = d.questionsAsked || 0;
        document.getElementById('ov-answers').textContent = d.answersGiven || 0;
        document.getElementById('ov-activeness').textContent = d.activeness || 0;
      });
    }

    // ── Q&A ────────────────────────────────────
    function loadQnA() {
      db.collection('qna').orderBy('createdAt', 'desc').limit(15).onSnapshot(snap => {
        const list = document.getElementById('qna-list');
        list.innerHTML = '';
        snap.forEach(doc => {
          const item = doc.data(); const qid = doc.id;
          const canDel = auth.currentUser && item.userId === auth.currentUser.uid;
          const li = document.createElement('li');
          li.className = 'qna-item';
          li.innerHTML = `
            <div class="qna-question">
              <span>Q: ${item.question}</span>
              ${canDel ? `<button class="delete-btn qna-delete-btn" data-qid="${qid}" title="Delete"><i class="fas fa-trash"></i></button>` : ''}
            </div>
            <div class="qna-meta">${item.user || 'User'} · ${item.createdAt?.toDate ? item.createdAt.toDate().toLocaleString() : ''}</div>
            <ul class="reply-list" id="reply-${qid}"></ul>
            <form class="reply-form" data-id="${qid}">
              <input type="text" placeholder="Reply…" required>
              <button type="submit"><i class="fas fa-reply"></i></button>
            </form>
          `;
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
          const r = docR.data(); const rid = docR.id;
          const canDel = auth.currentUser && r.userId === auth.currentUser.uid;
          const li = document.createElement('li');
          li.innerHTML = `<span style="color:var(--green);font-weight:600;">${r.user||'User'}:</span> ${r.text}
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
      db.collection('qna').add({ question: q, user: user?.displayName || 'Anonymous', userId: user?.uid || '', createdAt: firebase.firestore.FieldValue.serverTimestamp() });
      db.collection('users').doc(user.uid).update({ questionsAsked: firebase.firestore.FieldValue.increment(1), activeness: firebase.firestore.FieldValue.increment(2) });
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
        user: user?.displayName || 'Anonymous', userId: user?.uid || '', text: reply,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
      if (question.userId && question.userId !== user.uid) {
        db.collection('notifications').add({ to: question.userId, message: `${user.displayName||'Someone'} replied to your question`, timestamp: firebase.firestore.FieldValue.serverTimestamp() });
      }
      db.collection('users').doc(user.uid).update({ answersGiven: firebase.firestore.FieldValue.increment(1), activeness: firebase.firestore.FieldValue.increment(3) });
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

    

    // ── Contribution ───────────────────────────
    document.getElementById('contribution-form').addEventListener('submit', async e => {
      e.preventDefault();
      const name = document.getElementById('contributor-name').value.trim();
      const phone = document.getElementById('contributor-phone').value.trim();
      const details = document.getElementById('contribution-details').value.trim();
      const status = document.getElementById('contribution-status');
      try {
        await db.collection('contributions').add({ name, phone, details, createdAt: firebase.firestore.FieldValue.serverTimestamp() });
        status.textContent = 'Thank you! Our team will contact you soon.';
        status.className = 'form-message success';
        e.target.reset();
      } catch (err) {
        status.textContent = 'Error: ' + err.message;
        status.className = 'form-message error';
      }
    });

    // ── Settings ───────────────────────────────
    document.getElementById('info-update-form').addEventListener('submit', async e => {
      e.preventDefault();
      const user = auth.currentUser;
      const email = document.getElementById('setting-email').value;
      const phone = document.getElementById('setting-phone').value;
      const course = document.getElementById('setting-course').value;
      const status = document.getElementById('profile-status');
      try {
        if (user.email !== email) await user.updateEmail(email);
        await db.collection('users').doc(user.uid).update({ email, phone, course });
        status.textContent = 'Profile updated successfully!';
        status.className = 'form-message success';
      } catch (err) {
        status.textContent = err.message;
        status.className = 'form-message error';
      }
    });

    // ── Logout ─────────────────────────────────
    document.getElementById('logout-btn').addEventListener('click', () => {
      auth.signOut().then(() => window.location.href = 'login.html');
    });

    // ── Queries History ────────────────────────
    function loadUserQueries(uid) {
      // Q&A History
      const qnaEl = document.getElementById('qna-queries-history-list');
      db.collection('qna').where('userId','==',uid).orderBy('createdAt','desc').limit(10).onSnapshot(snap => {
        if (snap.empty) { qnaEl.innerHTML = '<p>No Q&A queries yet.</p>'; return; }
        qnaEl.innerHTML = '';
        snap.forEach(doc => {
          const q = doc.data();
          const div = document.createElement('div');
          div.className = 'query-history-item';
          div.innerHTML = `
            <div class="query-q">Q: ${q.question || '—'}</div>
            <div class="query-ts">${q.createdAt?.toDate ? q.createdAt.toDate().toLocaleString() : ''}</div>
            ${q.answer
              ? `<div class="query-reply"><i class="fas fa-check-circle"></i> Admin: ${q.answer}</div>`
              : '<div class="query-pending"><i class="fas fa-clock"></i> Awaiting reply</div>'}
          `;
          qnaEl.appendChild(div);
        });
      });

      // Community Queries
      const commEl = document.getElementById('community-queries-history-list');
      db.collection('communityQueries').where('userId','==',uid).orderBy('createdAt','desc').onSnapshot(snap => {
        if (snap.empty) { commEl.innerHTML = '<p>No community queries yet.</p>'; return; }
        commEl.innerHTML = '';
        snap.forEach(doc => {
          const q = doc.data();
          const div = document.createElement('div');
          div.className = 'query-history-item';
          div.innerHTML = `
            <div class="query-q">Q: ${q.query || q.question || '—'}</div>
            <div class="query-ts">${q.createdAt?.toDate ? q.createdAt.toDate().toLocaleString() : ''}</div>
            ${q.answer
              ? `<div class="query-reply"><i class="fas fa-check-circle"></i> Admin: ${q.answer}</div>`
              : '<div class="query-pending"><i class="fas fa-clock"></i> Awaiting admin reply</div>'}
          `;
          commEl.appendChild(div);
        });
      }, err => { commEl.innerHTML = '<p style="color:#c0392b;">Error loading queries.</p>'; console.error(err); });
    }

    // ── Project Notifications ──────────────────
    function setupProjectNotifications() {
      db.collection('projects').where('ownerId','==',currentUserId).onSnapshot(pSnap => {
        pSnap.forEach(pDoc => {
          db.collection('projects').doc(pDoc.id).collection('applications').onSnapshot(aSnap => {
            aSnap.docChanges().forEach(change => {
              if (change.type === 'added') {
                const app = change.doc.data();
                db.collection('notifications').add({
                  to: currentUserId,
                  message: `New application for "${pDoc.data().title}" from ${app.userName||'a user'}`,
                  timestamp: firebase.firestore.FieldValue.serverTimestamp()
                });
              }
            });
          });
        });
      });
    }