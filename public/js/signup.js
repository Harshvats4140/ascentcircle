let recaptchaVerifier = null;
let pendingSignup = null;
let creatingAccount = false;

/* ── Loader & Theme ── */
function hideLoader() {
  const loader = document.getElementById('page-loader');
  if (loader) {
    setTimeout(() => loader.classList.add('hide'), 800);
  }
  document.body.classList.add('loaded');
  initRecaptcha();
}
if (document.readyState === 'complete') {
  hideLoader();
} else {
  window.addEventListener('load', hideLoader);
}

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
  if (!creatingAccount && user?.emailVerified) window.location.href = 'index.html';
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

const passwordField = document.getElementById('s-password');
passwordField.addEventListener('input', () => {
  const value = passwordField.value;
  const score = value.length < 6 ? Number(Boolean(value)) :
    1 + Number(value.length >= 10) + Number(/[A-Z]/.test(value) && /[a-z]/.test(value)) +
    Number(/\d/.test(value)) + Number(/[^\w]/.test(value));
  document.querySelectorAll('.strength-seg').forEach((segment, index) => {
    segment.style.backgroundColor = index < score ? (score < 3 ? 'var(--gold)' : 'var(--green)') : '';
  });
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
  if (Date.now() - (this._loadTime || 0) < 4000) {
    showMsg('sMsg', 'error', 'Please wait a moment, then select Create Account again.');
    return;
  }

  btn.disabled = true; btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Creating Account…';

  try {
    const name = document.getElementById('s-name').value.trim();
    const email = document.getElementById('s-email').value.trim();
    const phone = document.getElementById('s-phone').value.trim();
    let college = document.getElementById('s-college').value;
    if (college === 'Other') college = document.getElementById('s-other-college').value.trim();

    creatingAccount = true;
    const cred = await auth.createUserWithEmailAndPassword(email, pass);
    const user = cred.user;

    // Supabase signUp sends the first confirmation. A pending account has no session.
    const profile = {
      name, email: user.email, phone: '+91' + phone, college,
      course: document.getElementById('s-course').value,
      year: document.getElementById('s-year').value,
      gender: 'Not Specified'
    };
    if (auth.currentUser?.uid === user.uid && user.emailVerified) {
      await db.collection('users').doc(user.uid).set({ ...profile, emailVerified: true });
      window.location.href = 'index.html';
      return;
    }
    pendingSignup = user;
    try {
      localStorage.setItem('ac_pending_profile_' + user.uid, JSON.stringify(profile));
    } catch {
      showMsg('sMsg', 'success', 'You can finish your profile after signing in.');
    }
    document.getElementById('s-password').value = '';

    // 4. Success UI
    document.getElementById('sent-email').textContent = email;
    document.getElementById('signupForm').classList.add('hidden');
    document.querySelector('.progress-steps').style.display = 'none';
    document.getElementById('success-screen').classList.remove('hidden');

  } catch (err) {
    creatingAccount = false;
    btn.disabled = false; btn.innerHTML = '<i class="fas fa-user-plus"></i> Create Account';
    const msg = err.message || '';
    const msgLower = msg.toLowerCase();
    const isExisting = err.code === 'auth/email-already-in-use' || 
                       msgLower.includes('already exists') || 
                       msgLower.includes('already registered') || 
                       msgLower.includes('email in use');
    const isRateLimit = err.code === 'auth/too-many-requests' || 
                        msgLower.includes('rate limit') || 
                        msgLower.includes('over_email_send_rate_limit') ||
                        msgLower.includes('confirmation email') ||
                        msgLower.includes('error sending') ||
                        msgLower.includes('504') ||
                        msgLower.includes('500') ||
                        msgLower.includes('gateway timeout') ||
                        msgLower.includes('email service timeout') ||
                        msgLower.includes('internal server error');
    if (isExisting) {
      showMsg('sMsg', 'error', 'An account with this email already exists. Please sign in.');
    } else if (isRateLimit) {
      showMsg('sMsg', 'error', 'Could not send a confirmation email. Please wait a few minutes and try again.');
    } else {
      showMsg('sMsg', 'error', msg);
    }
  }
});

/* ── Google Sign-up Handler ── */
document.getElementById('google-signup-btn')?.addEventListener('click', async function() {
  hideMsg('sMsg');
  const btn = this;
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Connecting…';
  const provider = new firebase.auth.GoogleAuthProvider();
  try {
    const result = await auth.signInWithPopup(provider);
    const user   = result.user;
    const ref    = db.collection('users').doc(user.uid);
    const snap   = await ref.get();
    if (!snap.exists) {
      const nameVal = document.getElementById('s-name')?.value.trim() || user.displayName || '';
      const phoneVal = document.getElementById('s-phone')?.value.trim() || '';
      let college = document.getElementById('s-college')?.value || '';
      if (college === 'Other') college = document.getElementById('s-other-college')?.value.trim() || '';
      
      await ref.set({
        name: nameVal,
        email: user.email,
        phone: phoneVal ? '+91' + phoneVal : (user.phoneNumber || ''),
        college: college,
        course: document.getElementById('s-course')?.value || 'Not Specified',
        year: document.getElementById('s-year')?.value || '',
        role: 'user',
        points: 0,
        emailVerified: true,
        providerId: 'google.com',
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    }
    window.location.href = 'index.html';
  } catch (err) {
    btn.disabled = false;
    btn.innerHTML = '<svg width="18" height="18" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg"><path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.616z" fill="#4285F4"/><path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/><path d="M3.964 10.707A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.707V4.961H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.039l3.007-2.332z" fill="#FBBC05"/><path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.961L3.964 7.293C4.672 5.166 6.656 3.58 9 3.58z" fill="#EA4335"/></svg><span>Continue with Google</span>';
    const msg = err.message || '';
    const isRateLimit = err.code === 'auth/too-many-requests' || msg.toLowerCase().includes('rate limit') || msg.toLowerCase().includes('over_email_send_rate_limit');
    if (isRateLimit) {
      showMsg('sMsg', 'error', 'Sign-in rate limit reached. Please wait a few minutes and try again.');
    } else {
      showMsg('sMsg', 'error', `Google sign-in failed: ${msg}`);
    }
  }
});

/* ── Helpers ── */
function showMsg(id, type, txt) {
  const el = document.getElementById(id);
  if (!el) return;
  el.className = `form-msg show ${type}`;
  el.innerHTML = `<i class="fas fa-${type==='error'?'exclamation-circle':'check-circle'}"></i><span></span>`;
  el.querySelector("span").textContent = txt;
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
  const user = pendingSignup || auth.currentUser;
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