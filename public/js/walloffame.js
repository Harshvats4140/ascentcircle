/* ════════ FIREBASE ════════ */
/* ── Firebase initialized in js/firebase-config.js ── */
// const db = firebase.firestore();
 
/* ════════ LOADER ════════ */
window.addEventListener('load', () => {
  setTimeout(() => document.getElementById('page-loader').classList.add('hide'), 900);
  document.body.classList.add('loaded');
});
 
/* ════════ NAVBAR ════════ */
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => navbar.classList.toggle('scrolled', window.scrollY > 60), { passive: true });
document.getElementById('navToggle').addEventListener('click', () => document.getElementById('navLinks').classList.toggle('open'));
document.querySelectorAll('#navLinks a').forEach(a => a.addEventListener('click', () => document.getElementById('navLinks').classList.remove('open')));
 
/* ════════ THEME ════════ */
const themeToggle = document.getElementById('themeToggle');
const themeIcon   = document.getElementById('themeIcon');
const htmlEl      = document.documentElement;
function applyTheme(t) {
  htmlEl.setAttribute('data-theme', t);
  localStorage.setItem('ac-theme', t);
  themeIcon.className = t === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}
applyTheme(localStorage.getItem('ac-theme') || 'light');
themeToggle.addEventListener('click', () => applyTheme(htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'));
 
/* ════════ AUTH NAV ════════ */
firebase.auth().onAuthStateChanged(async u => {
  const btn = document.getElementById('nav-auth-btn');
  if (!btn) return;
  btn.innerHTML = u
    ? '<a href="dashboard.html"><i class="fas fa-tachometer-alt"></i> Dashboard</a>'
    : '<a href="login.html"><i class="fas fa-sign-in-alt"></i> Login</a>';
    
  if (u) {
    if (!u.emailVerified) {
      await firebase.auth().signOut();
      window.location.href = 'login.html';
    }
  }
});
 
/* ════════ TABS ════════ */
let loaded = { academic: false, event: false, contributor: false, org: false };
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
    document.querySelectorAll('.tab-pane').forEach(p => p.classList.remove('active'));
    btn.classList.add('active');
    const tab = btn.dataset.tab;
    document.getElementById('tab-' + tab).classList.add('active');
    if (!loaded[tab]) { loaders[tab](); loaded[tab] = true; }
    observeAnims();
  });
});
 
/* ════════ SCROLL REVEAL ════════ */
const ro = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } });
}, { threshold: 0.06, rootMargin: '0px 0px -30px 0px' });
function observeAnims() { document.querySelectorAll('.anim:not(.in)').forEach(el => ro.observe(el)); }
 
/* ════════ HELPERS ════════ */
function initials(name) { return (name || '?').split(' ').map(w => w[0]).join('').slice(0, 2).toUpperCase(); }
function esc(s) { return String(s || '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); }
function prizeClass(p) {
  const v = (p || '').toLowerCase();
  if (v.includes('first') || v.includes('1st') || v.includes('gold')) return 'p-gold';
  if (v.includes('second') || v.includes('2nd') || v.includes('silver')) return 'p-silver';
  if (v.includes('third') || v.includes('3rd') || v.includes('bronze')) return 'p-bronze';
  return 'p-special';
}
function toWebpAsset(url) {
  const s = String(url || '').trim();
  if (/^\/?assets\/images\/.+\.(?:jpe?g|png)$/i.test(s) && !/ascentcirclelogo\.png$/i.test(s)) {
    return s.replace(/\.(?:jpe?g|png)$/i, '.webp');
  }
  return s;
}
function photoEl(url, name, photoClass, fbClass) {
  const src = toWebpAsset(url);
  if (src) return `<img src="${esc(src)}" alt="${esc(name)}" class="${photoClass}" loading="lazy" decoding="async" onerror="this.outerHTML='<div class=\\'${fbClass}\\'>${initials(name)}</div>'">`;
  return `<div class="${fbClass}">${initials(name)}</div>`;
}

function wofPhotos(record) {
  const values = Array.isArray(record?.photos) ? record.photos : [record?.photo || record?.imageUrl || record?.imgPathRef];
  return [...new Set(values.map(photo => toWebpAsset(photo)).filter(Boolean))];
}
function wofPhotoGallery(record, name) {
  const photos = wofPhotos(record);
  if (photos.length < 2) return '';
  return `<div class="wof-photo-gallery" aria-label="${photos.length} photos">${photos.map((photo, index) => `<img src="${esc(photo)}" alt="${esc(name)} photo ${index + 1}" loading="lazy" decoding="async" onerror="this.remove()">`).join('')}</div>`;
}

let wofLightboxImages = [];
let wofLightboxIndex = 0;
function ensureWofLightbox() {
  if (document.getElementById('wofLightbox')) return;
  const lightbox = document.createElement('div');
  lightbox.id = 'wofLightbox';
  lightbox.className = 'wof-lightbox';
  lightbox.innerHTML = '<button class="wof-lightbox-close" aria-label="Close slideshow"><i class="fas fa-times"></i></button><button class="wof-lightbox-prev" aria-label="Previous photo"><i class="fas fa-chevron-left"></i></button><figure><img class="wof-lightbox-image" alt=""><figcaption class="wof-lightbox-caption"></figcaption></figure><button class="wof-lightbox-next" aria-label="Next photo"><i class="fas fa-chevron-right"></i></button>';
  document.body.appendChild(lightbox);
  const close = () => lightbox.classList.remove('open');
  const move = step => {
    if (!wofLightboxImages.length) return;
    wofLightboxIndex = (wofLightboxIndex + step + wofLightboxImages.length) % wofLightboxImages.length;
    const item = wofLightboxImages[wofLightboxIndex];
    lightbox.querySelector('.wof-lightbox-image').src = item.src;
    lightbox.querySelector('.wof-lightbox-image').alt = item.alt;
    lightbox.querySelector('.wof-lightbox-caption').textContent = `${wofLightboxIndex + 1} / ${wofLightboxImages.length}`;
  };
  lightbox.querySelector('.wof-lightbox-close').addEventListener('click', close);
  lightbox.querySelector('.wof-lightbox-prev').addEventListener('click', () => move(-1));
  lightbox.querySelector('.wof-lightbox-next').addEventListener('click', () => move(1));
  lightbox.addEventListener('click', event => { if (event.target === lightbox) close(); });
  document.addEventListener('keydown', event => {
    if (!lightbox.classList.contains('open')) return;
    if (event.key === 'Escape') close();
    if (event.key === 'ArrowLeft') move(-1);
    if (event.key === 'ArrowRight') move(1);
  });
}
function openWofLightbox(image) {
  ensureWofLightbox();
  const card = image.closest('.achiever-card, .award-card, .contributor-card, .org-card');
  const images = card ? [...card.querySelectorAll('.ac-photo, .wof-photo-gallery img, .award-img, .award-thumb, .contributor-photo, .org-card-img')] : [image];
  wofLightboxImages = images.filter(item => item.src).map(item => ({ src: item.src, alt: item.alt || 'Wall of Fame photo' }));
  wofLightboxIndex = Math.max(0, wofLightboxImages.findIndex(item => item.src === image.src));
  const lightbox = document.getElementById('wofLightbox');
  lightbox.classList.add('open');
  lightbox.querySelector('.wof-lightbox-image').src = wofLightboxImages[wofLightboxIndex].src;
  lightbox.querySelector('.wof-lightbox-image').alt = wofLightboxImages[wofLightboxIndex].alt;
  lightbox.querySelector('.wof-lightbox-caption').textContent = `${wofLightboxIndex + 1} / ${wofLightboxImages.length}`;
}
document.addEventListener('click', event => {
  const image = event.target.closest('.ac-photo, .wof-photo-gallery img, .award-img, .award-thumb, .contributor-photo, .org-card-img');
  if (image) openWofLightbox(image);
});
 
/* ════════ HARDCODED DATA ════════ */
const hardAcademic = [
  { name:"Suraj Partap Singh Saini", cgpa:9.48, course:"Bachelor's of Computer Applications", photo:"assets/images/WALLOFFAME/suraj.webp", quote:"The competitive yet supportive spirit at The Ascent Circle pushed me to aim higher." },
  { name:"Anvi", cgpa:8.91, course:"BE CSE (General)", photo:"assets/images/WALLOFFAME/avni.webp", quote:"Being part of this community felt like having a dedicated study group always by my side." },
  { name:"Sumandeep Kaur", cgpa:8.78, course:"BE CSE", photo:"assets/images/WALLOFFAME/Suman.webp", quote:"The guidance and resources from the community helped me stay focused on my academic goals." },
];
const hardEvents = [
  {
    title: "Maths Olympiad",
    prize: "First Prize",
    team: "Harsh, Brahamjeet, Nipun",
    photo: "assets/images/WALLOFFAME/matholympiad.webp",
    description: "Secured the top spot with exceptional problem-solving skills and teamwork."
  },

  {
    title: "PPT Presentation",
    prize: "Second Prize",
    team: "Harsh",
    photo: "assets/images/WALLOFFAME/ppt-presentation.webp",
    description: "Compelling presentation showcasing excellent research and public speaking."
  },

  {
    title: "Escape The Room",
    prize: "First Prize",
    team: "Nipun, Brahamjeet, Harsh",
    photo: "assets/images/WALLOFFAME/escapetheroom.webp",
    description: "Teamwork and quick thinking led to a first prize in this challenge."
  },

  {
    title: "Think Pair Share",
    prize: "First Prize",
    team: "Saihajpreet kaur, Kashish, Kshitij",
    photo: "assets/images/WALLOFFAME/thinkpairshare.webp",
    description: "Exceptional teamwork and brilliance at Think Pair Share."
  },

  {
    title: "Hackshastra",
    prize: "First Prize",
    team: "Ishinder, Manvesh",
    photo: "assets/images/WALLOFFAME/hackshashtra.webp",
    description: "Innovative solution earned the First Prize at Hackshastra."
  },

  {
    title: "Project Expo’26",
    prize: "First Prize (Innovation Category)",
    team: "Arshmeet Singh Anand, Shaksham Sharma, Pushkar Kumar, Namish Dogra, Harshit Sirola",
    photo: "assets/images/WALLOFFAME/projectexpo.webp",
    description: "Secured first position in the innovation category at Project Expo 2026 with an outstanding project and team collaboration."
  },

  {
    title: "Hack N Win 3.0",
    prize: "2nd Runner Up",
    team: "Supreet Kaur, Aman Jain, Pankaj Garg, Isha",
    photo: "assets/images/WALLOFFAME/hacknwin.webp",
    description: "Achieved 2nd runner-up position at Hack N Win 3.0 at CGC Mohali through innovation and teamwork."
  }
];
 
/* ════════ ACADEMIC LOADER ════════ */
async function loadAcademic() {
  const el = document.getElementById('academic-content');
  if (el && window.acUI) el.innerHTML = window.acUI.skeletons('achievers', 3);
  let data = [...hardAcademic];
  try {
    const snap = await db.collection('walloffame').where('category','==','academic').get();
    snap.forEach(doc => { const d = doc.data(); data.push({ ...d, id: doc.id }); });
  } catch(e) {}
  data.sort((a, b) => b.cgpa - a.cgpa);
  document.getElementById('hs-academic').textContent = data.length || '—';
  if (!data.length) { el.innerHTML = `<div class="empty-state"><i class="fas fa-graduation-cap"></i><p>No academic achievers yet.</p></div>`; return; }
 
  // Rank config
  const barClass   = ['r1','r2','r3'];
  const ringClass  = ['gold-ring','silver-ring','bronze-ring'];
  const fbClass    = ['af-gold','af-silver','af-bronze'];
  const rbClass    = ['rb-1','rb-2','rb-3'];
  const rankLabel  = ['🥇','🥈','🥉'];
 
  el.innerHTML = '<div class="achiever-grid">' + data.map((r, i) => {
    const bar  = i < 3 ? barClass[i]  : 'rn';
    const ring = i < 3 ? ringClass[i] : '';
    const fb   = i < 3 ? fbClass[i]   : 'af-plain';
    const rb   = i < 3 ? rbClass[i]   : 'rb-n';
    const lbl  = i < 3 ? rankLabel[i] : `#${i+1}`;
    const photoHTML = r.photo
      ? `<img src="${esc(toWebpAsset(r.photo))}" alt="${esc(r.name)}" class="ac-photo ${ring}" loading="lazy" decoding="async" onerror="this.outerHTML='<div class=\\'ac-fallback ${fb}\\'>${initials(r.name)}</div>'">`
      : `<div class="ac-fallback ${fb}">${initials(r.name)}</div>`;
    return `
      <div class="achiever-card anim d${(i % 3) + 1}">
        <div class="ac-bar ${bar}"></div>
        <div class="ac-body">
          <div class="achiever-rank-badge ${rb}">${lbl}</div>
          ${photoHTML}
          ${wofPhotoGallery(r, r.name)}
          <div class="ac-name">${esc(r.name)}</div>
          <div class="ac-cgpa">${r.cgpa}</div>
          <div class="ac-course">${esc(r.course || '')}</div>
          ${r.quote ? `<div class="ac-quote">"${esc(r.quote)}"</div>` : ''}
        </div>
      </div>`;
  }).join('') + '</div>';
  observeAnims();
}
 
/* ════════ EVENT AWARDS LOADER ════════ */
async function loadEvents() {
  const el = document.getElementById('event-content');
  if (el && window.acUI) el.innerHTML = window.acUI.skeletons('wof', 3);
  let data = [...hardEvents];
  try {
    const snap = await db.collection('walloffame').where('category','==','event').get();
    snap.forEach(doc => data.push({ ...doc.data(), id: doc.id }));
  } catch(e) {}
  // Show selected label not raw total
  document.getElementById('hs-event').textContent = data.length > 0 ? data.length + '' : '—';
  if (!data.length) { el.innerHTML = `<div class="empty-state"><i class="fas fa-medal"></i><p>No event awards yet.</p></div>`; return; }
  el.innerHTML = '<div class="award-grid">' + data.map((r, i) => {
    const photos = wofPhotos(r);
    const gallery = photos.length > 1 ? `<div class="award-thumbs" aria-label="${photos.length} event photos">${photos.slice(1).map((photo, index) => `<img src="${esc(photo)}" alt="${esc(r.title)} photo ${index + 2}" class="award-thumb" loading="lazy" decoding="async" onerror="this.remove()">`).join('')}</div>` : '';
    return `
    <div class="award-card anim d${(i % 3) + 1}">
      <div class="award-img-wrap">
        ${photos[0]
          ? `<img src="${esc(photos[0])}" alt="${esc(r.title)}" class="award-img" loading="lazy" decoding="async" onerror="this.parentNode.innerHTML='<div class=\\'award-img-placeholder\\'><i class=\\'fas fa-trophy\\'></i></div>'">`
          : `<div class="award-img-placeholder"><i class="fas fa-trophy"></i></div>`}
        ${photos.length > 1 ? `<span class="award-photo-count"><i class="fas fa-images"></i> ${photos.length}</span>` : ''}
      </div>
      ${gallery}
      <div class="award-body">
        <span class="prize-badge ${prizeClass(r.prize)}"><i class="fas fa-medal"></i> ${esc(r.prize || 'Award')}</span>
        <div class="award-title">${esc(r.title)}</div>
        ${r.team ? `<div class="award-team"><i class="fas fa-users" style="color:var(--blue-light)"></i> ${esc(r.team)}</div>` : ''}
        <div class="award-desc">${esc(r.description || '')}</div>
      </div>
    </div>`;
  }).join('') + '</div>';
  observeAnims();
}
 
/* ════════ CONTRIBUTORS LOADER ════════ */
const hardContributors = [
//   {
//     name: 'Harsh',
//     role: 'Founder',
//     photo: 'assets/images/harshimg.jpg',
//     description: 'Visionary founder of The Ascent Circle, driving community growth, mentorship programs, and student success initiatives.'
//   },
//   {
//     name: 'Brahamjeet Singh',
//     role: 'Graphic Design Lead',
//     photo: 'assets/images/brahamjeetimg.jpg',
//     description: 'Leading all creative and visual work, maintaining brand consistency across events, campaigns, and digital platforms.'
//   },
//   {
//     name: 'Sreekesh Das',
//     role: 'Social Media Lead',
//     photo: 'assets/images/sreekeshimg.jpg',
//     description: 'Managing the community\'s online presence and creating engaging content that inspires and grows the audience.'
//   },
//   {
//     name: 'Rohit',
//     role: 'HR of Community',
//     photo: 'assets/images/rohitimg.jpg',
//     description: 'Keeping the community active, engaged, and ensuring smooth team coordination and member support.'
//   },
//   {
//     name: 'Kshitij',
//     role: 'Partnerships Lead',
//     photo: 'assets/images/kshitijimg.jpg',
//     description: 'Building strategic partnerships and collaborations that bring valuable opportunities to community members.'
//   }
];
 
async function loadContributors() {
  const el = document.getElementById('contributor-content');
  if (el && window.acUI) el.innerHTML = window.acUI.skeletons('achievers', 3);
  // Start with hardcoded contributors
  let data = [...hardContributors];
 
  // Run walloffame contributors and top active users queries in parallel
  const [wofSnapRes, usersSnapRes] = await Promise.allSettled([
    db.collection('walloffame').where('category', '==', 'contributor').get(),
    db.collection('users').orderBy('activeness', 'desc').limit(3).get()
  ]);

  if (wofSnapRes.status === 'fulfilled') {
    wofSnapRes.value.forEach(doc => {
      const d = doc.data();
      if (!data.find(x => x.name === d.name)) data.push({ ...d, id: doc.id });
    });
  }

  if (usersSnapRes.status === 'fulfilled') {
    usersSnapRes.value.forEach(doc => {
      const d = doc.data();
      if (!d.name) return;
      if (!data.find(x => x.name === d.name)) {
        data.push({
          name: d.name,
          role: 'Active Member',
          photo: d.photoURL || '',
          eventPhoto: '',
          description: 'Recognised for outstanding community engagement, helping peers, and actively contributing to The Ascent Circle.'
        });
      }
    });
  }
 
  // Show only top 3 contributors
  data = data.slice(0, 3);
 
  document.getElementById('hs-contrib').textContent = data.length > 0 ? 'Top ' + data.length : '—';
 
  if (!data.length) {
    el.innerHTML = window.acUI
      ? window.acUI.emptyState({
          icon: 'fas fa-hands-helping',
          title: 'No featured contributors yet',
          description: 'Active community contributors and top Aura XP earners will be spotlighted here.'
        })
      : `<div class="empty-state"><i class="fas fa-hands-helping"></i><p>No contributors featured yet.</p></div>`;
    return;
  }
 
  el.innerHTML = '<div class="contributor-grid">' + data.map((r, i) => `
    <div class="contributor-card anim d${(i % 3) + 1}" style="padding:0;text-align:center;overflow:hidden;">
      ${r.eventPhoto
        ? `<div class="contributor-img-wrap"><img src="${esc(toWebpAsset(r.eventPhoto))}" alt="${esc(r.name)}" class="contributor-img" loading="lazy" decoding="async" onerror="this.parentNode.style.display='none'"></div>`
        : ''}
      <div style="padding:1.6rem 1.4rem;">
        ${r.photo
          ? `<img src="${esc(toWebpAsset(r.photo))}" alt="${esc(r.name)}" class="contributor-photo" loading="lazy" decoding="async" onerror="this.outerHTML='<div class=\\'contributor-fallback\\'>${initials(r.name)}</div>'">`
          : `<div class="contributor-fallback">${initials(r.name)}</div>`}
        ${wofPhotoGallery(r, r.name)}
        <div class="contributor-name">${esc(r.name)}</div>
        <span class="contributor-role-badge"><i class="fas fa-star fa-xs"></i> ${esc(r.role || 'Contributor')}</span>
        <div class="contributor-desc">${esc(r.description || '')}</div>
      </div>
    </div>`).join('') + '</div>';
  observeAnims();
}
 
/* ════════ ORG HONOURS — HARDCODED ════════ */
const hardOrg = [
  // {
  //   title: 'Community Partner — Bharat Tech Hackathon',
  //   organisation: 'Uniques Community, SVIET College',
  //   description: 'Received a memento as an official Community Partner for the Bharat Tech Hackathon, recognising The Ascent Circle\'s contribution in mobilising student participation and spreading awareness.',
  //   year: '2025',
  //   type: 'partnership',
  //   badge: 'Community Partner',
  //   icon: '🤝',
  //   photo: 'assets/images/WALLOFFAME/bharat_tech_hackathon.jpg'
  // },
  // {
  //   title: 'Community Honour — Tamboobaba Recognition',
  //   organisation: 'Tamboobab, CGC College',
  //   description: 'Honoured by Tamboobab at CGC College for our collaborative efforts in supporting student-led initiatives and fostering a spirit of innovation and community growth.',
  //   year: '2025',
  //   type: 'recognition',
  //   badge: 'Community Honour',
  //   icon: '🏆',
  //   photo: 'assets/images/WALLOFFAME/tamboobab_cgc.jpg'
  // }
];
 
/* ════════ ORG HONOURS LOADER ════════ */
const iconMap = { recognition:'🏆', partnership:'🤝', award:'🌟', excellence:'💎', innovation:'💡', leadership:'👑', hackathon:'💻', scholarship:'📚', mentor:'🧑‍🏫', sponsor:'💰' };
 
function badgeColorClass(type) {
  const t = (type || '').toLowerCase();
  if (t === 'partnership')  return 'p-gold';
  if (t === 'recognition')  return 'p-special';
  if (t === 'excellence')   return 'p-gold';
  if (t === 'innovation')   return 'p-silver';
  return 'p-special';
}
 
function buildOrgCard(r, i) {
  const icon = r.icon || iconMap[Object.keys(iconMap).find(k => (r.title || '').toLowerCase().includes(k))] || '🏅';
  const badge = r.badge || r.type || 'Honour';
  const bClass = badgeColorClass(r.type);
  const imgBlock = r.photo
    ? `<div class="org-card-img-wrap"><img src="${esc(toWebpAsset(r.photo))}" alt="${esc(r.title)}" class="org-card-img" loading="lazy" decoding="async" onerror="this.parentNode.style.display='none'"></div>${wofPhotoGallery(r, r.title)}`
    : '';
  return `
    <div class="org-card anim d${(i % 3) + 1}">
      ${imgBlock}
      <div class="org-card-body">
        <div class="org-icon">${icon}</div>
        <div style="flex:1;min-width:0;">
          <span class="prize-badge ${bClass}" style="margin-bottom:0.5rem;display:inline-flex;align-items:center;gap:0.3rem;padding:0.22rem 0.7rem;border-radius:50px;font-size:0.7rem;font-weight:700;">
            <i class="fas fa-ribbon"></i> ${esc(badge)}
          </span>
          <div class="org-name">${esc(r.title || 'Award')}</div>
          <div class="org-from"><i class="fas fa-building"></i> ${esc(r.organisation || r.org || 'Organisation')}</div>
          <div class="org-desc">${esc(r.description || '')}</div>
          ${r.year ? `<div class="org-year"><i class="fas fa-calendar"></i> ${esc(String(r.year))}</div>` : ''}
        </div>
      </div>
    </div>`;
}
 
/* Point-based community honours: members with top engagement get auto-featured */
async function getPointBasedHonours() {
  const results = [];
  try {
    // Top 3 members by activeness points
    const snap = await db.collection('users').orderBy('activeness', 'desc').limit(3).get();
    snap.forEach(doc => {
      const d = doc.data();
      const pts = d.activeness || 0;
      if (!d.name || pts < 10) return; // min threshold
      results.push({
        title: `Most Active Member — ${d.name}`,
        organisation: 'The Ascent Circle Community',
        description: `Awarded for achieving ${pts} engagement points through consistent contributions, answering queries, sharing resources, and supporting peers.`,
        year: new Date().getFullYear().toString(),
        type: 'excellence',
        badge: `⭐ ${pts} Points`,
        icon: '🌟',
        _pointBased: true
      });
    });
  } catch(e) {}
  return results;
}
 
async function loadOrg() {
  const el = document.getElementById('org-content');
  el.innerHTML = '<div class="loading-wrap"><i class="fas fa-spinner spin"></i></div>';
 
  // 1. Start with hardcoded data
  let data = [...hardOrg];
 
  // 2. Merge Firestore community honours (admin-added)
  try {
    const snap = await db.collection('walloffame').where('category','==','community').get();
    snap.forEach(doc => {
      const d = doc.data();
      // Avoid duplicates by title
      if (!data.find(x => x.title === d.title)) {
        data.push({ ...d, id: doc.id });
      }
    });
  } catch(e) {}
 
  // 3. Append point-based auto-honours
  const pointBased = await getPointBasedHonours();
  pointBased.forEach(pb => {
    if (!data.find(x => x.title === pb.title)) data.push(pb);
  });
 
  document.getElementById('hs-org').textContent = data.length;
 
  if (!data.length) {
    el.innerHTML = `<div class="empty-state"><i class="fas fa-award"></i><p>No community honours yet.</p></div>`;
    return;
  }
 
  // Separate hardcoded/admin from point-based for visual grouping
  const official   = data.filter(r => !r._pointBased);
  const pointHonours = data.filter(r => r._pointBased);
 
  let html = '';
 
  if (official.length) {
    html += `<div class="org-grid" style="margin-bottom:${pointHonours.length ? '2.5rem' : '0'};">` +
      official.map((r, i) => buildOrgCard(r, i)).join('') +
    `</div>`;
  }
 
  if (pointHonours.length) {
    html += `
      <div style="margin-bottom:1.2rem;">
        <span class="sec-eyebrow">Engagement Recognition</span>
        <h3 style="font-family:var(--f-display);font-size:1.3rem;color:var(--navy);margin-bottom:0.4rem;">Point-Based Spotlights</h3>
        <p style="font-size:0.85rem;color:var(--muted);">Auto-awarded to our most active community members based on engagement points.</p>
      </div>
      <div class="org-grid">` +
        pointHonours.map((r, i) => buildOrgCard(r, i)).join('') +
      `</div>`;
  }
 
  el.innerHTML = html;
  observeAnims();
}
 
/* ════════ LOADER MAP ════════ */
const loaders = { academic: loadAcademic, event: loadEvents, contributor: loadContributors, org: loadOrg };
 
/* ════════ INIT: load first tab ════════ */
loadAcademic().then(() => { loaded.academic = true; observeAnims(); });