let recaptchaVerifier = null;

/* ── Loader & Theme ── */
window.addEventListener('load', () => {
  setTimeout(() => document.getElementById('page-loader')?.classList.add('hide'), 800);
  document.body.classList.add('loaded');
  initRecaptcha();
});

const themeIcon = document.getElementById('themeIcon');
const applyTheme = (t) => {
  document.documentElement.setAttribute('data-theme', t);
  localStorage.setItem('ac-theme', t);
  if (themeIcon) themeIcon.className = t === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
};
applyTheme(localStorage.getItem('ac-theme') || 'dark');
document.getElementById('themeToggle').addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

/* ── Redirect if already verified ── */
auth.onAuthStateChanged(user => {
  if (user && user.emailVerified) window.location.href = 'index.html';
});

/* ── Password toggle ── */
document.addEventListener('click', e => {
  const toggle = e.target.closest('.pass-toggle');
  if (!toggle) return;
  const targetId = toggle.getAttribute('data-target');
  const input = document.getElementById(targetId);
  const icon = toggle.querySelector('i');
  if (input && icon) {
    if (input.type === 'password') {
      input.type = 'text';
      icon.className = 'fas fa-eye-slash';
    } else {
      input.type = 'password';
      icon.className = 'fas fa-eye';
    }
  }
});

/* ── Navigation ── */
function goStep(n) {
  document.querySelectorAll('.form-step').forEach(s => s.classList.remove('active'));
  document.getElementById(`step${n}`).classList.add('active');
  document.querySelectorAll('.prog-circle').forEach((c, i) => {
    c.classList.toggle('active', i + 1 === n);
    c.classList.toggle('done', i + 1 < n);
  });
  if (n === 3) initRecaptcha();
}

document.getElementById('next1').addEventListener('click', () => {
  const name = document.getElementById('s-name').value.trim();
  const email = document.getElementById('s-email').value.trim();
  const phone = document.getElementById('s-phone').value.trim();
  if (!name || !email || !phone) { showMsg('sMsg','error','Please fill all basic info.'); return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showMsg('sMsg','error','Invalid email.'); return; }
  
  // Advanced Phone Validation
  const phoneRes = validatePhone(phone);
  if (!phoneRes.ok) { showMsg('sMsg','error', phoneRes.msg); return; }

  hideMsg('sMsg');
  goStep(2);
});

function validatePhone(num) {
  if (!/^[6-9]\d{9}$/.test(num)) return { ok:false, msg:'Phone must be 10 digits starting with 6-9.' };
  // Pattern 1: Same digit repeated 6+ times (e.g. 9999999123)
  if (/(\d)\1{5,}/.test(num)) return { ok:false, msg:'Repetitive numbers are not allowed.' };
  // Pattern 2: 2-digit sequence repeated (e.g. 6969696969)
  if (/(..)\1{4}/.test(num)) return { ok:false, msg:'Invalid number pattern detected.' };
  // Pattern 3: Sequential
  if ("0123456789.9876543210".includes(num)) return { ok:false, msg:'Sequential numbers are not allowed.' };
  return { ok:true };
}

document.getElementById('back1').addEventListener('click', () => goStep(1));

document.getElementById('next2').addEventListener('click', () => {
  const coll = document.getElementById('s-college').value;
  const cour = document.getElementById('s-course').value;
  const year = document.getElementById('s-year').value;
  if (!coll || !cour || !year) { showMsg('sMsg','error','Please fill academic details.'); return; }
  if (coll === 'Other' && !document.getElementById('s-other-college').value.trim()) {
    showMsg('sMsg','error','Please enter your college name.'); return;
  }
  hideMsg('sMsg');
  goStep(3);
});

document.getElementById('back2').addEventListener('click', () => goStep(2));

/* ── College "Other" logic ── */
document.getElementById('s-college').addEventListener('change', function() {
  document.getElementById('s-other-wrap').style.display = this.value === 'Other' ? 'block' : 'none';
});

/* ── Unified Signup Handler ── */
document.getElementById('signupForm').addEventListener('submit', async function(e) {
  e.preventDefault();
  hideMsg('sMsg');
  const btn = document.getElementById('sSubmit');
  const pass = document.getElementById('s-password').value;

  if (pass.length < 6) { showMsg('sMsg','error','Password too short.'); return; }

  // Honeypot
  if (this['b_address'] && this['b_address'].value) return;
  // Timing
  if (Date.now() - (this._loadTime || 0) < 4000) return;

  btn.disabled = true; btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Creating Account…';

  try {
    const name = document.getElementById('s-name').value.trim();
    const email = document.getElementById('s-email').value.trim();
    const phone = document.getElementById('s-phone').value.trim();
    let college = document.getElementById('s-college').value;
    if (college === 'Other') college = document.getElementById('s-other-college').value.trim();

    // 1. Create Auth Account
    const cred = await auth.createUserWithEmailAndPassword(email, pass);
    const user = cred.user;

    // 2. Send Verification Email
    await user.sendEmailVerification();

    // 3. Save to Firestore
    await db.collection('users').doc(user.uid).set({
      name,
      email,
      phone: '+91' + phone,
      college,
      course: document.getElementById('s-course').value,
      year: document.getElementById('s-year').value,
      role: 'user',
      points: 0,
      emailVerified: false,
      providerId: 'password',
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });

    // 4. Success UI
    document.getElementById('sent-email').textContent = email;
    document.getElementById('signupForm').classList.add('hidden');
    document.querySelector('.progress-steps').style.display = 'none';
    document.getElementById('success-screen').classList.remove('hidden');

  } catch (err) {
    btn.disabled = false; btn.innerHTML = '<i class="fas fa-user-plus"></i> Create Account';
    showMsg('sMsg','error', err.message);
  }
});

/* ── Helpers ── */
function showMsg(id, type, txt) {
  const el = document.getElementById(id);
  if (!el) return;
  el.className = `form-msg show ${type}`;
  el.innerHTML = `<i class="fas fa-${type==='error'?'exclamation-circle':'check-circle'}"></i><span>${txt}</span>`;
}
function hideMsg(id) {
  const el = document.getElementById(id);
  if (el) el.classList.remove('show');
}

/* ── reCAPTCHA ── */
/* ── Verification Check ── */
document.getElementById('check-verify-btn')?.addEventListener('click', async function() {
  const user = auth.currentUser;
  if (!user) { window.location.href = 'login.html'; return; }
  
  this.disabled = true;
  this.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Checking…';
  
  try {
    await user.reload();
    if (user.emailVerified) {
      showMsg('sMsg', 'success', 'Email verified! Redirecting…');
      window.location.href = 'index.html';
    } else {
      showMsg('sMsg', 'error', 'Email still not verified. Please check your inbox and click the link.');
      this.disabled = false;
      this.innerHTML = "I've Verified, Log In";
    }
  } catch (err) {
    console.error(err);
    window.location.href = 'login.html';
  }
});

document.getElementById('resend-btn')?.addEventListener('click', async function() {
  const user = auth.currentUser;
  if (!user) return;
  this.disabled = true;
  this.textContent = 'Sending…';
  try {
    await user.sendEmailVerification();
    showMsg('sMsg', 'success', 'Verification link resent!');
  } catch (err) {
    showMsg('sMsg', 'error', 'Failed to resend link. Try again in a few minutes.');
  }
  setTimeout(() => { this.disabled = false; this.textContent = 'Resend Link'; }, 30000);
});

function initRecaptcha() {
  if (typeof firebase !== 'undefined' && !recaptchaVerifier) {
    try {
      recaptchaVerifier = new firebase.auth.RecaptchaVerifier('recaptcha-container', { size:'normal', theme:'light' });
      recaptchaVerifier.render();
    } catch(e) {}
  }
}

// Track form load time for timing check
document.querySelectorAll('form').forEach(f => f._loadTime = Date.now());