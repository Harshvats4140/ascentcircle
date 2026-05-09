/* ── Firebase initialized in js/firebase-config.js ── */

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

/* ── Password toggle ── */
document.addEventListener('click', e => {
  const toggle = e.target.closest('.pass-toggle');
  if (!toggle) return;
  const inputId = toggle.getAttribute('data-target') || 'login-password';
  const input = document.getElementById(inputId);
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

/* ── Helpers ── */
function isEmail(s)  { return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s); }

function showMsg(type, html) {
  const el = document.getElementById('formMsg');
  el.className = `form-msg show ${type}`;
  el.innerHTML = `<i class="fas ${type === 'error' ? 'fa-exclamation-circle' : 'fa-check-circle'}"></i><span>${html}</span>`;
}
function hideMsg() { document.getElementById('formMsg').classList.remove('show'); }

function setLoading(loading) {
  const btn = document.getElementById('loginBtn');
  btn.disabled = loading;
  btn.innerHTML = loading
    ? '<i class="fas fa-circle-notch fa-spin"></i> Signing in…'
    : '<i class="fas fa-sign-in-alt"></i> Sign In';
}

/* ── Redirect after login ── */
async function handleLogin(user) {
  if (!user) return;
  
  // Verification Check: All accounts MUST have a verified email
  if (user.email && !user.emailVerified) {
    window.location.href = 'verify-email.html';
    return;
  }
  
  setLoading(true);
  try {
    const ref = db.collection('users').doc(user.uid);
    const doc = await ref.get();
    
    // Track Activity
    await ref.update({
      lastLogin: firebase.firestore.FieldValue.serverTimestamp(),
      activityCount: firebase.firestore.FieldValue.increment(1)
    }).catch(() => {}); // Ignore if doc doesn't exist yet (handled in complete-profile)

    if (doc.exists) {
      const d = doc.data();
      if (d.role === 'admin' || d.role === 'team') { window.location.href = 'ascent.html'; return; }
      
      // Strict Mandatory Fields Check: name, phone, year, course, college, gender
      const isComplete = d.name && d.phone && d.year && d.course && d.college && d.gender;
      
      // Phone users who haven't added/verified an email yet are sent to complete-profile
      if (!isComplete || (!user.emailVerified && !d.email)) {
        window.location.href = 'complete-profile.html';
        return;
      }
      window.location.href = 'index.html';
    } else {
      window.location.href = 'complete-profile.html';
    }
  } catch (err) {
    console.error('Login Redirect Error:', err);
    window.location.href = 'index.html';
  }
}


/* ── Form submit ── */
document.getElementById('login-form').addEventListener('submit', async function(e) {
  e.preventDefault();
  hideMsg();
  const identifier = document.getElementById('login-identifier').value.trim();
  const password   = document.getElementById('login-password').value;

  if (!identifier || !password) { showMsg('error', 'Please fill all fields.'); return; }

  // Check if they are trying to use a phone number
  if (!identifier.includes('@') && /^\d{5,}/.test(identifier)) {
    showMsg('error', 'Phone login is disabled. Please sign in with your email address or Google.');
    return;
  }

  if (!isEmail(identifier)) {
    showMsg('error', 'Please enter a valid email address.');
    return;
  }

  const email = identifier;

  setLoading(true);
  try {
    const persistence = document.getElementById('rememberMe').checked
      ? firebase.auth.Auth.Persistence.LOCAL
      : firebase.auth.Auth.Persistence.SESSION;
    await auth.setPersistence(persistence);
    const cred = await auth.signInWithEmailAndPassword(email, password);
    const user = cred.user;
    if (isEmail(identifier) && !user.emailVerified) {
      window.location.href = 'verify-email.html';
      return;
    }
    await handleLogin(user);
  } catch (err) {
    setLoading(false);
    const code = err.code;
    if (['auth/user-not-found','auth/wrong-password','auth/invalid-credential'].includes(code)) {
      showMsg('error', `Invalid credentials. Not registered? <a href="signup.html">Create an account</a>.`);
    } else if (code === 'auth/too-many-requests') {
      showMsg('error', 'Too many attempts. Please wait a moment and try again.');
    } else {
      showMsg('error', 'Something went wrong. Please try again.');
    }
  }
});

/* ── Google login ── */
document.getElementById('google-login-btn').addEventListener('click', async function() {
  hideMsg();
  this.disabled = true;
  this.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Connecting…';
  const provider = new firebase.auth.GoogleAuthProvider();
  try {
    const result = await auth.signInWithPopup(provider);
    const user   = result.user;
    const ref    = db.collection('users').doc(user.uid);
    const snap   = await ref.get();
    if (!snap.exists) {
      await ref.set({
        name: user.displayName || '',
        email: user.email,
        phone: user.phoneNumber || '',
        role: 'user',
        points: 0,
        year: '',
        course: 'Not Specified',
        providerId: 'google.com',
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    }
    await handleLogin(user);
  } catch (err) {
    showMsg('error', `Google sign-in failed: ${err.message}`);
    this.disabled = false;
    this.innerHTML = '<img src="https://www.gstatic.com/firebasejs/ui/2.0.0/images/auth/google.svg" style="width:18px"> Continue with Google';
  }
});


function openFP() {
  fpEmail.value = '';
  fpMsg.className = 'fp-msg';
  fpSendBtn.disabled = false;
  fpSendBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Send Reset Link';
  
  // Pre-fill if user typed email in login form
  const id = document.getElementById('login-identifier').value.trim();
  if (isEmail(id)) fpEmail.value = id;
  
  fpOverlay.classList.add('open');
  setTimeout(() => fpEmail.focus(), 100);
}
function closeFP() {
  fpOverlay.classList.remove('open');
}

document.getElementById('forgotBtn').addEventListener('click', openFP);
document.getElementById('fpClose').addEventListener('click', closeFP);
document.getElementById('fpBack').addEventListener('click', closeFP);
fpOverlay.addEventListener('click', e => { if (e.target === fpOverlay) closeFP(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') closeFP(); });

/* Send reset link */
fpSendBtn.addEventListener('click', async () => {
  fpMsg.className = 'fp-msg';
  const val = fpEmail.value.trim();
  if (!val || !isEmail(val)) {
    fpMsg.className = 'fp-msg show error';
    fpMsg.innerHTML = '<i class="fas fa-exclamation-circle"></i><span>Please enter a valid email address.</span>';
    fpEmail.focus(); return;
  }
  
  fpSendBtn.disabled = true;
  fpSendBtn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Sending…';
  
  try {
    await auth.sendPasswordResetEmail(val, { url: window.location.origin + '/login.html' });
    fpMsg.className = 'fp-msg show success';
    fpMsg.innerHTML = `<i class="fas fa-check-circle"></i><span>Reset link sent to <strong>${val}</strong>. Check your inbox (and spam folder).</span>`;
    fpSendBtn.disabled = true;
    fpSendBtn.innerHTML = '<i class="fas fa-check"></i> Sent!';
  } catch (err) {
    fpSendBtn.disabled = false;
    fpSendBtn.innerHTML = '<i class="fas fa-paper-plane"></i> Send Reset Link';
    let errMsg = 'Failed to send reset link. Please try again.';
    if (err.code === 'auth/user-not-found') errMsg = 'No account found with this email. Please <a href="signup.html" style="color:inherit;font-weight:700;">sign up</a>.';
    else if (err.code === 'auth/too-many-requests') errMsg = 'Too many requests. Please wait a few minutes and try again.';
    fpMsg.className = 'fp-msg show error';
    fpMsg.innerHTML = `<i class="fas fa-exclamation-circle"></i><span>${errMsg}</span>`;
  }
});

/* Enter key support */
fpEmail.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); fpSendBtn.click(); } });

/* ── Auto redirect if already logged in ── */
auth.onAuthStateChanged(user => {
  // Only auto-login if verified
  if (user && (user.emailVerified || user.phoneNumber)) {
    handleLogin(user);
  }
});