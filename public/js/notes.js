/* ════════════════════════════════════════
   BOOTSTRAP — theme, loader, nav, upload toggle
════════════════════════════════════════ */
 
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
applyTheme(localStorage.getItem('ac-theme') || 'light');
document.getElementById('themeToggle').addEventListener('click', () =>
  applyTheme(htmlEl.getAttribute('data-theme') === 'dark' ? 'light' : 'dark')
);
 
/* ── Mobile nav ── */
document.getElementById('navToggle').addEventListener('click', () =>
  document.getElementById('navLinks').classList.toggle('open')
);
document.querySelectorAll('#navLinks .nav-link').forEach(a =>
  a.addEventListener('click', () => document.getElementById('navLinks').classList.remove('open'))
);
 
/* ── Upload accordion — single source of truth ── */
function toggleUpload() {
  const body    = document.getElementById('uploadBody');
  const chevron = document.getElementById('uploadChevron');
  const hint    = document.getElementById('uploadHint');
  const isOpen  = body.classList.toggle('open');
  chevron.classList.toggle('open', isOpen);
  hint.textContent = isOpen ? 'Click to collapse' : 'Click to expand';
}
document.getElementById('uploadHead').addEventListener('click', toggleUpload);
// Open by default on load
toggleUpload();
 
/* ── Tag input ── */
const tagInp   = document.getElementById('tagInp');
const tagsWrap = document.getElementById('tagsWrap');
const tags     = [];
tagInp.addEventListener('keydown', e => {
  if ((e.key === 'Enter' || e.key === ',') && tagInp.value.trim()) {
    e.preventDefault();
    const val = tagInp.value.trim().replace(/,/g,'');
    if (val && !tags.includes(val) && tags.length < 8) {
      tags.push(val);
      const chip = document.createElement('span');
      chip.className = 'tag-chip';
      chip.innerHTML = `${val} <button class="tag-rm" type="button">&times;</button>`;
      chip.querySelector('.tag-rm').addEventListener('click', () => {
        tags.splice(tags.indexOf(val), 1);
        chip.remove();
      });
      tagsWrap.insertBefore(chip, tagInp);
    }
    tagInp.value = '';
  }
});
tagsWrap.addEventListener('click', () => tagInp.focus());
 
/* ── Saved panel accordion ── */
document.getElementById('savedHead').addEventListener('click', () => {
  document.getElementById('savedBody').classList.toggle('open');
  document.getElementById('savedArrow').classList.toggle('open');
});
 
/* ── Back to top ── */
const backTop = document.getElementById('backTop');
window.addEventListener('scroll', () => {
  backTop.classList.toggle('show', window.scrollY > 400);
}, { passive: true });
backTop.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));
 
/* ── Scroll reveal ── */
const ro = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); ro.unobserve(e.target); } });
}, { threshold: 0.07, rootMargin: '0px 0px -40px 0px' });
document.querySelectorAll('.anim').forEach(el => ro.observe(el));
 
/* ── Expose tags array ── */
window.getUploadTags = () => [...tags];
 
/* ════════════════════════════════════════
   FIREBASE & APP LOGIC
════════════════════════════════════════ */
/* ── Firebase initialized in js/firebase-config.js ── */
 
/* ── State ── */
let allRes = [], activeYear = 'all', activeType = 'all', searchQ = '', sortMode = 'newest';
let savedIds  = JSON.parse(localStorage.getItem('notes_saved')      || '[]');
let savedMeta = JSON.parse(localStorage.getItem('notes_saved_meta') || '{}');
let currentUid = null;
 
/* ── Helpers ── */
function toast(msg, type = '') {
  const t = document.getElementById('toast');
  t.textContent = msg; t.className = 'show ' + (type || '');
  clearTimeout(t._t); t._t = setTimeout(() => { t.className = ''; }, 3000);
}
function typeCls(t) { return { Notes:'tb-notes','Past Paper':'tb-paper','Lab Manual':'tb-lab',Assignment:'tb-assign','Project Report':'tb-project' }[t] || 'tb-other'; }
function typeIc(t)  { return { Notes:'fas fa-sticky-note','Past Paper':'fas fa-file-archive','Lab Manual':'fas fa-flask',Assignment:'fas fa-tasks','Project Report':'fas fa-project-diagram' }[t] || 'fas fa-file'; }

/* ── Note Viewer ── */
const viewerModal = document.getElementById('noteViewerModal');
const viewerFrame = document.getElementById('viewerFrame');
const viewerTitle = document.getElementById('viewerTitle');
const viewerExternal = document.getElementById('viewerExternal');
const viewerDownload = document.getElementById('viewerDownload');
const viewerLoading = document.getElementById('viewerLoading');

function transformToDownload(url) {
  if (!url) return url;
  try {
    const u = new URL(url);
    if (u.hostname.includes('drive.google.com')) {
      let id = '';
      if (u.pathname.includes('/file/d/')) {
        id = u.pathname.split('/file/d/')[1].split('/')[0];
      } else if (u.searchParams.has('id')) {
        id = u.searchParams.get('id');
      }
      if (id) return `https://drive.google.com/uc?export=download&id=${id}`;
    }
  } catch(e) {}
  return url;
}

function transformToEmbed(url) {
  if (!url) return url;
  try {
    const u = new URL(url);
    if (u.hostname.includes('drive.google.com')) {
      let id = '';
      if (u.pathname.includes('/file/d/')) {
        id = u.pathname.split('/file/d/')[1].split('/')[0];
      } else if (u.searchParams.has('id')) {
        id = u.searchParams.get('id');
      }
      if (id) return `https://drive.google.com/file/d/${id}/preview`;
    }
    if (u.hostname.includes('docs.google.com')) {
      if (u.pathname.includes('/d/')) {
        const parts = u.pathname.split('/');
        const dIdx = parts.indexOf('d');
        if (dIdx !== -1 && parts[dIdx+1]) {
          const id = parts[dIdx+1];
          const type = parts[dIdx-1];
          return `https://docs.google.com/presentation/d/${id}/preview`.replace('presentation', type);
        }
      }
    }
  } catch(e) {}
  return url;
}

function openViewer(title, link) {
  viewerTitle.textContent = title;
  viewerExternal.href = link;
  viewerDownload.href = transformToDownload(link);
  const embedLink = transformToEmbed(link);
  viewerFrame.src = embedLink;
  viewerModal.classList.add('show');
  viewerLoading.style.display = 'flex';
  viewerFrame.onload = () => { viewerLoading.style.display = 'none'; };
}

document.getElementById('closeViewer').addEventListener('click', () => {
  viewerModal.classList.remove('show');
  viewerFrame.src = '';
});

viewerModal.addEventListener('click', e => {
  if (e.target === viewerModal) {
    viewerModal.classList.remove('show');
    viewerFrame.src = '';
  }
});
 
/* ── Auth ── */
auth.onAuthStateChanged(async user => {
  document.body.classList.add('loaded');
  if (!user) { document.getElementById('auth-gate').classList.add('show'); return; }
  
  // Block unverified email users
  if (user.email && !user.emailVerified) {
    toast('Please verify your email to access resources.', 'err');
    setTimeout(() => { window.location.href = 'login.html'; }, 2000);
    return;
  }

  try {
    const uDoc = await db.collection('users').doc(user.uid).get();
    if (!uDoc.exists) { window.location.href = 'complete-profile.html'; return; }
    
    const d = uDoc.data();
    // Skip check for admins
    if (d.role === 'admin' || d.role === 'team') {
       document.getElementById('auth-gate').classList.remove('show');
       currentUid = user.uid;
       loadResources();
       return;
    }

    // Strict Mandatory Check: Name, Phone, Year, Course, College, Gender + Verified Email
    const isComplete = d.name && d.phone && d.year && d.course && d.college && d.gender;
    const isVerified = user.email && user.emailVerified;
    
    if (!isComplete || !isVerified) {
      toast('Please complete your profile and verify your email.', 'err');
      setTimeout(() => { window.location.href = 'complete-profile.html'; }, 1500);
      return;
    }
  } catch(e) { console.error('Notes gate error:', e); }
  document.getElementById('auth-gate').classList.remove('show');
  currentUid = user.uid;
  loadResources();
});
document.getElementById('logout-nav').addEventListener('click', () => {
  auth.signOut().then(() => window.location.href = 'login.html');
});
 
/* ── Upload submit ── */
document.getElementById('upSubmitBtn').addEventListener('click', async () => {
  if (!auth.currentUser) { toast('Please log in first.', 'err'); return; }
  const title   = document.getElementById('up-title').value.trim();
  const subject = document.getElementById('up-subject').value.trim();
  const year    = document.getElementById('up-year').value;
  const type    = document.getElementById('up-type').value;
  const link    = document.getElementById('up-link').value.trim();
  if (!title || !subject || !year || !type || !link) { toast('Please fill in all fields.', 'err'); return; }
  if (!link.startsWith('http')) { toast('Enter a valid URL.', 'err'); return; }
  const btn = document.getElementById('upSubmitBtn');
  btn.disabled = true; btn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Submitting…';
  try {
    await db.collection('resources').add({
      title, subject, year, type, link,
      uploaderId: auth.currentUser.uid,
      uploaderName: auth.currentUser.displayName || 'Anonymous',
      status: 'pending', likes: [],
      createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    await db.collection('users').doc(auth.currentUser.uid).update({
      contributions: firebase.firestore.FieldValue.increment(1),
      activeness: firebase.firestore.FieldValue.increment(5)
    });
    const ok = document.getElementById('upOk'); ok.style.display = 'block';
    ['up-title','up-subject','up-link'].forEach(id => document.getElementById(id).value = '');
    ['up-year','up-type'].forEach(id => document.getElementById(id).value = '');
    setTimeout(() => { ok.style.display = 'none'; }, 7000);
    toast('Submitted for review!', 'ok');
  } catch (e) { toast('Error: ' + e.message, 'err'); }
  finally { btn.disabled = false; btn.innerHTML = '<i class="fas fa-paper-plane"></i> Submit for Review'; }
});
 
/* ── Filters ── */
document.querySelectorAll('[data-fy]').forEach(b => {
  b.addEventListener('click', () => {
    document.querySelectorAll('[data-fy]').forEach(x => x.classList.remove('active'));
    b.classList.add('active'); activeYear = b.dataset.fy; render();
  });
});
document.querySelectorAll('[data-ft]').forEach(b => {
  b.addEventListener('click', () => {
    document.querySelectorAll('[data-ft]').forEach(x => x.classList.remove('active'));
    b.classList.add('active'); activeType = b.dataset.ft; render();
  });
});
document.getElementById('searchInp').addEventListener('input', function () { searchQ = this.value.toLowerCase(); render(); });
document.getElementById('sortSel').addEventListener('change', function () { sortMode = this.value; render(); });
 
/* ── Load ── */
function loadResources() {
  db.collection('resources').where('status', '==', 'approved').orderBy('createdAt', 'desc').get()
    .then(snap => {
      allRes = snap.docs.map(d => ({ ...d.data(), id: d.id, likes: d.data().likes || [] }));
      updateStats(); render(); renderSaved();
    })
    .catch(() => {
      document.getElementById('resourcesWrap').innerHTML = '<div class="empty-state"><i class="fas fa-exclamation-triangle"></i><p>Error loading resources. Please refresh.</p></div>';
    });
}
 
function updateStats() {
  document.getElementById('st0').textContent = allRes.length;
  document.getElementById('st1').textContent = allRes.filter(r => r.type === 'Notes').length;
  document.getElementById('st2').textContent = allRes.filter(r => r.type === 'Past Paper').length;
  document.getElementById('st3').textContent = allRes.filter(r => r.type === 'Lab Manual').length;
  document.getElementById('st4').textContent = allRes.filter(r => r.type === 'Assignment').length;
}
 
/* ── Render main resources ── */
function render() {
  const wrap = document.getElementById('resourcesWrap');
  let filtered = [...allRes];
  if (activeYear !== 'all') filtered = filtered.filter(r => r.year === activeYear);
  if (activeType !== 'all') filtered = filtered.filter(r => r.type === activeType);
  if (searchQ) filtered = filtered.filter(r => [r.title, r.subject, r.type, r.uploaderName].some(f => f?.toLowerCase().includes(searchQ)));
 
  if (sortMode === 'oldest') filtered.sort((a,b) => (a.createdAt?.seconds||0)-(b.createdAt?.seconds||0));
  else if (sortMode === 'az') filtered.sort((a,b) => (a.title||'').localeCompare(b.title||''));
  else if (sortMode === 'za') filtered.sort((a,b) => (b.title||'').localeCompare(a.title||''));
  else if (sortMode === 'liked') filtered.sort((a,b) => (b.likes?.length||0)-(a.likes?.length||0));
 
  document.getElementById('resCount').textContent = `${filtered.length} resource${filtered.length !== 1 ? 's' : ''}`;
  wrap.innerHTML = '';
  if (!filtered.length) { wrap.innerHTML = '<div class="empty-state"><i class="fas fa-search"></i><p>No resources match your filters.</p></div>'; return; }
 
  const grouped = {};
  filtered.forEach(r => {
    const yr  = r.year || 'Other';
    const sub = (r.subject || 'Miscellaneous').trim();
    if (!grouped[yr]) grouped[yr] = {};
    if (!grouped[yr][sub]) grouped[yr][sub] = [];
    grouped[yr][sub].push(r);
  });
 
  const yrMeta  = { '1':{name:'1st Year',emoji:'📘'}, '2':{name:'2nd Year',emoji:'📗'}, '3':{name:'3rd Year',emoji:'📕'}, '4':{name:'4th Year',emoji:'📒'}, Other:{name:'Other Resources',emoji:'📁'} };
  const yrOrder = ['1','2','3','4','Other'];
  const singleYear = Object.keys(grouped).length === 1;
 
  yrOrder.forEach(yr => {
    if (!grouped[yr]) return;
    const meta   = yrMeta[yr] || { name: yr, emoji: '📂' };
    const totalYr = Object.values(grouped[yr]).flat().length;
    const shouldOpen = singleYear || (activeYear === yr) || !!searchQ;
    const subs   = Object.keys(grouped[yr]).sort();
 
    const block = document.createElement('div'); block.className = 'year-block';
 
    const head = document.createElement('div');
    head.className = 'year-head' + (shouldOpen ? ' open' : '');
    head.innerHTML = `<div class="year-head-left"><span class="year-emoji">${meta.emoji}</span><span class="year-title-text">${meta.name}</span></div><div class="year-head-right"><span class="year-badge">${totalYr} resource${totalYr!==1?'s':''}</span><i class="fas fa-chevron-down year-arrow"></i></div>`;
    block.appendChild(head);
 
    const body = document.createElement('div');
    body.className = 'year-body' + (shouldOpen ? ' open' : '');
 
    const tabsWrap  = document.createElement('div'); tabsWrap.className = 'subjects-tabs';
    const panesWrap = document.createElement('div');
 
    subs.forEach((sub, idx) => {
      const items = grouped[yr][sub];
      const tab = document.createElement('button');
      tab.className = 'sub-tab' + (idx === 0 ? ' active' : '');
      tab.dataset.sub = sub;
      tab.innerHTML = `<i class="fas fa-folder" style="font-size:.75rem;"></i>${sub}<span class="sub-badge">${items.length}</span>`;
      tabsWrap.appendChild(tab);
 
      const pane = document.createElement('div');
      pane.className = 'notes-pane' + (idx === 0 ? ' active' : '');
      pane.dataset.pane = sub;
      const grid = document.createElement('div'); grid.className = 'notes-grid';
      items.forEach(r => grid.appendChild(buildCard(r)));
      pane.appendChild(grid);
      panesWrap.appendChild(pane);
    });
 
    tabsWrap.querySelectorAll('.sub-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        tabsWrap.querySelectorAll('.sub-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        panesWrap.querySelectorAll('.notes-pane').forEach(p => p.classList.remove('active'));
        const target = panesWrap.querySelector(`[data-pane="${tab.dataset.sub}"]`);
        if (target) target.classList.add('active');
      });
    });
 
    body.appendChild(tabsWrap);
    body.appendChild(panesWrap);
    block.appendChild(body);
    wrap.appendChild(block);
 
    head.addEventListener('click', () => {
      head.classList.toggle('open');
      body.classList.toggle('open');
    });
  });
 
  wrap.addEventListener('click', handleCardActions);
}
 
/* ── Build a note card ── */
function buildCard(r) {
  const liked  = r.likes?.includes(currentUid);
  const isSaved = savedIds.includes(r.id);
  const card = document.createElement('div');
  card.className = 'note-card';
  card.dataset.rid = r.id;
  card.innerHTML = `
    <div class="note-top">
      <span class="type-badge ${typeCls(r.type)}"><i class="${typeIc(r.type)}"></i>${r.type||'Resource'}</span>
      <div class="note-title">${r.title||'Untitled'}</div>
      <div class="note-uploader"><i class="fas fa-user-circle"></i>${r.uploaderName||'User'}</div>
    </div>
    <div class="note-bot">
      <div class="note-actions">
        <button class="icon-btn like-btn${liked?' liked':''}" data-id="${r.id}" title="Like">
          <i class="${liked?'fas':'far'} fa-heart"></i>
          <span class="like-count">${r.likes?.length||0}</span>
        </button>
        <button class="icon-btn save-btn${isSaved?' saved-active':''}" data-id="${r.id}" data-title="${(r.title||'').replace(/"/g,'&quot;')}" data-link="${r.link||'#'}" title="${isSaved?'Unsave':'Save'}">
          <i class="${isSaved?'fas':'far'} fa-bookmark"></i>
        </button>
      </div>
      <button class="view-btn viewer-open-btn" data-link="${r.link||'#'}" data-title="${(r.title||'').replace(/"/g,'&quot;')}"><i class="fas fa-book-reader"></i> Study</button>
    </div>`;
  return card;
}
 
/* ── Handle like / save via delegation ── */
const handled = new Set();
function handleCardActions(e) {
  const likeBtn = e.target.closest('.like-btn');
  const saveBtn = e.target.closest('.save-btn');
  if (likeBtn) {
    const id = likeBtn.dataset.id;
    if (handled.has('like-'+id)) return;
    handled.add('like-'+id); setTimeout(() => handled.delete('like-'+id), 800);
    toggleLike(id, likeBtn);
  }
  if (saveBtn) {
    toggleSave(saveBtn.dataset.id, saveBtn.dataset.title, saveBtn.dataset.link, saveBtn);
  }
  const viewBtn = e.target.closest('.viewer-open-btn');
  if (viewBtn) {
    openViewer(viewBtn.dataset.title, viewBtn.dataset.link);
  }
}
 
async function toggleLike(id, btn) {
  if (!currentUid) { toast('Log in to like.', 'err'); return; }
  const ref = db.collection('resources').doc(id);
  const res = allRes.find(r => r.id === id);
  const liked = res.likes?.includes(currentUid);
  try {
    if (liked) {
      await ref.update({ likes: firebase.firestore.FieldValue.arrayRemove(currentUid) });
      res.likes = res.likes.filter(x => x !== currentUid);
      btn.classList.remove('liked'); btn.querySelector('i').className = 'far fa-heart';
      toast('Like removed');
    } else {
      await ref.update({ likes: firebase.firestore.FieldValue.arrayUnion(currentUid) });
      res.likes = [...(res.likes||[]), currentUid];
      btn.classList.add('liked'); btn.querySelector('i').className = 'fas fa-heart';
      toast('Liked!', 'ok');
    }
    btn.querySelector('.like-count').textContent = res.likes.length;
  } catch (e) { toast('Error: ' + e.message, 'err'); }
}
 
function toggleSave(id, title, link, btn) {
  if (savedIds.includes(id)) {
    savedIds = savedIds.filter(x => x !== id);
    delete savedMeta[id];
    btn.classList.remove('saved-active'); btn.querySelector('i').className = 'far fa-bookmark';
    toast('Removed from saved');
  } else {
    savedIds.push(id); savedMeta[id] = { title, link };
    btn.classList.add('saved-active'); btn.querySelector('i').className = 'fas fa-bookmark';
    toast('Saved!', 'ok');
  }
  localStorage.setItem('notes_saved', JSON.stringify(savedIds));
  localStorage.setItem('notes_saved_meta', JSON.stringify(savedMeta));
  renderSaved();
}
 
/* ── Render saved panel ── */
function renderSaved() {
  const count = savedIds.length;
  document.getElementById('savedCount').textContent = count;
  const content = document.getElementById('savedContent');
  if (!count) { content.innerHTML = '<p class="saved-empty">No saved notes yet — click <i class="fas fa-bookmark"></i> on any note to save it here.</p>'; return; }
  let html = '<div class="saved-chips">';
  savedIds.forEach(id => {
    const m = savedMeta[id]; if (!m) return;
    html += `<span class="saved-chip"><i class="fas fa-bookmark" style="font-size:.75rem;"></i>${m.title}<button class="chip-x" data-id="${id}" title="Remove"><i class="fas fa-times"></i></button></span>`;
  });
  html += '</div>';
  content.innerHTML = html;
 
  content.querySelectorAll('.saved-chip').forEach(chip => {
    chip.addEventListener('click', e => {
      if (e.target.closest('.chip-x')) return;
      const id = chip.querySelector('.chip-x').dataset.id;
      const m  = savedMeta[id]; if (m) openViewer(m.title, m.link);
    });
  });
  content.querySelectorAll('.chip-x').forEach(btn => {
    btn.addEventListener('click', e => {
      e.stopPropagation();
      const id = btn.dataset.id;
      savedIds = savedIds.filter(x => x !== id);
      delete savedMeta[id];
      localStorage.setItem('notes_saved', JSON.stringify(savedIds));
      localStorage.setItem('notes_saved_meta', JSON.stringify(savedMeta));
      renderSaved();
      const card = document.querySelector(`.save-btn[data-id="${id}"]`);
      if (card) { card.classList.remove('saved-active'); card.querySelector('i').className = 'far fa-bookmark'; }
      toast('Removed from saved');
    });
  });
}
 
/* ── Saved panel toggle ── */
document.getElementById('savedHead').addEventListener('click', () => {
  document.getElementById('savedBody').classList.toggle('open');
  document.getElementById('savedArrow').classList.toggle('open');
});
if (savedIds.length) {
  document.getElementById('savedBody').classList.add('open');
  document.getElementById('savedArrow').classList.add('open');
}