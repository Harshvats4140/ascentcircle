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



/* ── Interests chips ── */
const selectedInterests = new Set();
document.querySelectorAll('.interest-chip').forEach(chip => {
  chip.addEventListener('click', () => {
    const val = chip.dataset.val;
    if (selectedInterests.has(val)) { selectedInterests.delete(val); chip.classList.remove('selected'); }
    else                             { selectedInterests.add(val);    chip.classList.add('selected'); }
    updateProgress();
  });
});

/* ── College "Other" ── */
document.getElementById('college').addEventListener('change', function() {
  const wrap = document.getElementById('otherCollegeWrap');
  const inp  = document.getElementById('other-college');
  if (this.value === 'Other') { wrap.classList.remove('hidden'); inp.required = true; }
  else                         { wrap.classList.add('hidden');    inp.required = false; inp.value = ''; }
  updateProgress();
});

/* ── Bio char counter ── */
document.getElementById('bio').addEventListener('input', function() {
  document.getElementById('bioCount').textContent = this.value.length;
  updateProgress();
});

/* ── Live validation + progress ── */
const REQUIRED_FIELDS = ['name','email','phone','college','course','year','gender'];

function validateField(id) {
  const el  = document.getElementById(id);
  if (!el) return false;
  const val = el.value.trim();
  const checkEl = document.getElementById(id + 'Check');
  let ok = false;

  if (id === 'email') ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
  else if (id === 'phone') ok = /^\d{10,15}$/.test(val);
  else ok = val.length > 0;

  if (checkEl) {
    checkEl.className = val.length ? (ok ? 'input-check ok fas fa-check-circle' : 'input-check err fas fa-times-circle') : 'input-check';
  }
  if (val.length) {
    el.classList.toggle('valid', ok);
    el.classList.toggle('invalid', !ok);
  } else {
    el.classList.remove('valid','invalid');
  }
  return ok;
}

function updateProgress() {
  let filled = 0;
  const total = 8; // 7 required + interests optional bonus

  REQUIRED_FIELDS.forEach(id => { if (validateField(id)) filled++; });
  if (selectedInterests.size > 0) filled++;

  const pct = Math.round((filled / total) * 100);
  const fillEl = document.getElementById('progressFill');
  const pctEl = document.getElementById('progressPct');
  if (fillEl) fillEl.style.width = pct + '%';
  if (pctEl) pctEl.textContent = pct + '%';
}

REQUIRED_FIELDS.forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('input', updateProgress);
  if (el) el.addEventListener('change', updateProgress);
});

/* ── Form message ── */
function showMsg(type, message) {
  const el = document.getElementById('formMsg');
  if (!el) return;
  el.className = `form-msg show ${type}`;
  el.innerHTML = `<i class="fas ${type==='error'?'fa-exclamation-circle':'fa-check-circle'}"></i><span></span>`;
  el.querySelector("span").textContent = message;
}

/* ── Prefill account details ── */
auth.onAuthStateChanged(async user => {
  if (!user) { window.location.href = 'login.html'; return; }
  
  if (!user.email && !user.phoneNumber) {
    window.location.href = 'login.html';
    return;
  }

  if (user.email) {
    document.getElementById('email').value = user.email;
    document.getElementById('email').readOnly = true;
  }
  if (user.displayName) document.getElementById('name').value = user.displayName;

  try {
    const doc = await db.collection('users').doc(user.uid).get();
    if (doc.exists) {
      const d = doc.data();
      if (d.name)   document.getElementById('name').value  = d.name;
      if (!user.email && d.email) document.getElementById('email').value = d.email;
      if (d.phone) document.getElementById('phone').value = String(d.phone).replace(/^\+91(?=\d{10}$)/, '');
      if (d.gender) document.getElementById('gender').value = d.gender;
      if (d.year)   document.getElementById('year').value  = d.year;
      if (d.course) document.getElementById('course').value = d.course;
      if (d.bio)    { document.getElementById('bio').value = d.bio; document.getElementById('bioCount').textContent = d.bio.length; }
      if (d.linkedin) document.getElementById('linkedin').value = d.linkedin;
      if (d.github)   document.getElementById('github').value   = d.github;
      if (d.instagram)document.getElementById('instagram').value = d.instagram;

      if (d.college) {
        if (d.college === 'Chandigarh University') {
          document.getElementById('college').value = 'Chandigarh University';
        } else {
          document.getElementById('college').value = 'Other';
          document.getElementById('other-college').value = d.college;
          document.getElementById('otherCollegeWrap').classList.remove('hidden');
        }
      }

      if (Array.isArray(d.interests)) {
        d.interests.forEach(val => {
          selectedInterests.add(val);
          const chip = document.querySelector(`.interest-chip[data-val="${val}"]`);
          if (chip) chip.classList.add('selected');
        });
      }
    }
  } catch (e) { console.warn('Prefill error:', e); }

  updateProgress();
});

/* ── Form Submit ── */
document.getElementById('profile-form').addEventListener('submit', async function(e) {
  e.preventDefault();

  const name      = document.getElementById('name').value.trim();
  const email     = document.getElementById('email').value.trim();
  const phone     = document.getElementById('phone').value.trim();
  const gender    = document.getElementById('gender').value;
  const year      = document.getElementById('year').value;
  const course    = document.getElementById('course').value;
  const bio       = document.getElementById('bio').value.trim();
  const linkedin  = document.getElementById('linkedin').value.trim();
  const github    = document.getElementById('github').value.trim();
  const instagram = document.getElementById('instagram').value.trim();

  let college = document.getElementById('college').value;
  if (college === 'Other') college = document.getElementById('other-college').value.trim();

  if (!name) { showMsg('error','Full name is required.'); return; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { showMsg('error','Enter a valid email address.'); return; }
  if (!/^\d{10,15}$/.test(phone)) { showMsg('error','Enter a valid 10–15 digit phone number.'); return; }
  if (!gender) { showMsg('error','Please select your gender.'); return; }
  if (!year || !course || !college) { showMsg('error','Please fill all academic fields.'); return; }

  const user = auth.currentUser;
  if (!user) { showMsg('error','Session expired. Redirecting to login…'); setTimeout(() => window.location.href = 'login.html', 1500); return; }

  const btn = document.getElementById('submitBtn');
  btn.disabled = true;
  btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Saving…';

  try {
    await user.updateProfile({ displayName: name });

    const data = {
      uid:       user.uid,
      name,
      email,
      phone,
      gender,
      college,
      course,
      year,
      bio:       bio || '',
      interests: [...selectedInterests],
      linkedin:  linkedin  || '',
      github:    github    || '',
      instagram: instagram || '',
      profileComplete: true,
      updatedAt:  firebase.firestore.FieldValue.serverTimestamp(),
    };

    await db.collection('users').doc(user.uid).set(data, { merge: true });

    if (!user.emailVerified) {
      if (!user.email) await user.updateEmail(email);
      showMsg('success', 'Profile saved. Check your inbox to verify your email.');
      setTimeout(() => window.location.href = 'verify-email.html', 1800);
      return;
    }

    showMsg('success', 'Profile saved! Taking you to your dashboard…');
    setTimeout(() => window.location.href = 'dashboard.html', 1800);
  } catch (err) {
    console.error('Profile Save Error:', err);
    let msg = 'Could not save profile. Please try again.';
    if (err.code === 'permission-denied') msg = 'Permission denied. Please ensure you have verified your email.';
    else if (err.code === 'unavailable') msg = 'Network error. Please check your connection.';
    else if (err.message) msg = err.message;
    
    showMsg('error', msg);
    btn.disabled = false;
    btn.innerHTML = '<i class="fas fa-check-circle"></i> Save &amp; Continue';
  }
});