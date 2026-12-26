/* ═══════════════════════════════════════════
   FIREBASE INIT
═══════════════════════════════════════════ */
// Firebase initialized in js/firebase-config.js


/* ═══════════════════════════════════════════
   EMAIL NOTIFICATION via EmailJS
   (Free tier — 200 emails/month)
   Setup: https://www.emailjs.com
   1. Create account → Add Gmail service
   2. Create template with variables below
   3. Replace SERVICE_ID, TEMPLATE_ID, PUBLIC_KEY
═══════════════════════════════════════════ */
const EMAILJS_SERVICE_ID  = 'service_z9j2mxs';   // e.g. 'service_abc123'
const EMAILJS_TEMPLATE_ID = 'template_0xra5lq';  // e.g. 'template_xyz'
const EMAILJS_PUBLIC_KEY  = 'y9dbk07VKhOM9KDvh';   // e.g. 'abc123XYZ'
const ADMIN_EMAIL         = 'ascentcircle.community@gmail.com';

// EmailJS script loaded lazily
let emailJsLoaded = false;
function loadEmailJS() {
  if (emailJsLoaded) return Promise.resolve();
  return new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/@emailjs/browser@3/dist/email.min.js';
    s.onload = () => {
      emailjs.init(EMAILJS_PUBLIC_KEY);
      emailJsLoaded = true;
      resolve();
    };
    document.head.appendChild(s);
  });
}

async function sendEmailNotification(type, data) {
  try {
    await loadEmailJS();

    const templateParams = {
      form_type: type,
      sender_name: data.name || data.pocName || 'Anonymous',
      sender_email: data.email || 'N/A',
      sender_phone: data.phone || 'N/A',
      message: formatEmailBody(type, data),
    };

    await emailjs.send(
      EMAILJS_SERVICE_ID,
      EMAILJS_TEMPLATE_ID,
      templateParams
    );

  } catch (err) {
    console.warn('Email notification failed:', err);
  }
}

function formatEmailBody(type, d) {
  const lines = [`Form Type: ${type.toUpperCase()}`, '─'.repeat(40)];
  for (const [k, v] of Object.entries(d)) {
    if (v && k !== 'createdAt' && k !== 'status') {
      lines.push(`${k.replace(/_/g,' ').toUpperCase()}: ${v}`);
    }
  }
  lines.push('─'.repeat(40));
  lines.push('Submitted at: ' + new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }));
  return lines.join('\n');
}


/* ═══════════════════════════════════════════
   PAGE LOADER
═══════════════════════════════════════════ */
function sanitizeString(str) {
  if (typeof str !== 'string') return str;
  return str
    .replace(/<script[^>]*>([\s\S]*?)<\/script>/gi, '') // Strip script tags completely
    .replace(/<\/?[^>]+(>|$)/g, '')                     // Strip all HTML tags
    .trim();
}

function injectMathCaptchas() {
  document.querySelectorAll('form').forEach(form => {
    if (form.querySelector('.math-captcha-wrap') || !form.querySelector('.submit-btn')) return;

    const val1 = Math.floor(Math.random() * 8) + 2;
    const val2 = Math.floor(Math.random() * 8) + 2;
    form._mathAnswer = val1 + val2;

    const wrap = document.createElement('div');
    wrap.className = 'fg math-captcha-wrap';
    wrap.style.margin = '1.2rem 0';
    wrap.innerHTML = `
      <label style="font-weight: 500; font-size: 0.85rem; color: var(--muted); display: block; margin-bottom: 0.5rem; text-align: left;">
        Security Check: What is ${val1} + ${val2}? <span class="req">*</span>
      </label>
      <input type="number" class="math-captcha-input" placeholder="Your answer" required 
             style="width: 100%; padding: 0.75rem 1rem; border-radius: 8px; border: 1px solid var(--border); background: var(--bg-card); color: var(--text); font-size: 0.95rem;">
    `;
    const btn = form.querySelector('.submit-btn');
    btn.parentNode.insertBefore(wrap, btn);
  });
}

window.addEventListener('load', () => {
  setTimeout(() => document.getElementById('page-loader').classList.add('hide'), 900);
  document.body.classList.add('loaded');
  // Initialize load time and math captchas
  document.querySelectorAll('form').forEach(f => f._loadTime = Date.now());
  injectMathCaptchas();
});


/* ═══════════════════════════════════════════
   NAVBAR SCROLL
═══════════════════════════════════════════ */
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => navbar.classList.toggle('scrolled', window.scrollY > 60), { passive: true });

/* ═══════════════════════════════════════════
   MOBILE NAV
═══════════════════════════════════════════ */
document.getElementById('navToggle').addEventListener('click', () => {
  document.getElementById('navLinks').classList.toggle('open');
});
document.querySelectorAll('#navLinks a').forEach(a => a.addEventListener('click', () => document.getElementById('navLinks').classList.remove('open')));

/* ═══════════════════════════════════════════
   DARK / LIGHT THEME TOGGLE
═══════════════════════════════════════════ */
const themeToggle = document.getElementById('themeToggle');
const themeIcon   = document.getElementById('themeIcon');
const htmlEl      = document.documentElement;

function applyTheme(theme) {
  htmlEl.setAttribute('data-theme', theme);
  localStorage.setItem('ac-theme', theme);
  themeIcon.className = theme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
  themeToggle.title = theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode';
}
// Load saved preference
applyTheme(localStorage.getItem('ac-theme') || 'dark');
themeToggle.addEventListener('click', () => {
  const next = htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
  applyTheme(next);
});

/* ═══════════════════════════════════════════
   SCROLL REVEAL
═══════════════════════════════════════════ */
const ro = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } });
}, { threshold: 0.07, rootMargin: '0px 0px -40px 0px' });
document.querySelectorAll('.anim').forEach(el => ro.observe(el));

/* ═══════════════════════════════════════════
   AUTH STATE
═══════════════════════════════════════════ */
auth.onAuthStateChanged(async user => {
  const btn = document.getElementById('nav-auth-btn');
  if (!btn) return;
  btn.innerHTML = user
    ? '<a href="dashboard.html"><i class="fas fa-tachometer-alt"></i> Dashboard</a>'
    : '<a href="login.html"><i class="fas fa-sign-in-alt"></i> Login</a>';
    
  if (user) {
    if (!user.emailVerified) {
      await auth.signOut();
      window.location.href = 'login.html';
    }
  }
});

/* ═══════════════════════════════════════════
   TABS
═══════════════════════════════════════════ */
document.querySelectorAll('.ftab').forEach(tab => {
  tab.addEventListener('click', function() {
    document.querySelectorAll('.ftab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.fpanel').forEach(p => p.classList.remove('active'));
    this.classList.add('active');
    document.getElementById('fpanel-' + this.dataset.tab).classList.add('active');
  });
});

/* ═══════════════════════════════════════════
   TOAST
═══════════════════════════════════════════ */
function showToast(msg, type = '') {
  const t = document.getElementById('toast');
  const m = document.getElementById('toast-msg');
  t.className = type ? `show ${type}` : 'show';
  m.textContent = msg;
  t.querySelector('i').className = type === 'success' ? 'fas fa-check-circle' : type === 'error' ? 'fas fa-exclamation-circle' : 'fas fa-info-circle';
  clearTimeout(t._timer);
  t._timer = setTimeout(() => t.classList.remove('show'), 4000);
}

/* ═══════════════════════════════════════════
   FORM MESSAGE HELPERS
═══════════════════════════════════════════ */
function showMsg(id, type, html) {
  const el = document.getElementById(id);
  el.className = 'form-msg ' + type;
  el.innerHTML = html;
  el.style.display = 'flex';
}
function hideMsg(id) {
  setTimeout(() => { const el = document.getElementById(id); if (el) el.style.display = 'none'; }, 7000);
}
function isValidPhone(p) { return /^\+?\d{10,15}$/.test(p.replace(/\s/g, '')); }
function esc(s) { return String(s||'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }

/* ═══════════════════════════════════════════
   CHARACTER COUNTERS
═══════════════════════════════════════════ */
[['qMsg','qCount'],['fMsg','fCount'],['pMsg','pCount'],['bMsg','bCount']].forEach(([ta,sp]) => {
  const el = document.getElementById(ta);
  const counter = document.getElementById(sp);
  if (el && counter) el.addEventListener('input', () => { counter.textContent = el.value.length; });
});

/* ═══════════════════════════════════════════
   SUBMIT HANDLER FACTORY
═══════════════════════════════════════════ */
function handleSubmit({ formId, btnId, msgId, collection, type, validate, buildData, successMsg }) {
  document.getElementById(formId).addEventListener('submit', async function(e) {
    e.preventDefault();
    const btn = document.getElementById(btnId);
    const originalHTML = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Sending…';
    // Spam check: Honeypot
    if (this['b_address'] && this['b_address'].value) {
      console.warn('Honeypot triggered');
      showMsg(msgId, 'success', `<i class="fas fa-check-circle"></i> ${successMsg}`); // Fake success
      this.reset();
      btn.disabled = false; btn.innerHTML = originalHTML;
      return;
    }

    // Spam check: Math captcha
    const mathInput = this.querySelector('.math-captcha-input');
    if (mathInput) {
      const userAns = parseInt(mathInput.value, 10);
      if (isNaN(userAns) || userAns !== this._mathAnswer) {
        showMsg(msgId, 'error', '<i class="fas fa-exclamation-circle"></i> Verification failed. Please solve the security question correctly.');
        showToast('Verification failed. Correct the security question.', 'error');
        btn.disabled = false; btn.innerHTML = originalHTML;
        return;
      }
    }

    // Spam check: Timing (too fast < 2s)
    const timeTaken = Date.now() - (this._loadTime || 0);
    if (timeTaken < 2000) {
      console.warn('Submission too fast');
      showMsg(msgId, 'error', 'Please wait a moment before submitting the form again.');
      btn.disabled = false; btn.innerHTML = originalHTML;
      return;
    }

    document.getElementById(msgId).style.display = 'none';

    // Validate
    const err = validate(this);
    if (err) {
      showMsg(msgId, 'error', `<i class="fas fa-exclamation-circle"></i> ${err}`);
      hideMsg(msgId);
      btn.disabled = false; btn.innerHTML = originalHTML;
      return;
    }

    try {
      const data = buildData(this);
      data.status = 'new';
      data.createdAt = firebase.firestore.FieldValue.serverTimestamp();
      data.type = type;

      // Anti-XSS and DB triggers bypass prevention: sanitize all input strings
      for (const key in data) {
        if (typeof data[key] === 'string') {
          data[key] = sanitizeString(data[key]);
        }
      }

      // Add current user if logged in
      const user = auth.currentUser;
      if (user) data.userId = user.uid;

      await db.collection(collection).add(data);

      // Send email notification (best-effort)
      sendEmailNotification(type, data);

      showMsg(msgId, 'success', `<i class="fas fa-check-circle"></i> ${successMsg}`);
      showToast(successMsg, 'success');
      this.reset();
      // Reset char counters
      document.querySelectorAll('.char-counter span').forEach(s => s.textContent = '0');
      hideMsg(msgId);
    } catch (error) {
      console.error(error);
      showMsg(msgId, 'error', '<i class="fas fa-exclamation-triangle"></i> Something went wrong. Please try again later.');
      showToast('Submission failed. Please try again.', 'error');
      hideMsg(msgId);
    } finally {
      btn.disabled = false;
      btn.innerHTML = originalHTML;
    }
  });
}

/* ─── Question ─── */
handleSubmit({
  formId: 'form-question', btnId: 'qBtn', msgId: 'msg-question',
  collection: 'inquiries', type: 'Question',
  validate(f) {
    if (!f['q-name'].value.trim()) return 'Full name is required.';
    if (!isValidPhone(f['q-phone'].value)) return 'Enter a valid 10-digit phone number.';
    if (!f['q-message'].value.trim()) return 'Please type your question.';
    return null;
  },
  buildData(f) {
    return {
      name:    f['q-name'].value.trim(),
      phone:   f['q-phone'].value.trim(),
      email:   f['q-email'].value.trim() || null,
      course:  f['q-course'].value.trim() || null,
      class:   f['q-class'].value.trim() || null,
      message: f['q-message'].value.trim(),
    };
  },
  successMsg: 'Thank you! Your question has been received. We\'ll respond soon.'
});

/* ─── Feedback ─── */
handleSubmit({
  formId: 'form-feedback', btnId: 'fBtn', msgId: 'msg-feedback',
  collection: 'inquiries', type: 'Feedback',
  validate(f) {
    if (!f['f-name'].value.trim()) return 'Full name is required.';
    if (!isValidPhone(f['f-phone'].value)) return 'Enter a valid 10-digit phone number.';
    if (!f['f-category'].value) return 'Please select a feedback category.';
    if (!f['f-detail'].value.trim()) return 'Please provide detailed feedback.';
    return null;
  },
  buildData(f) {
    const ratingEl = document.querySelector('input[name="rating"]:checked');
    return {
      name:        f['f-name'].value.trim(),
      phone:       f['f-phone'].value.trim(),
      email:       f['f-email'].value.trim() || null,
      rating:      ratingEl ? parseInt(ratingEl.value) : null,
      category:    f['f-category'].value,
      improvement: f['f-improve'].value.trim(),
      details:     f['f-detail'].value.trim(),
    };
  },
  successMsg: 'Thank you for your feedback! We truly appreciate it.'
});

/* ─── Partnership ─── */
handleSubmit({
  formId: 'form-proposal', btnId: 'pBtn', msgId: 'msg-proposal',
  collection: 'inquiries', type: 'Partnership Proposal',
  validate(f) {
    if (!f['p-name'].value.trim()) return 'Contact person name is required.';
    if (!isValidPhone(f['p-phone'].value)) return 'Enter a valid 10-digit phone number.';
    if (!f['p-email'].value.trim()) return 'Email is required for proposal follow-up.';
    if (!f['p-org'].value.trim()) return 'Organisation name is required.';
    if (!f['p-type'].value) return 'Please select a partnership type.';
    if (!f['p-detail'].value.trim()) return 'Please describe your proposal.';
    return null;
  },
  buildData(f) {
    return {
      pocName:      f['p-name'].value.trim(),
      phone:        f['p-phone'].value.trim(),
      email:        f['p-email'].value.trim(),
      organization: f['p-org'].value.trim(),
      partnerType:  f['p-type'].value,
      details:      f['p-detail'].value.trim(),
      website:      f['p-url'].value.trim() || null,
    };
  },
  successMsg: 'Proposal received! Our team will review and reach out within 48 hours.'
});

/* ─── Bug Report ─── */
handleSubmit({
  formId: 'form-bug', btnId: 'bBtn', msgId: 'msg-bug',
  collection: 'inquiries', type: 'Bug Report',
  validate(f) {
    if (!f['b-page'].value) return 'Please select which page or feature has the issue.';
    if (!f['b-desc'].value.trim()) return 'Please describe the issue.';
    return null;
  },
  buildData(f) {
    return {
      name:        f['b-name'].value.trim() || 'Anonymous',
      email:       f['b-email'].value.trim() || null,
      page:        f['b-page'].value,
      severity:    f['b-severity'].value,
      description: f['b-desc'].value.trim(),
      device:      f['b-device'].value.trim() || null,
      userAgent:   navigator.userAgent,
    };
  },
  successMsg: 'Bug report submitted! Our dev team will investigate. Thank you!'
});

// Track form load time for timing check
document.querySelectorAll('form').forEach(f => f._loadTime = Date.now());