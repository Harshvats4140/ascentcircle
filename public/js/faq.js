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
    if (list && window.acUI) {
      list.innerHTML = window.acUI.skeletons('list', 5);
    }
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
    } catch (err) {
      if (window.acUI?.renderErrorState) {
        window.acUI.renderErrorState(list, {
          tag: 'li',
          title: 'Could not load FAQs',
          description: err?.message || 'Unable to fetch frequently asked questions right now.',
          retryText: 'Retry FAQs',
          onRetry: loadFaqs
        });
      } else {
        list.innerHTML = `<li class="empty-state"><i class="fas fa-exclamation-triangle"></i><p>Error loading FAQs. Please refresh.</p></li>`;
      }
    }
  }

  function updateStats() {
    document.getElementById('st-total').textContent    = allFaqs.length;
    document.getElementById('st-answered').textContent = allFaqs.filter(f => f.answer).length;
    document.getElementById('st-helpful').textContent  = allFaqs.reduce((s, f) => s + (f.helpful || 0), 0);
  }

  function highlight(text, q) {
    if (!q) return acEscape(text);
    const pattern = new RegExp('(' + q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'gi');
    return text.split(pattern).map((part, i) => i % 2 ? '<mark>' + acEscape(part) + '</mark>' : acEscape(part)).join('');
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
      if (typeof list._acVirtualCleanup === 'function') list._acVirtualCleanup();
      const hasFilter = activeFilter !== 'all' || !!searchQ;
      list.innerHTML = window.acUI
        ? window.acUI.emptyState({
            tag: 'li',
            icon: hasFilter ? 'fas fa-magnifying-glass' : 'fas fa-circle-question',
            title: hasFilter ? 'No matching FAQs' : 'No FAQs published yet',
            description: hasFilter
              ? 'Try different search terms or clear your active filters to browse all answers.'
              : 'Have a question about The Ascent Circle? Reach out and we will help you out.',
            actionText: hasFilter ? 'Clear Filters' : 'Ask a Question',
            actionIcon: hasFilter ? 'fas fa-rotate-left' : 'fas fa-envelope',
            actionId: hasFilter ? 'resetFaqFiltersBtn' : undefined,
            actionHref: hasFilter ? undefined : 'contact.html'
          })
        : `<li class="empty-state"><i class="fas fa-search"></i><p>${searchQ ? 'No FAQs match your search.' : 'No FAQs yet.'}</p></li>`;
      document.getElementById('resetFaqFiltersBtn')?.addEventListener('click', () => {
        searchQ = ''; activeFilter = 'all';
        const inp = document.getElementById('faqSearch');
        if (inp) inp.value = '';
        document.querySelectorAll('#filterChips .chip').forEach(c => c.classList.toggle('active', c.dataset.cat === 'all'));
        render();
      });
      return;
    }

    const renderFaqItem = faq => {
      const dateStr = faq.date ? faq.date.toLocaleDateString('en-IN', { day:'numeric', month:'short', year:'numeric' }) : '';
      const myVote  = voted[faq.id];
      return `<li class="faq-item anim">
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
                ${faq.askedBy ? `<i class="fas fa-user"></i>${acEscape(faq.askedBy)}` : ''}
                ${dateStr ? `<i class="fas fa-calendar-alt" style="margin-left:.4rem"></i>${dateStr}` : ''}
              </div>
              <div class="helpful-row">
                <span class="helpful-lbl">Helpful?</span>
                <button type="button" class="helpful-btn yes ${myVote==='yes'?'voted':''}" data-id="${faq.id}" data-vote="yes">
                  <i class="fas fa-thumbs-up"></i> ${faq.helpful||0}
                </button>
                <button type="button" class="helpful-btn no ${myVote==='no'?'voted':''}" data-id="${faq.id}" data-vote="no">
                  <i class="fas fa-thumbs-down"></i>
                </button>
              </div>
            </div>
          </div>
        </div>
      </li>`;
    };

    const bindFaqSlice = container => {
      container.querySelectorAll('.anim').forEach(el => ro.observe(el));

      container.querySelectorAll('.faq-head').forEach(head => {
        head.addEventListener('click', () => {
          const item   = head.parentElement;
          const body   = head.nextElementSibling;
          const isOpen = item.classList.contains('open-item');

          document.querySelectorAll('.faq-item').forEach(i => {
            i.classList.remove('open-item');
            const b = i.querySelector('.faq-body');
            if (b) b.style.maxHeight = null;
          });

          if (!isOpen) {
            item.classList.add('open-item');
            body.style.maxHeight = body.scrollHeight + 'px';
          }
        });
      });

      // Helpful votes (Optimistic UI with rollback)
      container.querySelectorAll('.helpful-btn').forEach(btn => {
        btn.addEventListener('click', async e => {
          e.stopPropagation();
          const id = btn.dataset.id; const vote = btn.dataset.vote;
          if (voted[id]) return;

          const row = btn.closest('.helpful-row');
          const faq = allFaqs.find(f => f.id === id);
          const prevHelpful = faq ? (faq.helpful || 0) : 0;

          voted[id] = vote;
          localStorage.setItem('faq_votes', JSON.stringify(voted));
          btn.classList.add('voted');
          window.acUI?.pop(btn);
          row?.querySelectorAll('.helpful-btn').forEach(b => { if (!b.classList.contains('voted')) b.style.opacity = '.4'; });

          if (vote === 'yes' && faq) {
            faq.helpful = prevHelpful + 1;
            btn.innerHTML = `<i class="fas fa-thumbs-up"></i> ${faq.helpful}`;
            updateStats();
            try {
              const rpcRes = typeof supabaseClient !== 'undefined' && supabaseClient?.rpc
                ? await supabaseClient.rpc('increment_faq_helpful', { p_id: id })
                : { error: true };
              if (rpcRes.error) {
                await db.collection('faqs').doc(id).update({ helpful: firebase.firestore.FieldValue.increment(1) });
              }
            } catch {
              delete voted[id];
              localStorage.setItem('faq_votes', JSON.stringify(voted));
              faq.helpful = prevHelpful;
              btn.innerHTML = `<i class="fas fa-thumbs-up"></i> ${prevHelpful}`;
              btn.classList.remove('voted');
              row?.querySelectorAll('.helpful-btn').forEach(b => { b.style.opacity = ''; });
              updateStats();
            }
          }
        });
      });
    };

    if (window.acUI?.mountVirtualList) {
      window.acUI.mountVirtualList(list, {
        items: filtered,
        mode: 'list',
        itemHeight: 74,
        overscan: 6,
        threshold: 25,
        renderItem: renderFaqItem,
        onRenderSlice: bindFaqSlice
      });
    } else {
      list.innerHTML = filtered.map(renderFaqItem).join('');
      bindFaqSlice(list);
    }
  }

  /* ── EVENTS ── */
  let faqSearchTimer;
  document.getElementById('faqSearch').addEventListener('input', function() {
    const val = this.value.toLowerCase().trim();
    clearTimeout(faqSearchTimer);
    faqSearchTimer = setTimeout(() => { searchQ = val; render(); }, 250);
  });
  document.getElementById('sortSel').addEventListener('change', function() { sortMode = this.value; render(); });
  document.getElementById('filterChips').querySelectorAll('.chip').forEach(c => {
    c.addEventListener('click', () => {
      document.querySelectorAll('.chip').forEach(x => x.classList.remove('active'));
      c.classList.add('active'); activeFilter = c.dataset.cat; render();
    });
  });

  loadFaqs();