/* ── Firebase initialized in js/firebase-config.js ── */

/* ── Loader ── */
function hideLoader() {
  const loader = document.getElementById('page-loader');
  if (loader) {
    setTimeout(() => loader.classList.add('hide'), 900);
  }
  document.body.classList.add('loaded');
}
if (document.readyState === 'complete') {
  hideLoader();
} else {
  window.addEventListener('load', hideLoader);
}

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
  el.innerHTML = `<i class="fas ${type === 'error' ? 'fa-exclamation-circle' : 'fa-check-circle'}"></i><span></span>`;
  el.querySelector("span").textContent = html;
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
let handlingLogin = false;
async function handleLogin(user) {
  if (!user || handlingLogin) return;
  handlingLogin = true;
  if (typeof syncPendingProfile === 'function') {
    await syncPendingProfile(user);
  }
  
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
      showMsg('error', `Invalid email or password. Please try again.`);
    } else if (code === 'auth/email-not-confirmed') {
      showMsg('error', 'Check your inbox and confirm your email before signing in.');
    } else if (code === 'auth/too-many-requests') {
      showMsg('error', 'Too many attempts. Please wait a moment and try again.');
    } else {
      showMsg('error', err.message || 'Something went wrong. Please try again.');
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
    await auth.setPersistence(document.getElementById('rememberMe').checked ? 'LOCAL' : 'SESSION');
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
    this.innerHTML = '<svg width="18" height="18" viewBox="0 0 18 18" xmlns="http://www.w3.org/2000/svg"><path d="M17.64 9.2c0-.637-.057-1.251-.164-1.84H9v3.481h4.844c-.209 1.125-.843 2.078-1.796 2.717v2.258h2.908c1.702-1.567 2.684-3.874 2.684-6.616z" fill="#4285F4"/><path d="M9 18c2.43 0 4.467-.806 5.956-2.184l-2.908-2.258c-.806.54-1.837.86-3.048.86-2.344 0-4.328-1.584-5.036-3.711H.957v2.332A8.997 8.997 0 0 0 9 18z" fill="#34A853"/><path d="M3.964 10.707A5.41 5.41 0 0 1 3.682 9c0-.593.102-1.17.282-1.707V4.961H.957A8.996 8.996 0 0 0 0 9c0 1.452.348 2.827.957 4.039l3.007-2.332z" fill="#FBBC05"/><path d="M9 3.58c1.321 0 2.508.454 3.44 1.345l2.582-2.58C13.463.891 11.426 0 9 0A8.997 8.997 0 0 0 .957 4.961L3.964 7.293C4.672 5.166 6.656 3.58 9 3.58z" fill="#EA4335"/></svg><span>Continue with Google</span>';
  }
});


function openFP() {
  fpEmail.value = '';
  fpMsg.className = 'fp-msg';
  fpSendBtn.disabled = false;
  fpSendBtn.innerHTML = '<i class="fas fa-lock"></i> Reset Password';
  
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
    fpMsg.innerHTML = `<i class="fas fa-check-circle"></i><span>Check your inbox and spam folder for the password reset link.</span>`;
    fpSendBtn.disabled = true;
    fpSendBtn.innerHTML = '<i class="fas fa-check"></i> Sent!';
  } catch (err) {
    fpSendBtn.disabled = false;
    fpSendBtn.innerHTML = '<i class="fas fa-lock"></i> Reset Password';
    let errMsg = 'Failed to send reset link. Please try again.';
    if (err.code === 'auth/user-not-found') errMsg = 'No account found with this email. Please sign up.';
    else if (err.code === 'auth/too-many-requests') errMsg = 'Too many requests. Please wait a few minutes and try again.';
    fpMsg.className = 'fp-msg show error';
    fpMsg.textContent = errMsg;
  }
});

/* Enter key support */
fpEmail.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); fpSendBtn.click(); } });

/* ── Password Reset / Recovery Handler ── */
const isRecoveryFlow = window.location.hash.includes('type=recovery') || 
                       window.location.search.includes('type=recovery') || 
                       window.location.search.includes('mode=resetPassword') ||
                       window.location.search.includes('reset=true');

if (isRecoveryFlow) {
  window.isPasswordResetFlow = true;
  const resetOverlay = document.getElementById('resetPasswordOverlay');
  if (resetOverlay) resetOverlay.classList.add('open');
}

// Password visibility toggles for Reset Modal
const rToggle1 = document.getElementById('resetPassToggle1');
if (rToggle1) {
  rToggle1.addEventListener('click', () => {
    const input = document.getElementById('resetNewPassword');
    const icon = document.getElementById('resetPassIcon1');
    if (input.type === 'password') {
      input.type = 'text';
      icon.className = 'fas fa-eye-slash';
    } else {
      input.type = 'password';
      icon.className = 'fas fa-eye';
    }
  });
}
const rToggle2 = document.getElementById('resetPassToggle2');
if (rToggle2) {
  rToggle2.addEventListener('click', () => {
    const input = document.getElementById('resetConfirmPassword');
    const icon = document.getElementById('resetPassIcon2');
    if (input.type === 'password') {
      input.type = 'text';
      icon.className = 'fas fa-eye-slash';
    } else {
      input.type = 'password';
      icon.className = 'fas fa-eye';
    }
  });
}

// Save New Password button handler
const saveResetBtn = document.getElementById('saveResetPasswordBtn');
if (saveResetBtn) {
  saveResetBtn.addEventListener('click', async () => {
    const p1 = (document.getElementById('resetNewPassword').value || '').trim();
    const p2 = (document.getElementById('resetConfirmPassword').value || '').trim();
    const msg = document.getElementById('resetModalMsg');
    msg.className = 'fp-msg';

    if (!p1 || p1.length < 6) {
      msg.className = 'fp-msg show error';
      msg.innerHTML = '<i class="fas fa-exclamation-circle"></i><span>Password must be at least 6 characters long.</span>';
      return;
    }
    if (p1 !== p2) {
      msg.className = 'fp-msg show error';
      msg.innerHTML = '<i class="fas fa-exclamation-circle"></i><span>Passwords do not match.</span>';
      return;
    }

    saveResetBtn.disabled = true;
    saveResetBtn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Updating…';

    try {
      const currentUser = auth.currentUser;
      if (currentUser && typeof currentUser.updatePassword === 'function') {
        await currentUser.updatePassword(p1);
      } else if (typeof auth.confirmPasswordReset === 'function') {
        await auth.confirmPasswordReset(null, p1);
      } else if (typeof supabaseClient !== 'undefined' && supabaseClient.auth) {
        const { error } = await supabaseClient.auth.updateUser({ password: p1 });
        if (error) throw error;
      }

      msg.className = 'fp-msg show success';
      msg.innerHTML = '<i class="fas fa-check-circle"></i><span>Password updated successfully! Redirecting to login…</span>';

      window.isPasswordResetFlow = false;
      if (window.history && window.history.replaceState) {
        window.history.replaceState({}, document.title, window.location.pathname);
      }

      setTimeout(() => {
        document.getElementById('resetPasswordOverlay').classList.remove('open');
        window.location.href = 'login.html';
      }, 1500);
    } catch (err) {
      saveResetBtn.disabled = false;
      saveResetBtn.innerHTML = '<i class="fas fa-save"></i> Save New Password';
      msg.className = 'fp-msg show error';
      msg.textContent = err.message || 'Failed to update password.';
    }
  });
}

/* ── Auto redirect if already logged in ── */
auth.onAuthStateChanged(user => {
  const isResetting = window.isPasswordResetFlow || 
                      window.location.hash.includes('type=recovery') || 
                      window.location.search.includes('type=recovery') || 
                      window.location.search.includes('mode=resetPassword') ||
                      window.location.search.includes('reset=true');
  if (isResetting) {
    const resetOverlay = document.getElementById('resetPasswordOverlay');
    if (resetOverlay) resetOverlay.classList.add('open');
    return;
  }
  // Only auto-login if verified & not in password recovery mode
  if (user && (user.emailVerified || user.phoneNumber)) {
    handleLogin(user);
  }
});
