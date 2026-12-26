
/* Department roster from the Ascent Circle crew workbook. */
const DEPT_MEMBERS = {
  secretary: [
    { name: 'Harshvardhan', role: 'Founder', li: 'https://www.linkedin.com/in/mr-harshvardhan-4140cucse/' },
    { name: 'Brahamjeet Singh', role: 'Secretary', li: 'https://www.linkedin.com/in/brahamjeet-singh-31395b270' },
    { name: 'Yashika Garg', role: 'Joint Secretary', li: 'https://www.linkedin.com/in/yashika-garg-54b66731a/' },
  ],
  graphics: [
    { name: 'Sehaj Mahajan', role: 'Graphics Team' },
    { name: 'Mahima', role: 'Graphics Team', li: 'https://www.linkedin.com/in/mahima-mallah-856221321' },
    { name: 'Arshmeet Singh Anand', role: 'Graphics Lead', li: 'https://www.linkedin.com/in/arshmeet-singh-anand-6913-abc' },
    { name: 'Sumandeep Kaur', role: 'Graphics Team', li: 'https://www.linkedin.com/in/sumandeepkaur04' },
  ],
  anchoring: [
    { name: 'Manvesh Singh', role: 'Anchoring Lead', li: 'https://www.linkedin.com/in/manvesh-singh-dev' },
    { name: 'Kashish Jagwani', role: 'Anchoring Team' },
    { name: 'Bhavneet Kaur', role: 'Anchoring Team', li: 'https://www.linkedin.com/in/bhavneet-dhaliwal-a713a1350' },
    { name: 'Geet', role: 'Anchoring Team', li: 'https://www.linkedin.com/in/geet-pal26/' },
    { name: 'Kritika', role: 'Anchoring Team' },
    { name: 'Gyan Kaur', role: 'Anchoring Team', li: 'https://www.linkedin.com/in/gyan-kaur-1b9b84311' },
  ],
  social: [
    { name: 'Gyan Kaur', role: 'Social Media Lead', li: 'https://www.linkedin.com/in/gyan-kaur-1b9b84311' },
    { name: 'Manan Jain', role: 'Social Media Team', li: 'https://www.linkedin.com/in/manan-jain-753979373' },
    { name: 'Priyanshu', role: 'Social Media Team' },
    { name: 'Abhishek', role: 'Social Media Team' },
    { name: 'Kashish Jagwani', role: 'Social Media Team' },
  ],
  dev: [
    { name: 'Metikala Jeevan Kumar', role: 'Web Development Lead', li: 'https://www.linkedin.com/in/jeevan-kumar-000202369' },
    { name: 'Rishi', role: 'Web Development Team', li: 'https://www.linkedin.com/in/rishi~kant' },
  ],
  hr: [
    { name: 'Akshay Kumar', role: 'HR Lead', li: 'https://www.linkedin.com/in/akshaykumar90537' },
    { name: 'Geet', role: 'HR Team', li: 'https://www.linkedin.com/in/geet-pal26/' },
    { name: 'Yahnavi', role: 'HR Team', li: 'https://www.linkedin.com/in/yahnavi-946411379' },
  ],
  resource: [
    { name: 'Akshay Kumar', role: 'Resource Team', li: 'https://www.linkedin.com/in/akshaykumar90537' },
    { name: 'Sujal Thakur', role: 'Resource Lead', li: 'https://www.linkedin.com/in/sujal-thakur-7984ab237' },
    { name: 'Mahi Jain', role: 'Resource Team', li: 'https://www.linkedin.com/in/jainmahi' },
  ],
  events: [
    { name: 'Manan Jain', role: 'Events Lead', li: 'https://www.linkedin.com/in/manan-jain-753979373' },
    { name: 'Shounak Pal', role: 'Events Team' },
    { name: 'Anil', role: 'Events Team', li: 'https://www.linkedin.com/in/anil-kumar-174205337' },
    { name: 'Aditya Singh', role: 'Events Team' },
    { name: 'Atharva Sharma', role: 'Events Team' },
    { name: 'Paras Kaushik', role: 'Events Team', li: 'https://www.linkedin.com/in/paraskaushikdev' },
    { name: 'Aryan Patel', role: 'Events Team' },
  ],
};

async function loadTeamMoments() {
  const section = document.getElementById('team-moments');
  const grid = document.getElementById('teamMomentsGrid');
  if (!section || !grid) return;

  // Fetch local manifest, saved team gallery, and uploaded storage photos in parallel
  const doFetch = url => (window.acUI?.fetchDedup ? window.acUI.fetchDedup(url) : fetch(url));
  const [localRes, savedRes, uploadedRes] = await Promise.allSettled([
    doFetch('media-library.json').then(async response => {
      if (!response.ok) throw new Error(`Unable to load media library (${response.status})`);
      const { images = [] } = await response.json();
      return images
        .filter(image => /\/assets\/images\/teammoments\/team\d+\.(?:webp|jpe?g|png)$/i.test(image))
        .sort((a, b) => Number(a.match(/team(\d+)\.(?:webp|jpe?g|png)$/i)[1]) - Number(b.match(/team(\d+)\.(?:webp|jpe?g|png)$/i)[1]))
        .map(image => image.replace(/^\//, ''));
    }),
    db.collection('teamGallery').doc('main').get().then(snap => (snap.exists ? (snap.data().photos || []) : [])),
    (async () => {
      if (typeof supabaseClient === 'undefined' || !supabaseClient) return [];
      const bucket = supabaseClient.storage.from('media-library');
      const { data, error } = await bucket.list('admin-uploads', { limit: 1000, sortBy: { column: 'name', order: 'asc' } });
      if (error) throw error;
      return (data || [])
        .filter(file => file.name)
        .map(file => bucket.getPublicUrl(`admin-uploads/${file.name}`).data.publicUrl);
    })()
  ]);

  const localPhotos = localRes.status === 'fulfilled' ? localRes.value : [];
  const savedPhotos = savedRes.status === 'fulfilled' ? savedRes.value : [];
  const uploadedPhotos = uploadedRes.status === 'fulfilled' ? uploadedRes.value : [];
  if (localRes.status === 'rejected') console.warn('Local team moments unavailable', localRes.reason);
  if (savedRes.status === 'rejected') console.warn('Saved team gallery unavailable', savedRes.reason);
  if (uploadedRes.status === 'rejected') console.warn('Uploaded media library unavailable', uploadedRes.reason);

  const normalizePhotoPath = photo => {
    const clean = photo.startsWith('/') ? photo.slice(1) : photo;
    if (/^assets\/images\/.+\.(?:jpe?g|png)$/i.test(clean) && !/ascentcirclelogo\.png$/i.test(clean)) {
      return clean.replace(/\.(?:jpe?g|png)$/i, '.webp');
    }
    return clean;
  };
  teamGalleryPhotosList = [...new Set([...localPhotos, ...savedPhotos, ...uploadedPhotos].map(normalizePhotoPath))];
  if (!teamGalleryPhotosList.length) return;

  grid.innerHTML = teamGalleryPhotosList.map((photo, index) => `<button type="button" class="team-moment moment-${index % 7}" data-index="${index}"><img src="${photo}" alt="The Ascent Circle team moment ${index + 1}" loading="lazy" decoding="async" onerror="this.parentElement.remove()"><span><i class="fas fa-camera"></i> Team moment ${index + 1}</span></button>`).join('');
  section.hidden = false;
  grid.querySelectorAll('.team-moment').forEach(button => button.addEventListener('click', () => openTeamGalleryLightbox(Number(button.dataset.index))));
}
let teamGalleryPhotosList = [];
let teamGalleryIndex = 0;
function openTeamGalleryLightbox(index) {
  const lightbox = document.getElementById('teamGalleryLightbox');
  if (!lightbox || !teamGalleryPhotosList.length) return;
  teamGalleryIndex = (index + teamGalleryPhotosList.length) % teamGalleryPhotosList.length;
  const image = lightbox.querySelector('img');
  image.src = teamGalleryPhotosList[teamGalleryIndex];
  image.alt = `The Ascent Circle team moment ${teamGalleryIndex + 1}`;
  lightbox.querySelector('.team-gallery-counter').textContent = `${teamGalleryIndex + 1} / ${teamGalleryPhotosList.length}`;
  lightbox.classList.add('open');
}
function moveTeamGallery(step) { openTeamGalleryLightbox(teamGalleryIndex + step); }
function closeTeamGalleryLightbox() { document.getElementById('teamGalleryLightbox')?.classList.remove('open'); }
const teamGalleryLightbox = document.createElement('div');
teamGalleryLightbox.id = 'teamGalleryLightbox';
teamGalleryLightbox.className = 'team-gallery-lightbox';
teamGalleryLightbox.innerHTML = '<button class="team-gallery-close" aria-label="Close gallery"><i class="fas fa-times"></i></button><button class="team-gallery-prev" aria-label="Previous photo"><i class="fas fa-chevron-left"></i></button><figure><img alt=""><figcaption class="team-gallery-counter"></figcaption></figure><button class="team-gallery-next" aria-label="Next photo"><i class="fas fa-chevron-right"></i></button>';
document.body.appendChild(teamGalleryLightbox);
teamGalleryLightbox.querySelector('.team-gallery-close').addEventListener('click', closeTeamGalleryLightbox);
teamGalleryLightbox.querySelector('.team-gallery-prev').addEventListener('click', () => moveTeamGallery(-1));
teamGalleryLightbox.querySelector('.team-gallery-next').addEventListener('click', () => moveTeamGallery(1));
teamGalleryLightbox.addEventListener('click', event => { if (event.target === teamGalleryLightbox) closeTeamGalleryLightbox(); });
document.addEventListener('keydown', event => {
  if (!teamGalleryLightbox.classList.contains('open')) return;
  if (event.key === 'Escape') closeTeamGalleryLightbox();
  if (event.key === 'ArrowLeft') moveTeamGallery(-1);
  if (event.key === 'ArrowRight') moveTeamGallery(1);
});
loadTeamMoments();

/* Render dept members into panel */
function getMemberAvatar(name) {
  const lower = (name || '').trim().toLowerCase();
  const memberPhotos = {
    'abhishek': 'abhishek.webp',
    'akshay kumar': 'akshay.webp',
    'anil': 'anil.webp',
    'arshmeet singh anand': 'arshmeet.webp',
    'aryan patel': 'aryan.webp',
    'atharva sharma': 'atharva.webp',
    'bhavneet kaur': 'bhavneet.webp',
    'brahamjeet singh': 'brahamjeet.webp',
    'geet': 'geet.webp',
    'gyan kaur': 'gyan.webp',
    'harshvardhan': 'harsh.webp',
    'kashish jagwani': 'kashish.webp',
    'mahi jain': 'mahi.webp',
    'mahima': 'mahima.webp',
    'manan jain': 'manan.webp',
    'manvesh singh': 'manvesh.webp',
    'metikala jeevan kumar': 'jeevan.webp',
    'paras kaushik': 'paras.webp',
    'rishi': 'rishi.webp',
    'shounak pal': 'shounak.webp',
    'sujal thakur': 'sujal.webp',
    'sumandeep kaur': 'suman.webp',
    'yahnavi': 'yahnavi.webp',
    'yashika garg': 'yashika.webp',
  };
  const fallback = 'assets/images/ascentcirclelogo.png';
  const asset = memberPhotos[lower] ? 'assets/images/team/' + memberPhotos[lower] : fallback;
  return { asset, fallback };
}

function renderDeptMembers(deptKey) {
  const members = DEPT_MEMBERS[deptKey] || [];
  const container = document.getElementById('members-' + deptKey);
  if (!container) return;
  if (container.children.length > 0) return; // already rendered
  container.innerHTML = members.map((m, i) => {
    const avatar = getMemberAvatar(m.name);
    return `<div class="mini-card" style="animation-delay:${i * 0.06}s">
      <img class="mini-photo" src="${avatar.asset}" alt="${m.name}" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${avatar.fallback}'">
      ${m.li ? `<a href="${m.li}" target="_blank" rel="noopener noreferrer" class="mini-li" title="View ${m.name}'s LinkedIn profile" aria-label="View ${m.name}'s LinkedIn profile"><i class="fab fa-linkedin-in"></i> LinkedIn</a>` : ''}
      <div class="mini-name">${m.name}</div>
      <div class="mini-role">${m.role}</div>
    </div>`;
  }).join('');
}

/* ═══ TOGGLE DEPT PANELS ═══ */
let activeDept = null;

document.querySelectorAll('.lead-card').forEach(card => {
  card.addEventListener('click', e => {
    if (e.target.closest('.dept-close-btn') || e.target.closest('.soc-icon')) return;
    const dept = card.dataset.dept;
    if (!dept) return;
    const panel = document.getElementById('dept-' + dept);
    if (!panel) return;

    if (activeDept === dept) {
      // Close this panel
      panel.classList.remove('open');
      card.classList.remove('active-lead');
      activeDept = null;
    } else {
      // Close previous
      if (activeDept) {
        const prev = document.getElementById('dept-' + activeDept);
        if (prev) prev.classList.remove('open');
        const prevCard = document.querySelector(`[data-dept="${activeDept}"]`);
        if (prevCard) prevCard.classList.remove('active-lead');
      }
      // Open this one
      renderDeptMembers(dept);
      card.classList.add('active-lead');
      panel.classList.add('open');
      activeDept = dept;
      // Scroll panel into view
      setTimeout(() => panel.scrollIntoView({ behavior: 'smooth', block: 'start' }), 80);
    }
  });
});

/* Close buttons inside panels */
document.querySelectorAll('.dept-close-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const key = btn.dataset.close;
    const panel = document.getElementById('dept-' + key);
    if (panel) panel.classList.remove('open');
    const card = document.querySelector(`[data-dept="${key}"]`);
    if (card) card.classList.remove('active-lead');
    if (activeDept === key) activeDept = null;
  });
});

/* ═══ LOADER ═══ */
window.addEventListener('load', () => {
  setTimeout(() => document.getElementById('page-loader').classList.add('hide'), 900);
  document.body.classList.add('loaded');
});

/* ═══ NAVBAR ═══ */
const navbar = document.getElementById('navbar');
window.addEventListener('scroll', () => navbar.classList.toggle('scrolled', window.scrollY > 60), { passive: true });
document.getElementById('navToggle').addEventListener('click', () => document.getElementById('navLinks').classList.toggle('open'));
document.querySelectorAll('#navLinks a').forEach(a => a.addEventListener('click', () => document.getElementById('navLinks').classList.remove('open')));

/* ═══ THEME ═══ */
const htmlEl = document.documentElement, themeIcon = document.getElementById('themeIcon');
function applyTheme(t) {
  htmlEl.setAttribute('data-theme', t);
  localStorage.setItem('ac-theme', t);
  themeIcon.className = t === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}
applyTheme(localStorage.getItem('ac-theme') || 'dark');
document.getElementById('themeToggle').addEventListener('click', () =>
  applyTheme(htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark')
);

/* ═══ SCROLL REVEAL ═══ */
const ro = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } });
}, { threshold: 0.07, rootMargin: '0px 0px -40px 0px' });
document.querySelectorAll('.anim').forEach(el => ro.observe(el));

/* ═══ AUTH NAV ═══ */
firebase.auth().onAuthStateChanged(async user => {
  const btn = document.getElementById('nav-auth-btn');
  if (!btn) return;
  btn.innerHTML = user
    ? '<a href="dashboard.html"><i class="fas fa-tachometer-alt"></i> Dashboard</a>'
    : '<a href="login.html"><i class="fas fa-sign-in-alt"></i> Login</a>';

  if (user) {
    if (!user.emailVerified) {
      await firebase.auth().signOut();
      window.location.href = 'login.html';
    }
  }
});