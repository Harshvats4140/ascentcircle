// Firebase is initialized in js/firebase-config.js
 
const whatsappLinks = {
  1: "https://chat.whatsapp.com/J2GmOzQCLS10dfiGqi40Sh",
  2: "https://chat.whatsapp.com/J0fGqxfUtkE4Am19OYS28g",
  3: "https://chat.whatsapp.com/J0fGqxfUtkE4Am19OYS28g",
  4: "https://chat.whatsapp.com/J0fGqxfUtkE4Am19OYS28g"
};
const genericCommunityLink = "https://chat.whatsapp.com/G7riibhO9XS4KzJTbm1m0O";
 
/* ── Loader ── */
window.addEventListener('load', () => {
  setTimeout(() => document.getElementById('page-loader').classList.add('hide'), 900);
  document.body.classList.add('loaded');
});
 
/* ── Theme ── */
const htmlEl = document.documentElement;
function applyTheme(t) {
  htmlEl.setAttribute('data-theme', t);
  localStorage.setItem('ac-theme', t);
  const icon = document.getElementById('themeIcon');
  if (icon) icon.className = t === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}
applyTheme(localStorage.getItem('ac-theme') || 'dark');
const _themeToggle = document.getElementById('themeToggle');
if (_themeToggle) _themeToggle.addEventListener('click', () =>
  applyTheme(htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark')
);
 
/* ── Mobile nav ── */
document.getElementById('navToggle').addEventListener('click', () =>
  document.getElementById('navLinks').classList.toggle('open')
);
document.querySelectorAll('#navLinks a').forEach(a =>
  a.addEventListener('click', () => document.getElementById('navLinks').classList.remove('open'))
);
 
/* ── Modal helpers ── */
function showYearModal() { document.getElementById('year-modal').classList.add('open'); }
function hideYearModal() { document.getElementById('year-modal').classList.remove('open'); }
document.getElementById('modalCancel').addEventListener('click', hideYearModal);
 
/* ── Auth state ── */
const navAuthBtn = document.getElementById('nav-auth-btn');
auth.onAuthStateChanged(async user => {
  if (navAuthBtn) {
    navAuthBtn.innerHTML = user
      ? '<a href="dashboard.html"><i class="fas fa-tachometer-alt"></i> Dashboard</a>'
      : '<a href="login.html"><i class="fas fa-sign-in-alt"></i> Login</a>';
  }
  // Mobile bottom nav account link
  const mobDash = document.getElementById('mobile-dash-link');
  if (mobDash) {
    mobDash.href = user ? "dashboard.html" : "login.html";
    mobDash.querySelector('span').textContent = user ? "Account" : "Login";
  }
});

 
// Auth gate is handled by js/auth-guard.js
auth.onAuthStateChanged(async (user) => {
    if (!user) return;
    try {
        const uDoc = await db.collection('users').doc(user.uid).get();
        if (uDoc.exists && uDoc.data().role === 'admin') {
            const adminLink = document.getElementById('admin-link');
            if (adminLink) adminLink.style.display = 'block';
        }
    } catch(e) {}
});
 
/* ── WhatsApp ── */
document.getElementById('whatsapp-join-btn').addEventListener('click', async function (e) {
  e.preventDefault();
  const user = auth.currentUser;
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
 
/* ── Year modal ── */
document.querySelectorAll('.year-btn').forEach(btn => {
  btn.addEventListener('click', async function () {
    const year = this.getAttribute('data-year');
    localStorage.setItem('ascentYear', year);
    const user = auth.currentUser;
    if (user) { await db.collection('users').doc(user.uid).set({ year }, { merge: true }); }
    hideYearModal();
    if (whatsappLinks[year]) { window.open(whatsappLinks[year], '_blank'); }
  });
});
 
/* ── Roadmap tabs ── */
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', function () {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
    this.classList.add('active');
    document.getElementById(this.getAttribute('data-target')).classList.add('active');
  });
});
 
/* ── Scroll reveal ── */
const ro = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('visible'); ro.unobserve(e.target); } });
}, { threshold: 0.08 });
document.querySelectorAll('.reveal').forEach(el => ro.observe(el));
 
/* ── FAQ (3 only) ── */
async function loadFAQ() {
  const el = document.getElementById('faqList');
  try {
    const snap = await db.collection('faqs').orderBy('createdAt', 'desc').limit(3).get();
    if (snap.empty) { el.innerHTML = "<p style='color:var(--muted);font-size:.9rem;'>No FAQs yet — be the first to ask!</p>"; return; }
    let html = '', count = 0;
    snap.forEach(d => {
      if (count >= 3) return;
      const data = d.data();
      if (!data.question || !data.answer || data.answer.trim().length < 3) return;
      const q = (data.question || '').replace(/</g, "&lt;");
      const a = (data.answer   || '').replace(/</g, "&lt;");
      html += `<div class="faq-item"><div class="faq-q">${q}</div><div class="faq-a">${a}</div></div>`;
      count++;
    });
    el.innerHTML = html || "<p style='color:var(--muted);font-size:.9rem;'>No answered FAQs yet.</p>";
  } catch (e) {
    el.innerHTML = "<p style='color:var(--muted);font-size:.9rem;'>Error loading FAQs.</p>";
  }
}
loadFAQ();
 
/* ── Ask Query Form ── */
const form      = document.getElementById('askQueryForm');
const successMsg = document.getElementById('askQuerySuccess');
const submitBtn  = document.getElementById('querySubmitBtn');
form.onsubmit = async function (e) {
  e.preventDefault();
  submitBtn.disabled = true;
  submitBtn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Submitting…';
  try {
    const name     = form.name.value.trim();
    const phone    = form.phone.value.trim();
    const course   = form.course.value.trim();
    const question = form.query.value.trim();
    if (!name || !phone || !course || !question) throw new Error("All fields are required.");
    const data = { name, phone, course, question, createdAt: firebase.firestore.FieldValue.serverTimestamp() };
    const user = auth.currentUser;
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
 
/* ── Announcement popup ── */
async function loadAnnouncement() {
  try {
    const snap = await db.collection('announcements').where('active','==',true).orderBy('createdAt','desc').limit(1).get();
    if (snap.empty) return;
    const doc = snap.docs[0];
    const a   = doc.data();
    if (a.expiry) {
      const today = new Date(); today.setHours(0,0,0,0);
      const exp   = new Date(a.expiry); exp.setHours(0,0,0,0);
      if (exp < today) return;
    }
    const dismissKey = 'ann_dismissed_' + doc.id;
    if (sessionStorage.getItem(dismissKey)) return;

    const popup = document.getElementById('ann-popup');
    const icons = { info:'ℹ️', event:'📅', urgent:'🚨' };

    // Image banner
    const imgWrap = document.getElementById('ann-img-wrap');
    const imgEl   = document.getElementById('ann-img');
    if (a.imageUrl) {
      imgEl.src = a.imageUrl;
      imgWrap.style.display = 'block';
    } else {
      imgWrap.style.display = 'none';
    }

    // Icon, title, message
    document.getElementById('ann-icon').textContent        = icons[a.type] || '📢';
    document.getElementById('ann-popup-title').textContent = a.title   || '';
    document.getElementById('ann-popup-msg').textContent   = a.message || '';

    // CTA button — admin saves btnText/btnLink, legacy used ctaText/ctaUrl
    const ctaEl   = document.getElementById('annCta');
    const ctaText = a.ctaText || a.btnText || '';
    const ctaUrl  = a.ctaUrl  || a.btnLink || '';
    if (ctaUrl && ctaText) {
      ctaEl.href        = ctaUrl;
      ctaEl.textContent = ctaText;
      ctaEl.style.display = 'inline-flex';
    } else {
      ctaEl.style.display = 'none';
    }

    popup.style.display = 'flex';
    function dismiss() { popup.style.display = 'none'; sessionStorage.setItem(dismissKey,'1'); }
    document.getElementById('annClose').addEventListener('click', dismiss);
    document.getElementById('annOk').addEventListener('click', dismiss);
  } catch (e) { console.error('Announcement error:', e); }
}
loadAnnouncement();

// Track App Install

window.addEventListener('appinstalled', (evt) => {
  console.log('[PWA] App installed');
  try {
    db.collection('analytics').add({
      type: 'pwa_install',
      timestamp: firebase.firestore.FieldValue.serverTimestamp(),
      platform: navigator.platform,
      userAgent: navigator.userAgent
    });
  } catch (e) { console.error('Analytics error:', e); }
});

// Push Notification Setup
async function setupPushNotifications(registration) {
  try {
    const messaging = firebase.messaging();
    
    // Request permission
    const permission = await Notification.requestPermission();
    if (permission !== 'granted') {
      console.log('[Push] Permission denied');
      return;
    }

    // Get FCM Token
    const token = await messaging.getToken({
      serviceWorkerRegistration: registration,
      vapidKey: 'BIsS-7e_CrNXMUq61FA6paSYhD8pnZCQpQ' // This is a placeholder, usually generated in Firebase Console
    });

    if (token) {
      console.log('[Push] Token received');
      const user = auth.currentUser;
      if (user) {
        await db.collection('users').doc(user.uid).update({
          fcmToken: token,
          notificationsEnabled: true,
          lastTokenSync: firebase.firestore.FieldValue.serverTimestamp()
        });
      }
    }
  } catch (err) {
    console.warn('[Push] Setup failed (likely missing messaging SDK or config):', err);
  }
}