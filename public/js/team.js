
/* ═══ DEPT MEMBER DATA ═══ */
/* Images: all girls → tanyaimg.jpg, all males → bhuvanimg.jpg */
const DEPT_MEMBERS = {
  graphics: [
    { name:'Atishay Jain',       img:'bhuvanimg', role:'Graphics Lead',    female:false, li:'https://www.linkedin.com' },
    { name:'Gyan Kaur', img:'tanyaimg',  role:'Graphic Designer', female:true,  li:'https://www.linkedin.com' },
    { name:'Arshmeet', img:'bhuvanimg',  role:'Graphic Designer', female:true,  li:'https://www.linkedin.com' },
    { name:'Mahima Mallah',      img:'tanyaimg',  role:'Graphic Designer', female:true,  li:'https://www.linkedin.com' },
    { name:'Naina Chaudhary',    img:'tanyaimg',  role:'Graphic Designer', female:true,  li:'https://www.linkedin.com' },
    { name:'Ansh',               img:'bhuvanimg', role:'Graphic Designer', female:false, li:'https://www.linkedin.com' },
    { name:'Sehaj Mahajan',      img:'bhuvanimg', role:'Graphic Designer', female:false, li:'https://www.linkedin.com' },
    { name:'Suman',              img:'tanyaimg',  role:'Graphic Designer', female:true,  li:'https://www.linkedin.com' },
    { name:'Tanureet',           img:'tanyaimg',  role:'Graphic Designer', female:true,  li:'https://www.linkedin.com' },
  ],
  social: [
    { name:'Ravisha Gulati',     img:'tanyaimg',  role:'Social Media',     female:true,  li:'https://www.linkedin.com' },
    { name:'Tosh',               img:'tanyaimg', role:'Social Media',     female:false, li:'https://www.linkedin.com' },
    { name:'Janhavi',            img:'tanyaimg',  role:'Content Creator',  female:true,  li:'https://www.linkedin.com' },
    { name:'Krrish',             img:'bhuvanimg', role:'Content Creator',  female:false, li:'https://www.linkedin.com' },
    { name:'Manan Jain',         img:'bhuvanimg', role:'Social Media',     female:false, li:'https://www.linkedin.com' },
    { name:'Priyanshu',          img:'bhuvanimg', role:'Social Media',     female:false, li:'https://www.linkedin.com' },
    { name:'Kashish',            img:'tanyaimg',  role:'Social Media',     female:true,  li:'https://www.linkedin.com' },
  ],
  dev: [
    { name:'Ashita',             img:'tanyaimg',  role:'Web Dev Lead',     female:true,  li:'https://www.linkedin.com' },
    { name:'Debashish',          img:'bhuvanimg', role:'Web Dev Lead',     female:false, li:'https://www.linkedin.com' },
  ],
  hr: [
    { name:'Geet',               img:'tanyaimg',  role:'HR Member',        female:true,  li:'https://www.linkedin.com' },
    { name:'Yanhavi',            img:'tanyaimg',  role:'HR Member',        female:true,  li:'https://www.linkedin.com' },
    { name:'Aritra',             img:'bhuvanimg', role:'HR Member',        female:false, li:'https://www.linkedin.com' },
    { name:'Rohit',              img:'bhuvanimg', role:'HR Lead',          female:false, li:'https://www.linkedin.com/in/rohit-kumar-85264a266' },
  ],
  resource: [
    { name:'Bhuvan Mehta',       img:'bhuvanimg', role:'Resource Member',  female:false, li:'https://www.linkedin.com/in/bhuvan-mehta-0602a5335' },
    { name:'Mahi Jain',          img:'tanyaimg',  role:'Resource Member',  female:true,  li:'https://www.linkedin.com' },
    { name:'Saihajpreet Kaur',   img:'tanyaimg',  role:'Resource Member',  female:true,  li:'https://www.linkedin.com' },
    { name:'Anil',               img:'bhuvanimg', role:'Resource Member',  female:false, li:'https://www.linkedin.com' },
    { name:'Akshay Kumar',       img:'bhuvanimg', role:'Resource Member',  female:false, li:'https://www.linkedin.com' },
    { name:'Mayank Agarwal',     img:'bhuvanimg', role:'Resource Member',  female:false, li:'https://www.linkedin.com/in/mayank-agarwal-077490327/' },
  ],
  partner: [
    { name:'Anil',               img:'bhuvanimg', role:'Discipline Lead',    female:false, li:'https://www.linkedin.com' },
    { name:'Shounak Pal',        img:'bhuvanimg', role:'Partnership Member', female:false, li:'https://www.linkedin.com' },
    { name:'Aarav',              img:'bhuvanimg', role:'Events Member',      female:false, li:'https://www.linkedin.com' },
  ],
  anchoring: [
    { name:'Geet',               img:'tanyaimg',  role:'Anchor',           female:true,  li:'https://www.linkedin.com' },
    { name:'Bhavneet',           img:'tanyaimg',  role:'Anchor',           female:true,  li:'https://www.linkedin.com' },
    { name:'Juhi',                img:'tanyaimg',  role:'Anchor',           female:true,  li:'https://www.linkedin.com' },
    { name:'Mehak',              img:'tanyaimg',  role:'Anchor',           female:true,  li:'https://www.linkedin.com' },
    { name:'Ravisha Gulati',     img:'tanyaimg',  role:'Anchor',           female:true,  li:'https://www.linkedin.com' },
    { name:'Supreet Kaur',     img:'tanyaimg',  role:'Anchor',           female:true,  li:'https://www.linkedin.com' },
  ],
  marketing: [
    { name:'Heman',              img:'bhuvanimg', role:'Marketing Member',   female:false, li:'https://www.linkedin.com' },
    { name:'Lakshay',            img:'bhuvanimg', role:'Marketing Member',   female:false, li:'https://www.linkedin.com' },
    { name:'Kritika',            img:'tanyaimg',  role:'Marketing Member',   female:true,  li:'https://www.linkedin.com' },
    { name:'Mahi Jain',          img:'tanyaimg',  role:'Marketing Member',   female:true,  li:'https://www.linkedin.com' },
    { name:'Saihajpreet Kaur',   img:'tanyaimg',  role:'Marketing Member',   female:true,  li:'https://www.linkedin.com' },
    { name:'Kshitij',            img:'bhuvanimg', role:'Marketing Member',   female:false, li:'https://www.linkedin.com' },
    { name:'Yatin',              img:'bhuvanimg', role:'Marketing Member',   female:false, li:'https://www.linkedin.com' },
    { name:'Atharv Sharma',      img:'bhuvanimg', role:'Marketing Member',   female:false, li:'https://www.linkedin.com' },
  ],
  secretary: [
    { name:'Bhuvan Mehta',       img:'bhuvanimg', role:'Joint Secretary',    female:false, li:'https://www.linkedin.com/in/bhuvan-mehta-0602a5335' },
    { name:'Yashika',            img:'tanyaimg',  role:'Joint Secretary',    female:true,  li:'https://www.linkedin.com' },
  ],
};

/* Render dept members into panel */
function renderDeptMembers(deptKey) {
  const members = DEPT_MEMBERS[deptKey] || [];
  const container = document.getElementById('members-' + deptKey);
  if (!container) return;
  if (container.children.length > 0) return; // already rendered
  container.innerHTML = members.map((m, i) => {
    const avatarName = encodeURIComponent(m.name);
    const avatarBg   = m.female ? 'e8295e' : '1a5fa8';
    const fallback   = `https://ui-avatars.com/api/?name=${avatarName}&background=${avatarBg}&color=fff&size=72`;
    const liHref     = m.li || 'https://www.linkedin.com';
    return `<div class="mini-card" style="animation-delay:${i * 0.06}s">
      <img class="mini-photo" src="assets/images/${m.img}.jpg" alt="${m.name}"
           onerror="this.src='${fallback}'">
      <div class="mini-name">${m.name}</div>
      <div class="mini-role">${m.role}</div>
      <a href="${liHref}" target="_blank" rel="noopener" class="mini-li" title="LinkedIn — ${m.name}">
        <i class="fab fa-linkedin-in"></i>
      </a>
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
      setTimeout(() => panel.scrollIntoView({ behavior:'smooth', block:'start' }), 80);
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
window.addEventListener('scroll', () => navbar.classList.toggle('scrolled', window.scrollY > 60), { passive:true });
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
}, { threshold:0.07, rootMargin:'0px 0px -40px 0px' });
document.querySelectorAll('.anim').forEach(el => ro.observe(el));

/* ═══ AUTH NAV ═══ */
firebase.auth().onAuthStateChanged(async user => {
  const btn = document.getElementById('nav-auth-btn');
  if (!btn) return;
  btn.innerHTML = user
    ? '<a href="dashboard.html"><i class="fas fa-tachometer-alt"></i> Dashboard</a>'
    : '<a href="login.html"><i class="fas fa-sign-in-alt"></i> Login</a>';
    
  if (user) {
    const isPhoneAccount = !!user.phoneNumber;
    if (!isPhoneAccount && !user.emailVerified) {
      await firebase.auth().signOut();
      window.location.href = 'login.html';
    }
  }
});