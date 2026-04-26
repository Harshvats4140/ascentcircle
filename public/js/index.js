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
    const db = firebase.firestore();

    const whatsappLinks = {
      1: "https://chat.whatsapp.com/J2GmOzQCLS10dfiGqi40Sh",
      2: "https://chat.whatsapp.com/J0fGqxfUtkE4Am19OYS28g",
      3: "https://chat.whatsapp.com/J0fGqxfUtkE4Am19OYS28g",
      4: "https://chat.whatsapp.com/J0fGqxfUtkE4Am19OYS28g"
    };
    const genericCommunityLink = "https://chat.whatsapp.com/G7riibhO9XS4KzJTbm1m0O";

    function showYearModal() { document.getElementById('year-modal').classList.add('open'); }
    function hideYearModal() { document.getElementById('year-modal').classList.remove('open'); }

    document.addEventListener('DOMContentLoaded', function () {
      document.body.classList.add('loaded');

      // Navbar toggle
      document.getElementById('navToggle').addEventListener('click', () => {
        document.getElementById('navLinks').classList.toggle('open');
      });

      // Auth state
      const navAuthBtn = document.getElementById('nav-auth-btn');
      firebase.auth().onAuthStateChanged(user => {
        if (navAuthBtn) {
          navAuthBtn.innerHTML = user
            ? '<a href="dashboard.html"><i class="fas fa-tachometer-alt"></i> Dashboard</a>'
            : '<a href="login.html"><i class="fas fa-sign-in-alt"></i> Login</a>';
        }
      });

      // WhatsApp
      document.getElementById('whatsapp-join-btn').addEventListener('click', async function (e) {
        e.preventDefault();
        const user = firebase.auth().currentUser;
        if (!user) { alert("Please log in to join the community group."); window.location.href = "login.html"; return; }
        const userDoc = await db.collection('users').doc(user.uid).get();
        if (!userDoc.exists) { alert("Please complete your profile first."); window.location.href = "complete-profile.html"; return; }
        const userData = userDoc.data();
        if (userData.college && userData.college.trim().toLowerCase() === "chandigarh university") {
          const savedYear = userData.year || localStorage.getItem('ascentYear');
          if (savedYear && whatsappLinks[savedYear]) { window.open(whatsappLinks[savedYear], '_blank'); }
          else { showYearModal(); }
        } else {
          window.open(genericCommunityLink, '_blank');
        }
      });

      // Year modal
      document.querySelectorAll('.year-btn').forEach(btn => {
        btn.addEventListener('click', async function () {
          const year = this.getAttribute('data-year');
          localStorage.setItem('ascentYear', year);
          const user = firebase.auth().currentUser;
          if (user) { await db.collection('users').doc(user.uid).set({ year }, { merge: true }); }
          hideYearModal();
          if (whatsappLinks[year]) { window.open(whatsappLinks[year], '_blank'); }
        });
      });

      // Tabs
      document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.addEventListener('click', function () {
          document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
          document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
          this.classList.add('active');
          document.getElementById(this.getAttribute('data-target')).classList.add('active');
        });
      });

      // Reveal
      const ro = new IntersectionObserver(entries => {
        entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); ro.unobserve(e.target); } });
      }, { threshold: 0.08 });
      document.querySelectorAll('.reveal').forEach(el => ro.observe(el));

     async function loadFAQ() {
  const el = document.getElementById('faqList');

  try {
    const snap = await db.collection('faqs')
      .orderBy('createdAt', 'desc')
      .limit(5)
      .get();

    if (snap.empty) {
      el.innerHTML = "<p style='color:var(--muted);font-size:.9rem;'>No FAQs yet—be the first to ask!</p>";
      return;
    }

    let html = '', count = 0;

    snap.forEach(d => {
      if (count >= 6) return;

      const data = d.data();

      // same validation (safe)
      if (!data.question || !data.answer || data.answer.trim().length < 3) return;

      const q = (data.question || '').replace(/</g, "&lt;");
      const a = (data.answer || '').replace(/</g, "&lt;");

      html += `
        <div class="faq-item">
          <div class="faq-q">${q}</div>
          <div class="faq-a">${a}</div>
        </div>
      `;

      count++;
    });

    el.innerHTML = html || "<p style='color:var(--muted);font-size:.9rem;'>No answered FAQs yet.</p>";

  } catch (e) {
    el.innerHTML = "<p style='color:var(--muted);font-size:.9rem;'>Error loading FAQs.</p>";
  }
}

loadFAQ();

      // Ask Query Form
      const form = document.getElementById('askQueryForm');
      const successMsg = document.getElementById('askQuerySuccess');
      const submitBtn = document.getElementById('querySubmitBtn');

      form.onsubmit = async function (e) {
        e.preventDefault();
        submitBtn.disabled = true;
        submitBtn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Submitting…';
        try {
          const name = form.name.value.trim();
          const phone = form.phone.value.trim();
          const course = form.course.value.trim();
          const question = form.query.value.trim();
          if (!name || !phone || !course || !question) throw new Error("All fields are required.");
          const data = { name, phone, course, question, createdAt: firebase.firestore.FieldValue.serverTimestamp() };
          const user = firebase.auth().currentUser;
          if (user) data.userId = user.uid;
          await db.collection('communityQueries').add(data);
          form.reset();
          successMsg.style.display = 'block';
          setTimeout(() => { successMsg.style.display = 'none'; }, 5000);
        } catch (err) {
          alert(`Submission failed: ${err.message}`);
        } finally {
          submitBtn.disabled = false;
          submitBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit Question';
        }
      };
    });
  // ── Load active announcement popup ─────────────────
async function loadAnnouncement() {
  try {
    const snap = await db.collection('announcements')
      .where('active', '==', true)
      .orderBy('createdAt', 'desc')
      .limit(1)
      .get();

    if (snap.empty) return;

    const doc = snap.docs[0];
    const a = doc.data();

    // ✅ Expiry check (safe for same-day)
    if (a.expiry) {
      const today = new Date();
      today.setHours(0, 0, 0, 0);

      const exp = new Date(a.expiry);
      exp.setHours(0, 0, 0, 0);

      if (exp < today) return;
    }

    // ✅ Session dismiss check
    const dismissKey = 'ann_dismissed_' + doc.id;
    if (sessionStorage.getItem(dismissKey)) return;

    // ✅ Get elements once
    const popup = document.getElementById('ann-popup');
    const icon = document.getElementById('ann-icon');
    const title = document.getElementById('ann-popup-title');
    const msg = document.getElementById('ann-popup-msg');

    if (!popup || !icon || !title || !msg) return;

    // ✅ Set content
    const icons = { info: 'ℹ️', event: '📅', urgent: '🚨' };
    icon.textContent = icons[a.type] || '📢';
    title.textContent = a.title || '';
    msg.textContent = a.message || '';

    // ✅ Show popup
    popup.style.display = 'flex';

    // ✅ Close buttons (ALL buttons inside popup)
    const buttons = popup.querySelectorAll('button');

    buttons.forEach(btn => {
      btn.addEventListener('click', () => {
        popup.style.display = 'none';
        sessionStorage.setItem(dismissKey, '1');
      });
    });

  } catch (e) {
    console.error('Announcement error:', e); // 👈 important for debugging
  }
}

// ✅ Ensure DOM is ready
document.addEventListener('DOMContentLoaded', () => {
  loadAnnouncement();
});