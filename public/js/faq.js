// ─── Firebase Init ─────────────────────────────
const firebaseConfig = {
  apiKey: "AIzaSyAJFXRelDMx_iI5TU7Ik054qfcJC5mLPk4",
  authDomain: "ascentcircle.firebaseapp.com",
  projectId: "ascentcircle",
  storageBucket: "ascentcircle.appspot.com",
  messagingSenderId: "245447766367",
  appId: "1:245447766367:web:230ff25e32df85e35006ea"
};

firebase.initializeApp(firebaseConfig);
const db = firebase.firestore();

// ─── NAV AUTH ─────────────────────────────────
const navAuthBtn = document.getElementById('nav-auth-btn');

firebase.auth().onAuthStateChanged(user => {
  if (navAuthBtn) {
    navAuthBtn.innerHTML = user
      ? '<a href="dashboard.html"><i class="fas fa-tachometer-alt"></i> Dashboard</a>'
      : '<a href="login.html"><i class="fas fa-sign-in-alt"></i> Login</a>';
  }
});

// Nav toggle
const navToggle = document.getElementById('navToggle');
if (navToggle) {
  navToggle.addEventListener('click', () => {
    document.getElementById('navLinks').classList.toggle('open');
  });
}

document.body.classList.add('loaded');

// ─── STATE ────────────────────────────────────
let allFaqs = [],
  activeFilter = 'all',
  searchQ = '',
  sortMode = 'newest';

let voted = JSON.parse(localStorage.getItem('faq_votes') || '{}');

// ─── LOAD FAQs (ONLY faqs COLLECTION) ─────────
async function loadFaqs() {
  const list = document.getElementById('faqList');

  if (!list) return;

  list.innerHTML = `
    <li class="loading-wrap">
      <i class="fas fa-spinner spin"></i>
      <p style="margin-top:.7rem;">Loading FAQs…</p>
    </li>
  `;

  try {
    const faqSnap = await db.collection('faqs')
      .orderBy('createdAt', 'desc')
      .get();

    allFaqs = [];

    faqSnap.forEach(doc => {
      const d = doc.data();

      if (!d.question || !d.answer || d.answer.trim().length < 3) return;

      allFaqs.push({
        id: doc.id,
        source: 'faqs',
        question: (d.question || '').replace(/</g, '&lt;'),
        answer: (d.answer || '').replace(/</g, '&lt;'),
        askedBy: d.askedBy || '',
        date: d.createdAt?.toDate ? d.createdAt.toDate() : null,
        helpful: d.helpful || 0
      });
    });

    // Deduplicate (safe)
    const seen = new Set();
    allFaqs = allFaqs.filter(f => {
      const key = f.question.toLowerCase().trim();
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });

    updateStats();
    render();

  } catch (e) {
    list.innerHTML = `
      <li class='empty-state'>
        <i class='fas fa-exclamation-triangle'></i>
        <p>Error loading FAQs. Please refresh.</p>
      </li>
    `;
  }
}

// ─── STATS ────────────────────────────────────
function updateStats() {
  document.getElementById('st-total').textContent = allFaqs.length;
  document.getElementById('st-answered').textContent = allFaqs.filter(f => f.answer).length;

  const totalHelpful = allFaqs.reduce((s, f) => s + (f.helpful || 0), 0);
  document.getElementById('st-helpful').textContent = totalHelpful;
}

// ─── HELPERS ──────────────────────────────────
function highlight(text, q) {
  if (!q) return text;
  const re = new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
  return text.replace(re, '<mark>$1</mark>');
}

// ─── RENDER ───────────────────────────────────
function render() {
  const list = document.getElementById('faqList');
  let filtered = [...allFaqs];

  // Filters
  if (activeFilter === 'answered') {
    filtered = filtered.filter(f => f.answer && f.answer.trim().length > 3);
  }

  if (activeFilter === 'recent') {
    const week = Date.now() - 7 * 24 * 60 * 60 * 1000;
    filtered = filtered.filter(f => f.date && f.date.getTime() > week);
  }

  // Search
  if (searchQ) {
    filtered = filtered.filter(f =>
      f.question.toLowerCase().includes(searchQ) ||
      f.answer.toLowerCase().includes(searchQ)
    );
  }

  // Sorting
  if (sortMode === 'oldest') {
    filtered.sort((a, b) => (a.date?.getTime() || 0) - (b.date?.getTime() || 0));
  } else if (sortMode === 'az') {
    filtered.sort((a, b) => a.question.localeCompare(b.question));
  } else if (sortMode === 'helpful') {
    filtered.sort((a, b) => (b.helpful || 0) - (a.helpful || 0));
  } else {
    filtered.sort((a, b) => (b.date?.getTime() || 0) - (a.date?.getTime() || 0));
  }

  document.getElementById('resultCount').textContent =
    `${filtered.length} FAQ${filtered.length !== 1 ? 's' : ''}`;

  if (!filtered.length) {
    list.innerHTML = `
      <li class="empty-state">
        <i class="fas fa-search"></i>
        <p>${searchQ ? 'No FAQs match your search.' : 'No FAQs yet.'}</p>
      </li>
    `;
    return;
  }

  list.innerHTML = '';

  filtered.forEach((faq, idx) => {
    const dateStr = faq.date
      ? faq.date.toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric'
        })
      : '';

    const myVote = voted[faq.id];

    const li = document.createElement('li');
    li.className = 'faq-item';

    li.innerHTML = `
      <div class="faq-head">
        <div class="faq-head-left">
          <div class="faq-q-icon">Q</div>
          <div class="faq-question">${highlight(faq.question, searchQ)}</div>
        </div>
        <i class="fas fa-chevron-down faq-toggle-icon"></i>
      </div>

      <div class="faq-body">
        <div class="faq-answer">${highlight(faq.answer, searchQ)}</div>

        <div class="faq-meta-row">
          <div class="faq-meta">
            ${faq.askedBy ? `<i class="fas fa-user"></i>${faq.askedBy}` : ''}
            ${dateStr ? `<i class="fas fa-calendar-alt" style="margin-left:.5rem;"></i>${dateStr}` : ''}
          </div>

          <div class="helpful-row">
            <span class="helpful-lbl">Helpful?</span>
            <button class="helpful-btn yes ${myVote === 'yes' ? 'voted' : ''}" data-id="${faq.id}" data-vote="yes">
              <i class="fas fa-thumbs-up"></i>${faq.helpful || 0}
            </button>
            <button class="helpful-btn no ${myVote === 'no' ? 'voted' : ''}" data-id="${faq.id}" data-vote="no">
              <i class="fas fa-thumbs-down"></i>
            </button>
          </div>
        </div>
      </div>
    `;

    list.appendChild(li);
  });

  // Accordion
  list.querySelectorAll('.faq-head').forEach(head => {
    head.addEventListener('click', () => {
      const body = head.nextElementSibling;
      const icon = head.querySelector('.faq-toggle-icon');

      const isOpen = body.classList.contains('open');

      document.querySelectorAll('.faq-body').forEach(b => b.classList.remove('open'));
      document.querySelectorAll('.faq-toggle-icon').forEach(i => i.classList.remove('open'));

      if (!isOpen) {
        body.classList.add('open');
        icon.classList.add('open');
      }
    });
  });

  // Helpful votes
  list.querySelectorAll('.helpful-btn').forEach(btn => {
    btn.addEventListener('click', async e => {
      e.stopPropagation();

      const id = btn.dataset.id;
      const vote = btn.dataset.vote;

      if (voted[id]) return;

      voted[id] = vote;
      localStorage.setItem('faq_votes', JSON.stringify(voted));

      if (vote === 'yes') {
        const faq = allFaqs.find(f => f.id === id);

        if (faq) {
          faq.helpful = (faq.helpful || 0) + 1;

          btn.innerHTML = `<i class="fas fa-thumbs-up"></i>${faq.helpful}`;

          try {
            await db.collection('faqs').doc(id).update({
              helpful: firebase.firestore.FieldValue.increment(1)
            });
          } catch (e) {}

          updateStats();
        }
      }

      btn.classList.add('voted');

      const row = btn.closest('.helpful-row');
      row.querySelectorAll('.helpful-btn').forEach(b => {
        if (!b.classList.contains('voted')) b.style.opacity = '.4';
      });
    });
  });
}

// ─── EVENTS ───────────────────────────────────
document.getElementById('faqSearch')?.addEventListener('input', function () {
  searchQ = this.value.toLowerCase().trim();
  render();
});

document.getElementById('sortSel')?.addEventListener('change', function () {
  sortMode = this.value;
  render();
});

document.getElementById('filterChips')?.querySelectorAll('.chip').forEach(c => {
  c.addEventListener('click', () => {
    document.querySelectorAll('.chip').forEach(x => x.classList.remove('active'));
    c.classList.add('active');
    activeFilter = c.dataset.cat;
    render();
  });
});

// ─── INIT ─────────────────────────────────────
loadFaqs();