  // const auth = firebase.auth();

  /* ── LOADER ── */
  window.addEventListener('load', () => {
    setTimeout(() => document.getElementById('page-loader').classList.add('hide'), 900);
    document.body.classList.add('loaded');
  });

  /* ── THEME ── */
  const htmlEl    = document.documentElement;
  const themeIcon = document.getElementById('themeIcon');
  function applyTheme(t) {
    htmlEl.setAttribute('data-theme', t);
    localStorage.setItem('ac-theme', t);
    themeIcon.className = t === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
  }
  applyTheme(localStorage.getItem('ac-theme') || 'dark');
  document.getElementById('themeToggle').addEventListener('click', () =>
    applyTheme(htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'));

  /* ── NAVBAR ── */
  const navbar = document.getElementById('navbar');
  window.addEventListener('scroll', () => navbar.classList.toggle('scrolled', window.scrollY > 60), { passive: true });
  document.getElementById('navToggle').addEventListener('click', () => document.getElementById('navLinks').classList.toggle('open'));
  document.querySelectorAll('#navLinks a').forEach(a => a.addEventListener('click', () => document.getElementById('navLinks').classList.remove('open')));

  /* ── AUTH ── */
  auth.onAuthStateChanged(user => {
    const btn = document.getElementById('nav-auth-btn');
    if (!btn) return;
    btn.innerHTML = user
      ? '<a href="dashboard.html"><i class="fas fa-tachometer-alt"></i> Dashboard</a>'
      : '<a href="login.html"><i class="fas fa-sign-in-alt"></i> Login</a>';
  });

  /* ── SCROLL REVEAL ── */
  const ro = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } });
  }, { threshold: 0.07, rootMargin: '0px 0px -30px 0px' });
  document.querySelectorAll('.anim').forEach(el => ro.observe(el));

  /* ── STATE ── */
  let allFaqs = [], activeFilter = 'all', searchQ = '', sortMode = 'newest';
  let voted = JSON.parse(localStorage.getItem('faq_votes') || '{}');

  /* ── LOAD FAQs ── */
  async function loadFaqs() {
    const list = document.getElementById('faqList');
    try {
      const snap = await db.collection('faqs').orderBy('createdAt','desc').get();
      allFaqs = [];
      snap.forEach(doc => {
        const d = doc.data();
        if (!d.question || !d.answer || d.answer.trim().length < 3) return;
        allFaqs.push({
          id: doc.id,
          question: (d.question || '').replace(/</g,'&lt;'),
          answer:   (d.answer   || '').replace(/</g,'&lt;'),
          askedBy:  d.askedBy || '',
          date:     d.createdAt?.toDate ? d.createdAt.toDate() : null,
          helpful:  d.helpful || 0
        });
      });
      // dedupe
      const seen = new Set();
      allFaqs = allFaqs.filter(f => {
        const k = f.question.toLowerCase().trim();
        if (seen.has(k)) return false;
        seen.add(k); return true;
      });
      updateStats(); render();
    } catch {
      list.innerHTML = `<li class="empty-state"><i class="fas fa-exclamation-triangle"></i><p>Error loading FAQs. Please refresh.</p></li>`;
    }
  }

  function updateStats() {
    document.getElementById('st-total').textContent    = allFaqs.length;
    document.getElementById('st-answered').textContent = allFaqs.filter(f => f.answer).length;
    document.getElementById('st-helpful').textContent  = allFaqs.reduce((s, f) => s + (f.helpful || 0), 0);
  }

  function highlight(text, q) {
    if (!q) return text;
    return text.replace(new RegExp(`(${q.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')})`, 'gi'), '<mark>$1</mark>');
  }

  /* ── RENDER ── */
  function render() {
    const list = document.getElementById('faqList');
    let filtered = [...allFaqs];

    if (activeFilter === 'answered') filtered = filtered.filter(f => f.answer && f.answer.trim().length > 3);
    if (activeFilter === 'recent')   { const w = Date.now() - 7*24*60*60*1000; filtered = filtered.filter(f => f.date && f.date.getTime() > w); }
    if (searchQ) filtered = filtered.filter(f => f.question.toLowerCase().includes(searchQ) || f.answer.toLowerCase().includes(searchQ));

    if (sortMode === 'oldest')  filtered.sort((a,b) => (a.date?.getTime()||0) - (b.date?.getTime()||0));
    else if (sortMode === 'az') filtered.sort((a,b) => a.question.localeCompare(b.question));
    else if (sortMode === 'helpful') filtered.sort((a,b) => (b.helpful||0) - (a.helpful||0));
    else filtered.sort((a,b) => (b.date?.getTime()||0) - (a.date?.getTime()||0));

    document.getElementById('resultCount').textContent = `${filtered.length} FAQ${filtered.length !== 1 ? 's' : ''}`;

    if (!filtered.length) {
      list.innerHTML = `<li class="empty-state"><i class="fas fa-search"></i><p>${searchQ ? 'No FAQs match your search.' : 'No FAQs yet.'}</p></li>`;
      return;
    }

    list.innerHTML = '';
    filtered.forEach(faq => {
      const dateStr = faq.date ? faq.date.toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' }) : '';
      const myVote  = voted[faq.id];
      const li = document.createElement('li');
      li.className = 'faq-item anim';
      li.innerHTML = `
        <div class="faq-head">
          <div class="faq-head-left">
            <div class="faq-q-icon">Q</div>
            <div class="faq-question">${highlight(faq.question, searchQ)}</div>
          </div>
          <i class="fas fa-chevron-down faq-chevron"></i>
        </div>
        <div class="faq-body">
          <div class="faq-body-inner">
            <div class="faq-answer">${highlight(faq.answer, searchQ)}</div>
            <div class="faq-footer-divider"></div>
            <div class="faq-meta-row">
              <div class="faq-meta">
                ${faq.askedBy ? `<i class="fas fa-user"></i>${faq.askedBy}` : ''}
                ${dateStr ? `<i class="fas fa-calendar-alt" style="margin-left:.4rem"></i>${dateStr}` : ''}
              </div>
              <div class="helpful-row">
                <span class="helpful-lbl">Helpful?</span>
                <button class="helpful-btn yes ${myVote==='yes'?'voted':''}" data-id="${faq.id}" data-vote="yes">
                  <i class="fas fa-thumbs-up"></i> ${faq.helpful||0}
                </button>
                <button class="helpful-btn no ${myVote==='no'?'voted':''}" data-id="${faq.id}" data-vote="no">
                  <i class="fas fa-thumbs-down"></i>
                </button>
              </div>
            </div>
          </div>
        </div>`;
      list.appendChild(li);
    });

    // Observe new items
    list.querySelectorAll('.anim').forEach(el => ro.observe(el));

    // Accordion
    list.querySelectorAll('.faq-head').forEach(head => {
      head.addEventListener('click', () => {
        const item   = head.parentElement;
        const body   = head.nextElementSibling;
        const isOpen = item.classList.contains('open-item');

        // Close all
        document.querySelectorAll('.faq-item').forEach(i => {
          i.classList.remove('open-item');
          i.querySelector('.faq-body').style.maxHeight = null;
        });

        if (!isOpen) {
          item.classList.add('open-item');
          body.style.maxHeight = body.scrollHeight + 'px';
        }
      });
    });

    // Helpful votes
    list.querySelectorAll('.helpful-btn').forEach(btn => {
      btn.addEventListener('click', async e => {
        e.stopPropagation();
        const id = btn.dataset.id; const vote = btn.dataset.vote;
        if (voted[id]) return;
        voted[id] = vote;
        localStorage.setItem('faq_votes', JSON.stringify(voted));
        if (vote === 'yes') {
          const faq = allFaqs.find(f => f.id === id);
          if (faq) {
            faq.helpful = (faq.helpful || 0) + 1;
            btn.innerHTML = `<i class="fas fa-thumbs-up"></i> ${faq.helpful}`;
            try { await db.collection('faqs').doc(id).update({ helpful: firebase.firestore.FieldValue.increment(1) }); } catch {}
            updateStats();
          }
        }
        btn.classList.add('voted');
        btn.closest('.helpful-row').querySelectorAll('.helpful-btn').forEach(b => { if (!b.classList.contains('voted')) b.style.opacity = '.4'; });
      });
    });
  }

  /* ── EVENTS ── */
  document.getElementById('faqSearch').addEventListener('input', function() { searchQ = this.value.toLowerCase().trim(); render(); });
  document.getElementById('sortSel').addEventListener('change', function() { sortMode = this.value; render(); });
  document.getElementById('filterChips').querySelectorAll('.chip').forEach(c => {
    c.addEventListener('click', () => {
      document.querySelectorAll('.chip').forEach(x => x.classList.remove('active'));
      c.classList.add('active'); activeFilter = c.dataset.cat; render();
    });
  });

  loadFaqs();