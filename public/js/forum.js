  /* ═══════════════════════════════════════════════════════════════
   FORUM.JS — The Ascent Circle
   Full moderation: Claude API + exhaustive multilingual patterns
   Drop-in replacement. No HTML/CSS changes needed.
═══════════════════════════════════════════════════════════════ */

/* ─── Firebase Config ─── */
// Firebase is initialized globally via js/firebase-config.js

/* ═══════════════════════════════════════════════════════════════
   MODERATION ENGINE
   Three layers:
   1. Exact word/phrase dictionary  → instant, score 0.90–0.99
   2. Pattern/regex list            → instant, score 0.85–0.95
   3. Claude API                    → nuanced, score 0.00–1.00
═══════════════════════════════════════════════════════════════ */

/* ── Layer 1: Exhaustive Word Dictionary ──
   Each entry: [word/phrase, baseScore]
   Covers English, Hindi, Punjabi, Haryanvi, Bengali,
   Tamil, Telugu, Malayalam, Urdu, Marathi, Bhojpuri,
   Gujarati, Odia, Assamese + Hinglish combos
*/
const ABUSE_DICTIONARY = [
  /* ── English ── */
  ["fuck", 0.97], ["fucking", 0.97], ["fucker", 0.97], ["fucked", 0.95],
  ["motherfucker", 0.99], ["mf", 0.90], ["mfu", 0.90],
  ["shit", 0.88], ["shithead", 0.93], ["bullshit", 0.85],
  ["bitch", 0.92], ["son of a bitch", 0.96], ["bitches", 0.91],
  ["asshole", 0.93], ["ass", 0.80], ["arse", 0.80],
  ["bastard", 0.90], ["bastards", 0.90],
  ["cunt", 0.97], ["cunts", 0.97],
  ["dick", 0.88], ["dickhead", 0.93], ["cock", 0.87],
  ["pussy", 0.88], ["pussies", 0.88],
  ["whore", 0.95], ["slut", 0.95], ["hoe", 0.87],
  ["nigger", 0.99], ["nigga", 0.92], ["nigg", 0.94],
  ["faggot", 0.97], ["fag", 0.90], ["homo", 0.85],
  ["retard", 0.92], ["retarded", 0.90],
  ["idiot", 0.75], ["moron", 0.78], ["stupid", 0.72],
  ["dumbass", 0.88], ["dumb", 0.68],
  ["loser", 0.70], ["pathetic", 0.70],
  ["kill yourself", 0.99], ["kys", 0.97], ["go die", 0.96],
  ["i will kill", 0.99], ["i'll kill", 0.99],
  ["rape you", 0.99], ["i will rape", 0.99],
  ["die you", 0.95], ["you should die", 0.97],
  ["piece of shit", 0.97], ["pos", 0.82],
  ["shut the fuck up", 0.97], ["stfu", 0.87],
  ["go to hell", 0.82], ["rot in hell", 0.93],
  ["trash", 0.68], ["garbage", 0.65],
  ["hate you", 0.75], ["you suck", 0.75],
  ["screw you", 0.80], ["screw off", 0.80],
  ["prick", 0.88], ["twat", 0.90], ["wanker", 0.88],

  /* ── Hindi / Hinglish ── */
  ["madarchod", 0.99], ["madar chod", 0.99], ["maderchod", 0.99],
  ["madarchod", 0.99], ["mc", 0.90], ["maa ki", 0.88],
  ["behen chod", 0.99], ["behenchod", 0.99], ["bc", 0.90],
  ["bhen chod", 0.99], ["bhenchod", 0.99],
  ["chutiya", 0.97], ["chootiya", 0.97], ["chutiye", 0.97], ["chutiyapa", 0.95],
  ["chut", 0.95], ["choot", 0.95],
  ["lund", 0.95], ["lavda", 0.97], ["loda", 0.95], ["lode", 0.93],
  ["gaand", 0.95], ["gand", 0.93], ["gaandu", 0.95], ["gandu", 0.93],
  ["randi", 0.97], ["randwa", 0.97],
  ["harami", 0.90], ["haramzada", 0.92], ["haramzade", 0.92], ["haraamzaada", 0.92],
  ["kamine", 0.88], ["kamina", 0.88], ["kameena", 0.88],
  ["saala", 0.75], ["sala", 0.73], ["saali", 0.73],
  ["kutte", 0.82], ["kutta", 0.82], ["kutiya", 0.90], ["kutia", 0.90],
  ["suar", 0.85], ["suwar", 0.85], ["soor", 0.83],
  ["gadha", 0.80], ["gadhe", 0.80], ["gadhey", 0.80],
  ["bakwaas", 0.68], ["bakwas", 0.68],
  ["bhadwa", 0.95], ["bhadwe", 0.95], ["bhadwaa", 0.95],
  ["bsdk", 0.97], ["bsdkw", 0.97],
  ["bhosda", 0.99], ["bhosdike", 0.99], ["bhosdi", 0.99], ["bhosdiwala", 0.99],
  ["teri maa", 0.90], ["teri behen", 0.90], ["teri ma", 0.90],
  ["maa ki aankh", 0.93], ["maa ke", 0.88],
  ["balatkar", 0.99], ["balaatkaar", 0.99],
  ["jaa maar", 0.93], ["khud ko maar", 0.99],
  ["tujhe maar dunga", 0.99], ["teri maar", 0.93],
  ["bhikari", 0.75], ["beggar", 0.68],
  ["chakka", 0.88], ["hijda", 0.92], ["hijra", 0.92], ["khusra", 0.90],
  ["napunsak", 0.90], ["namard", 0.88],
  ["dhobi", 0.70], ["neech", 0.80], ["neecha", 0.80],
  ["besharam", 0.78], ["nalayak", 0.78], ["nikamma", 0.75],
  ["ullu", 0.72], ["ullu ka pattha", 0.85], ["gadaa", 0.80],
  ["pagal", 0.68], ["pagle", 0.68],
  ["aai chi gand", 0.99], ["aai zhavli", 0.99], // Marathi
  ["teri maa di", 0.93],
  ["gandu", 0.95], ["gaandu", 0.95],
  ["tatti", 0.82], ["tattey", 0.82],
  ["chodu", 0.95], ["chod", 0.90],
  ["chodna", 0.93],
  ["marega", 0.85], ["marunga", 0.88], ["maar dunga", 0.95],
  ["jhant", 0.90], ["jhaant", 0.90],
  ["mootna", 0.80],
  ["hijdon", 0.90],
  ["maa chod", 0.99], ["ma chod", 0.99],

  /* ── Punjabi ── */
  ["teri pen", 0.99], ["teri phen", 0.99], ["penchod", 0.99], ["pen di", 0.97],
  ["bhen di", 0.97], ["bhen di aankh", 0.97],
  ["phuddu", 0.95], ["phadu", 0.93],
  ["de lun", 0.97], ["lun", 0.95],
  ["kutti", 0.93], ["kutti di", 0.95],
  ["gadde", 0.80], ["gadhey", 0.80],
  ["khotey", 0.80], ["khota", 0.80],
  ["bund", 0.92], ["bund mara", 0.97],
  ["teri maa di phudi", 0.99], ["phudi", 0.97],
  ["chakkar maar", 0.75], ["ch***", 0.93],
  ["teri bhain di", 0.97],
  ["kamine", 0.88], ["kamino", 0.88],
  ["saale", 0.75], ["oye saale", 0.80],

  /* ── Tamil (transliterated) ── */
  ["otha", 0.97], ["oothu", 0.97],
  ["pundai", 0.99], ["pundek", 0.99],
  ["sunni", 0.95],
  ["thevidiya", 0.97], ["thevdiya", 0.97], ["thevdiyaa", 0.97],
  ["kayiru", 0.88],
  ["pakka", 0.68], ["naaye", 0.82], ["naai", 0.82],
  ["kena", 0.75],
  ["baadu", 0.80], ["loosu", 0.75],
  ["ennoda", 0.60],
  ["karumbu", 0.68],
  ["velaiya", 0.70],
  ["poda", 0.75], ["podaa", 0.75], ["po da", 0.75],
  ["dei", 0.60],

  /* ── Telugu (transliterated) ── */
  ["dengu", 0.97], ["dengulata", 0.97], ["dengudu", 0.97],
  ["pooku", 0.99], ["poku", 0.97],
  ["modda", 0.95], ["gudda", 0.90],
  ["bokka", 0.88],
  ["niku", 0.85], ["nikku", 0.85],
  ["thikka", 0.90], ["tika", 0.85],
  ["erri", 0.80], ["errodu", 0.83],
  ["pichi", 0.75],
  ["kavali", 0.68],

  /* ── Malayalam (transliterated) ── */
  ["myru", 0.95], ["maire", 0.95],
  ["poda", 0.75], ["podi", 0.75],
  ["thayoli", 0.97], ["thayolee", 0.97],
  ["kunna", 0.93],
  ["njothi", 0.88],
  ["mone", 0.68],

  /* ── Bengali (transliterated) ── */
  ["choda", 0.97], ["chodi", 0.97],
  ["baal", 0.88], ["bal", 0.85],
  ["magi", 0.92], ["magir chele", 0.95],
  ["khankir chele", 0.97], ["khankir", 0.97],
  ["khanki", 0.97],
  ["shala", 0.78], ["shaala", 0.78],
  ["kuttar baccha", 0.92], ["kutti baccha", 0.92],
  ["tor maa ke", 0.93],

  /* ── Marathi (transliterated) ── */
  ["zavadya", 0.97], ["zavlya", 0.97],
  ["rand", 0.95], ["randa", 0.95],
  ["gand fod", 0.99],
  ["aai ghe", 0.97], ["aai chi", 0.97],
  ["chakna", 0.88],

  /* ── Gujarati (transliterated) ── */
  ["bhenchodo", 0.99], ["madarchodo", 0.99],
  ["chodu", 0.95], ["randi", 0.97],
  ["gaand mara", 0.97], ["lavdo", 0.95],

  /* ── Urdu ── */
  ["harami", 0.90], ["haraami", 0.90],
  ["kanzir", 0.88], ["suar", 0.85],
  ["gaandu", 0.95], ["hijda", 0.92],
  ["zani", 0.90], ["kasbi", 0.92],

  /* ── Bhojpuri ── */
  ["rakhail", 0.92], ["chinal", 0.95],
  ["gaand maar", 0.97], ["ghus teri", 0.90],

  /* ── Hate / Threat / NSFW ── */
  ["bomb", 0.72], ["terrorist", 0.80],
  ["shoot him", 0.95], ["shoot her", 0.95],
  ["stab", 0.88], ["i will stab", 0.99],
  ["i will hurt", 0.92], ["i want to hurt", 0.92],
  ["acid attack", 0.99],
  ["child porn", 0.99], ["cp link", 0.99],
  ["nude send", 0.90], ["send nudes", 0.90],
];

/* ── Layer 2: Pattern Regexes ──
   Captures leetspeak, spacing tricks, partial masks
*/
const ABUSE_REGEXES = [
  // Leet / symbol substitutions for common English slurs
  { re: /f+[\W_]*u+[\W_]*c+[\W_]*k+/gi,  score: 0.97 },
  { re: /b+[\W_]*i+[\W_]*t+[\W_]*c+[\W_]*h+/gi, score: 0.92 },
  { re: /s+[\W_]*h+[\W_]*i+[\W_]*t+/gi,  score: 0.88 },
  { re: /a+[\W_]*s+[\W_]*s+/gi,           score: 0.80 },
  { re: /c+[\W_]*u+[\W_]*n+[\W_]*t+/gi,  score: 0.97 },
  { re: /n+[\W_]*i+[\W_]*g+[\W_]*g+/gi,  score: 0.99 },
  // Partial masking (f*ck, b*tch, ch**iya)
  { re: /f[\*_\-]ck/gi,       score: 0.97 },
  { re: /b[\*_\-]tch/gi,      score: 0.92 },
  { re: /ch[\*_\-]+iya/gi,    score: 0.95 },
  { re: /m[\*_\-]dc[\*_\-]r/gi, score: 0.99 },
  { re: /bh[\*_\-]sd/gi,      score: 0.99 },
  { re: /l[\*_\-]nd/gi,       score: 0.95 },
  // Repeated slur abbreviations
  { re: /\b(bc|mc|mf|kys|gtfo|stfu|pos)\b/gi, score: 0.90 },
  { re: /\bbsdk\b/gi,         score: 0.97 },
  { re: /\bbtch\b/gi,         score: 0.90 },
  // Violence / threats
  { re: /i'?ll?\s+(kill|murder|rape|hurt|stab|shoot|destroy)\s+(you|u|yo)/gi, score: 0.99 },
  { re: /(tujhe|tere|teri)\s*(maar|jaan\s*se\s*maar|khatam)\s*(dunga|dunga|dalenge)/gi, score: 0.99 },
  // Self-harm encouragement
  { re: /\b(k+y+s|kill\s+your\s*self|end\s+your\s+life|go\s+hang)\b/gi, score: 0.99 },
  // Sexual coercion
  { re: /send\s+(nudes?|pics?|photos?)\s*(now|please|or)/gi, score: 0.90 },
  // Hate speech
  { re: /\b(all\s+)?(muslims?|hindus?|christians?|sikhs?|dalits?|jews?)\s+(should|must|deserve\s+to)\s+(die|suffer|burn)/gi, score: 0.99 },
  // Leetspeak variants
  { re: /[5$][h#][i!1][t+]/gi, score: 0.88 }, // $h!t
  { re: /[@4][s$][s$]/gi,      score: 0.80 },  // @$$
  { re: /ph+uck/gi,            score: 0.97 },
  // Zero-width space / unicode trick bypass (normalize before check)
  { re: /m\u200ba\u200bd\u200ba\u200br/gi, score: 0.99 },
];

/* ── Normalize text for matching ── */
function normalizeText(raw) {
  return raw
    .normalize("NFKC")
    // Remove zero-width chars
    .replace(/[\u200B-\u200D\uFEFF\u00AD]/g, "")
    // Collapse repeated chars > 3  (haaaaaate → hate)
    .replace(/(.)\1{3,}/g, "$1$1")
    // Common leet → letter
    .replace(/[@4]/g, "a").replace(/[3]/g, "e")
    .replace(/[1!|]/g, "i").replace(/[0]/g, "o")
    .replace(/[$5]/g, "s").replace(/[+7]/g, "t")
    .toLowerCase()
    .trim();
}

/* ── Layer 1 + 2 combined local check ── */
function localModerate(title, content) {
  const raw = `${title} ${content}`;
  const norm = normalizeText(raw);

  let maxScore = 0;
  let matchedWord = "";

  // Dictionary scan
  for (const [word, score] of ABUSE_DICTIONARY) {
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(`(?<![a-z])${escaped}(?![a-z])`, "i");
    if (re.test(norm)) {
      if (score > maxScore) { maxScore = score; matchedWord = word; }
    }
  }

  // Regex scan (on raw text too, to catch spacing tricks)
  for (const { re, score } of ABUSE_REGEXES) {
    re.lastIndex = 0;
    if (re.test(raw) || re.test(norm)) {
      if (score > maxScore) { maxScore = score; matchedWord = "pattern"; }
    }
  }

  return { flagged: maxScore >= 0.80, score: maxScore, matched: matchedWord };
}

/* ── Layer 3: Claude API (context-aware, multilingual) ── */
async function claudeModerate(title, content) {
  const text = `${title}\n\n${content}`.slice(0, 1000);
  try {
    const res = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model: "claude-sonnet-4-20250514",
        max_tokens: 80,
        system: `You are a multilingual content moderation API for an Indian student community platform.
Analyze text for abuse, hate speech, harassment, threats, or sexual content in ANY language or script:
English, Hindi, Punjabi, Tamil, Telugu, Malayalam, Bengali, Marathi, Gujarati, Urdu, Bhojpuri, Odia, Assamese, Hinglish, or any mix.

Examples that MUST score high (>0.80):
- "bhadwa" (pimp/abusive Hindi) → 0.95
- "bsdk" (abbreviation for abusive Punjabi/Hindi phrase) → 0.97  
- "you are a bhadwa" → 0.95
- "you are a idiot" → 0.75
- "chutiya" → 0.97
- "randi" → 0.97
- "teri maa ki" → 0.90
- "punchline like poda" or mild vernacular → 0.30–0.50
- Normal academic/tech discussions → 0.00–0.20

Respond ONLY with valid JSON, no explanation, no markdown:
{"score":0.00,"reason":"brief"}

Score meaning: 0.00=clean, 0.50=borderline, 0.80+=flag, 0.95+=severe`,
        messages: [{ role: "user", content: text }]
      })
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const raw = (data.content?.[0]?.text || "{}").replace(/```[\s\S]*?```/g, "").trim();
    const parsed = JSON.parse(raw);
    return { score: parseFloat(parsed.score) || 0, reason: parsed.reason || "" };
  } catch (e) {
    console.warn("Claude API moderation error:", e);
    return null; // null = API failed, use local only
  }
}

/* ── Master moderation function ── */
async function moderatePost(title, content) {
  // Always run local first (instant)
  const local = localModerate(title, content);

  // If local already catches it with high confidence, skip API
  if (local.score >= 0.92) {
    return { flagged: true, score: local.score, source: "local" };
  }

  // Call Claude for nuanced/borderline cases
  const api = await claudeModerate(title, content);

  if (!api) {
    // API failed → trust local result
    return { flagged: local.flagged, score: local.score, source: "local_fallback" };
  }

  // Take the higher of the two scores (conservative moderation)
  const finalScore = Math.max(local.score, api.score);
  return {
    flagged: finalScore >= 0.80,
    score: Math.round(finalScore * 1000) / 1000,
    source: "combined"
  };
}

/* ═══════════════════════════════════════════════════════════════
   APP STATE
═══════════════════════════════════════════════════════════════ */
let currentUser = null;
let isAdmin     = false;
let allPosts    = [];
let unsubFn     = null;

/* ═══════════════════════════════════════════════════════════════
   THEME
═══════════════════════════════════════════════════════════════ */
const htmlEl    = document.documentElement;
const themeIcon = document.getElementById("themeIcon");
function applyTheme(t) {
  htmlEl.setAttribute("data-theme", t);
  localStorage.setItem("ac-theme", t);
  if (themeIcon) themeIcon.className = t === "dark" ? "fas fa-sun" : "fas fa-moon";
}
applyTheme(localStorage.getItem("ac-theme") || "light");
document.getElementById("themeToggle")?.addEventListener("click", () =>
  applyTheme(htmlEl.getAttribute("data-theme") === "dark" ? "light" : "dark")
);

/* ═══════════════════════════════════════════════════════════════
   TOAST
═══════════════════════════════════════════════════════════════ */
function showToast(msg, type = "") {
  const t = document.getElementById("toast");
  if (!t) return;
  const icons = { success: "fa-check-circle", error: "fa-exclamation-circle", warning: "fa-exclamation-triangle" };
  t.className = type ? `show ${type}` : "show";
  const msgEl = document.getElementById("toast-msg");
  const iconEl = document.getElementById("toast-icon");
  if (msgEl) msgEl.textContent = msg;
  if (iconEl) iconEl.className = `fas ${icons[type] || "fa-info-circle"}`;
  clearTimeout(t._t);
  t._t = setTimeout(() => t.classList.remove("show"), 4500);
}

/* ═══════════════════════════════════════════════════════════════
   LOADER
═══════════════════════════════════════════════════════════════ */
window.addEventListener("load", () => {
  setTimeout(() => document.getElementById("page-loader")?.classList.add("hide"), 900);
  document.body.classList.add("loaded");
});

/* ═══════════════════════════════════════════════════════════════
   SIDEBAR MOBILE TOGGLE
═══════════════════════════════════════════════════════════════ */
const sidebar = document.getElementById("sidebar");
const overlay = document.getElementById("sidebarOverlay");
function openSidebar()  { sidebar?.classList.add("open"); overlay?.classList.add("open"); }
function closeSidebar() { sidebar?.classList.remove("open"); overlay?.classList.remove("open"); }
document.getElementById("menuToggle")?.addEventListener("click", openSidebar);
overlay?.addEventListener("click", closeSidebar);

/* ═══════════════════════════════════════════════════════════════
   MODAL
═══════════════════════════════════════════════════════════════ */
const createModal = document.getElementById("createModal");
document.getElementById("createPostBtn")?.addEventListener("click", () => createModal?.classList.add("open"));
document.getElementById("closeModal")?.addEventListener("click", () => createModal?.classList.remove("open"));
createModal?.addEventListener("click", e => { if (e.target === createModal) createModal.classList.remove("open"); });

/* ── Char counter ── */
document.getElementById("post-content")?.addEventListener("input", function () {
  const el = document.getElementById("postCount");
  if (el) el.textContent = this.value.length;
});

/* ═══════════════════════════════════════════════════════════════
   HELPERS
═══════════════════════════════════════════════════════════════ */
function escHtml(s) {
  return String(s || "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;")
    .replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

function catClass(cat) {
  const map = {
    "General": "cat-general",
    "Web Development": "cat-webdev",
    "AI/ML": "cat-aiml",
    "Interview Prep": "cat-interview",
    "Announcements": "cat-announcements"
  };
  return map[cat] || "cat-general";
}

function timeAgo(ts) {
  if (!ts) return "";
  const d = ts.toDate ? ts.toDate() : new Date(ts);
  const diff = Date.now() - d.getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1)  return "just now";
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return d.toLocaleDateString("en-IN", { day: "numeric", month: "short" });
}

/* ═══════════════════════════════════════════════════════════════
   RENDER POSTS
═══════════════════════════════════════════════════════════════ */
const replySubscriptions = [];
function renderPosts(posts) {
  replySubscriptions.splice(0).forEach(unsubscribe => unsubscribe());
  const list = document.getElementById("postsList");
  if (!list) return;
  list.innerHTML = "";

  if (!posts.length) {
    const searchVal = (document.getElementById("searchInput")?.value || "").trim();
    const catVal = document.getElementById("categoryFilter")?.value || "all";
    const hasFilter = !!searchVal || catVal !== "all";
    list.innerHTML = window.acUI
      ? window.acUI.emptyState({
          icon: hasFilter ? "fas fa-search" : "fas fa-comments",
          title: hasFilter ? "No discussions match your search" : "No discussions yet",
          description: hasFilter
            ? "Try a different keyword or reset the category filter to view all community threads."
            : "Start the first thread, ask a question, or share insights with your peers.",
          actionText: hasFilter ? "Clear Filters" : "Start a Discussion",
          actionIcon: hasFilter ? "fas fa-rotate-left" : "fas fa-pen-to-square",
          actionId: hasFilter ? "resetForumFiltersBtn" : "focusNewPostBtn"
        })
      : `<div class="empty-state">
      <i class="fas fa-comment-slash"></i>
      <h3>No discussions yet</h3>
      <p>Be the first to start a conversation!</p>
    </div>`;
    document.getElementById("resetForumFiltersBtn")?.addEventListener("click", () => {
      const inp = document.getElementById("searchInput");
      const cat = document.getElementById("categoryFilter");
      if (inp) inp.value = "";
      if (cat && cat.value !== "all") { cat.value = "all"; loadPosts(); }
      else applySearch();
    });
    document.getElementById("focusNewPostBtn")?.addEventListener("click", () => {
      document.getElementById("post-title")?.focus();
    });
    return;
  }

  posts.forEach((p, idx) => {
    const { id, data } = p;
    const isOwner   = currentUser && data.authorId === currentUser.uid;
    const showAdmin = isOwner || isAdmin;
    const isFlagged = !!data.flagged;
    const showFlagged = isFlagged && (isAdmin || isOwner);
    const liked = memberLiked('posts', id, data.likes, currentUser?.uid);
    const initials = (data.authorName || "A").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
    const score = typeof data.moderationScore === "number" ? data.moderationScore.toFixed(3) : "0.000";

    const card = document.createElement("div");
    card.className = "post-card" + (showFlagged ? " flagged" : "");
    card.style.animationDelay = `${idx * 0.045}s`;
    card.dataset.postid = id;

    card.innerHTML = `
      <div class="post-card-inner">
        <div class="post-top">
          <div class="post-meta-row">
            <span class="post-category-badge ${catClass(data.category)}">${escHtml(data.category || "General")}</span>
            ${showFlagged ? `<span class="flagged-badge"><i class="fas fa-flag"></i> Flagged · Score: ${score}</span>` : ""}
          </div>
          <div class="post-actions-row">
            ${isAdmin && isFlagged ? `<button class="post-action-btn unflag" title="Approve post" data-action="unflag" data-id="${id}"><i class="fas fa-check"></i></button>` : ""}
            ${showAdmin ? `<button class="post-action-btn" title="Delete post" data-action="delete-post" data-id="${id}"><i class="fas fa-trash"></i></button>` : ""}
          </div>
        </div>
        <div class="post-title-text">${escHtml(data.title)}</div>
        <div class="post-author-row">
          <div class="post-avatar">${initials}</div>
          <span class="post-author-name">${escHtml(data.authorName || "Anonymous")}</span>
          <span class="post-time">· ${timeAgo(data.createdAt)}</span>
        </div>
        <div class="post-body" id="body-${id}">${escHtml(data.content)}</div>
        <button class="read-more-btn" id="rmbtn-${id}" style="display:none">Read more ↓</button>
        <div class="post-footer-row">
          <div class="post-stats">
            <button class="stat-btn like-btn ${liked ? "liked" : ""}" data-action="like" data-id="${id}">
              <i class="fas fa-thumbs-up"></i>
              <span class="like-count">${likeCount(data.likes)}</span>
            </button>
            <button class="stat-btn toggle-replies-btn" data-action="toggle-replies" data-id="${id}">
              <i class="fas fa-comment"></i>
              <span id="rcount-${id}">0</span>
            </button>
          </div>
        </div>
      </div>
      <div class="replies-panel" id="replies-${id}">
        <ul class="reply-list" id="rlist-${id}"></ul>
        <div class="reply-form">
          <input class="reply-input" id="rinput-${id}" placeholder="Write a reply…" maxlength="500">
          <button class="reply-submit-btn" data-action="reply" data-id="${id}">
            <i class="fas fa-paper-plane"></i>
          </button>
        </div>
      </div>
    `;

    list.appendChild(card);

    // Read-more toggle
    requestAnimationFrame(() => {
      const bodyEl  = card.querySelector(`#body-${id}`);
      const rmBtn   = card.querySelector(`#rmbtn-${id}`);
      if (bodyEl && rmBtn && bodyEl.scrollHeight > bodyEl.clientHeight + 4) {
        rmBtn.style.display = "inline";
        rmBtn.addEventListener("click", () => {
          bodyEl.classList.toggle("expanded");
          rmBtn.textContent = bodyEl.classList.contains("expanded") ? "Show less ↑" : "Read more ↓";
        });
      }
    });
  });

  // Batch-load replies for all visible posts (avoids N+1 queries and N realtime channels)
  subscribeRepliesForPosts(posts.map(p => p.id));

  // Update hero stat
  const statEl = document.getElementById("stat-posts");
  if (statEl) statEl.textContent = posts.length;
}

/* ═══════════════════════════════════════════════════════════════
   LOAD POSTS (real-time)
═══════════════════════════════════════════════════════════════ */
function loadPosts() {
  if (unsubFn) unsubFn();
  const listEl = document.getElementById("postsList");
  if (listEl && window.acUI) {
    listEl.innerHTML = window.acUI.skeletons("forum", 4);
  }

  const filterVal = document.getElementById("categoryFilter")?.value || "all";
  let q = db.collection("posts").orderBy("createdAt", "desc");
  // Non-admins only see non-flagged posts
  if (!isAdmin) q = q.where("flagged", "==", false);

  unsubFn = q.onSnapshot(snapshot => {
    allPosts = snapshot.docs.map(d => {
      const data = d.data();
      return { id: d.id, data: { ...data, category: data.category || data.tags?.[0] || "General" } };
    }).filter(post => filterVal === "all" || post.data.category === filterVal);
    applySearch();
  }, err => {
    console.error("Posts load error:", err);
    const list = document.getElementById("postsList");
    if (window.acUI?.renderErrorState) {
      window.acUI.renderErrorState(list, {
        title: "Could not load discussions",
        description: err?.message || "Connection interrupted while loading forum posts.",
        retryText: "Retry Forum",
        onRetry: loadPosts
      });
    } else if (list) {
      list.innerHTML = `<div class="empty-state"><i class="fas fa-exclamation-triangle"></i><h3>Could not load posts</h3><p>${escHtml(err.message)}</p></div>`;
    }
  });
}

/* ═══════════════════════════════════════════════════════════════
   SEARCH (client-side instant)
═══════════════════════════════════════════════════════════════ */
let searchTimer;
document.getElementById("searchInput")?.addEventListener("input", function () {
  clearTimeout(searchTimer);
  searchTimer = setTimeout(applySearch, 200);
});

function applySearch() {
  const q = (document.getElementById("searchInput")?.value || "").toLowerCase().trim();
  const filtered = q
    ? allPosts.filter(p =>
        (p.data.title  || "").toLowerCase().includes(q) ||
        (p.data.content || "").toLowerCase().includes(q))
    : allPosts;
  renderPosts(filtered);
}

/* ═══════════════════════════════════════════════════════════════
   LOAD REPLIES (Batched — eliminates N+1 queries)
═══════════════════════════════════════════════════════════════ */
function renderRepliesForPost(postId, replies) {
  const ul = document.getElementById(`rlist-${postId}`);
  const countEl = document.getElementById(`rcount-${postId}`);
  if (!ul) return;
  ul.innerHTML = "";
  replies.forEach(item => {
    const r = item.data;
    const rid = item.id;
    const canDel = isAdmin || (currentUser && (r.authorId || r.userId) === currentUser.uid);
    const li = document.createElement("li");
    li.className = "reply-item";
    li.innerHTML = `
      <div class="reply-text-wrap">
        <div class="reply-author">${escHtml(r.authorName || r.user || "User")}</div>
        <div class="reply-text">${escHtml(r.text || r.content || "")}</div>
      </div>
      ${canDel ? `<button class="reply-del-btn" data-action="delete-reply" data-postid="${postId}" data-replyid="${rid}" title="Delete"><i class="fas fa-times"></i></button>` : ""}
    `;
    ul.appendChild(li);
  });
  if (countEl) countEl.textContent = replies.length;
}

function subscribeRepliesForPosts(postIds) {
  if (!postIds || !postIds.length) return;
  const CHUNK_SIZE = 100;
  for (let i = 0; i < postIds.length; i += CHUNK_SIZE) {
    const chunk = postIds.slice(i, i + CHUNK_SIZE);
    const unsub = db.collection("post_replies")
      .where("postId", "in", chunk)
      .orderBy("createdAt")
      .onSnapshot(snap => {
        const grouped = new Map();
        chunk.forEach(pid => grouped.set(pid, []));
        snap.forEach(doc => {
          const data = doc.data();
          const pid = data.postId;
          if (grouped.has(pid)) grouped.get(pid).push({ id: doc.id, data });
        });
        grouped.forEach((replies, pid) => renderRepliesForPost(pid, replies));
      });
    replySubscriptions.push(unsub);
  }
}

/* ═══════════════════════════════════════════════════════════════
   DELEGATED CLICK HANDLER
═══════════════════════════════════════════════════════════════ */
document.getElementById("postsList")?.addEventListener("click", async function (e) {
  const btn = e.target.closest("[data-action]");
  if (!btn) return;
  const { action, id: postId } = btn.dataset;

  if (action === "like") {
    if (!currentUser) { showToast("Log in to like posts.", "warning"); return; }
    const countEl = btn.querySelector(".like-count");
    const wasLiked = btn.classList.contains("liked");
    const prevCount = parseInt(countEl?.textContent || "0", 10) || 0;

    // Optimistic UI update
    btn.classList.toggle("liked", !wasLiked);
    if (countEl) countEl.textContent = Math.max(0, prevCount + (wasLiked ? -1 : 1));
    window.acUI?.pop(btn);

    btn.disabled = true;
    try {
      const { liked, likes } = await toggleMemberLike('posts', postId, currentUser.uid);
      btn.classList.toggle("liked", liked);
      if (countEl) countEl.textContent = likeCount(likes);
    } catch (error) {
      // Rollback on failure
      btn.classList.toggle("liked", wasLiked);
      if (countEl) countEl.textContent = prevCount;
      showToast(error.message, 'error');
    } finally { btn.disabled = false; }
    return;
  }

  if (action === "toggle-replies") {
    document.getElementById(`replies-${postId}`)?.classList.toggle("open");
    return;
  }

  if (action === "reply") {
    if (!currentUser) { showToast("Log in to reply.", "warning"); return; }
    const input = document.getElementById(`rinput-${postId}`);
    const text  = input?.value.trim();
    if (!text) return;

    // Optimistic reply insertion
    const ul = document.getElementById(`rlist-${postId}`);
    const countEl = document.getElementById(`rcount-${postId}`);
    const prevCount = parseInt(countEl?.textContent || "0", 10) || 0;
    const tempLi = document.createElement("li");
    tempLi.className = "reply-item ac-optimistic-pending";
    tempLi.innerHTML = `
      <div class="reply-text-wrap">
        <div class="reply-author">${escHtml(currentUser.displayName || "Anonymous")}</div>
        <div class="reply-text">${escHtml(text)}</div>
      </div>`;
    if (ul) ul.appendChild(tempLi);
    if (countEl) countEl.textContent = prevCount + 1;
    if (input) input.value = "";

    btn.disabled = true;
    try {
      await db.collection("posts").doc(postId).collection("replies").add({
        text,
        authorId: currentUser.uid,
        authorName: currentUser.displayName || "Anonymous",
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
      });
    } catch {
      // Rollback optimistic reply on failure
      tempLi.remove();
      if (countEl) countEl.textContent = prevCount;
      if (input && !input.value) input.value = text;
      showToast("Could not post reply.", "error");
    } finally { btn.disabled = false; }
    return;
  }

  if (action === "delete-post") {
    const card = btn.closest(".post-card");
    const performDelete = async () => {
      try {
        const replies = await db.collection("posts").doc(postId).collection("replies").get();
        const batch   = db.batch();
        replies.forEach(d => batch.delete(d.ref));
        await batch.commit();
        await db.collection("posts").doc(postId).delete();
      } catch {
        if (card) { card.style.display = ""; card.classList.remove("ac-optimistic-removing"); }
        showToast("Could not delete post.", "error");
      }
    };
    if (window.acUI?.toastWithUndo) {
      if (card) { card.classList.add("ac-optimistic-removing"); card.style.display = "none"; }
      window.acUI.toastWithUndo("Post deleted", {
        durationMs: 5000,
        onUndo: () => {
          if (card) { card.style.display = ""; card.classList.remove("ac-optimistic-removing"); }
        },
        onCommit: performDelete
      });
    } else {
      if (!confirm("Delete this post and all its replies?")) return;
      card?.classList.add("ac-optimistic-removing");
      await performDelete();
      showToast("Post deleted.", "success");
    }
    return;
  }

  if (action === "unflag") {
    await db.collection("posts").doc(postId).update({ flagged: false, moderationScore: 0 });
    showToast("Post approved & unflagged.", "success");
    return;
  }

  if (action === "delete-reply") {
    const { postid, replyid } = btn.dataset;
    const replyEl = btn.closest(".reply-item");
    const performReplyDelete = async () => {
      try {
        await db.collection("posts").doc(postid).collection("replies").doc(replyid).delete();
      } catch {
        if (replyEl) { replyEl.style.display = ""; replyEl.classList.remove("ac-optimistic-removing"); }
        showToast("Could not delete reply.", "error");
      }
    };
    if (window.acUI?.toastWithUndo) {
      if (replyEl) { replyEl.classList.add("ac-optimistic-removing"); replyEl.style.display = "none"; }
      window.acUI.toastWithUndo("Reply deleted", {
        durationMs: 5000,
        onUndo: () => {
          if (replyEl) { replyEl.style.display = ""; replyEl.classList.remove("ac-optimistic-removing"); }
        },
        onCommit: performReplyDelete
      });
    } else {
      if (!confirm("Delete this reply?")) return;
      await performReplyDelete();
    }
    return;
  }
});

/* ═══════════════════════════════════════════════════════════════
   CREATE POST SUBMIT
═══════════════════════════════════════════════════════════════ */
document.getElementById("create-post-form")?.addEventListener("submit", async function (e) {
  e.preventDefault();
  if (!currentUser) { showToast("You must be logged in.", "error"); return; }

  const title    = (document.getElementById("post-title")?.value || "").trim();
  const category = document.getElementById("post-category")?.value || "";
  const content  = (document.getElementById("post-content")?.value || "").trim();

  if (!title || !category || !content) {
    showToast("Please fill all required fields.", "warning"); return;
  }

  const btn = document.getElementById("submitPostBtn");
  if (btn) { btn.disabled = true; btn.innerHTML = '<i class="fas fa-circle-notch fa-spin"></i> Moderating…'; }

  try {
    const mod = await moderatePost(title, content);

    await db.collection("posts").add({
      title,
      content,
      tags: [category],
      authorId:        currentUser.uid,
      authorName:      currentUser.displayName || "Anonymous Member",
      createdAt:       firebase.firestore.FieldValue.serverTimestamp(),
      likes:           0,
      flagged:         mod.flagged,
      moderationScore: mod.score,
      modSource:       mod.source
    });

    createModal?.classList.remove("open");
    this.reset();
    const postCount = document.getElementById("postCount");
    if (postCount) postCount.textContent = "0";

    if (mod.flagged) {
      showToast(`Post flagged for review (score: ${mod.score.toFixed(3)}).`, "warning");
    } else {
      showToast("Post published successfully!", "success");
    }
  } catch (err) {
    console.error("Create post error:", err);
    showToast("Failed to publish. Please try again.", "error");
  } finally {
    if (btn) { btn.disabled = false; btn.innerHTML = '<i class="fas fa-paper-plane"></i> Publish Post'; }
  }
});

/* ═══════════════════════════════════════════════════════════════
   FILTER
═══════════════════════════════════════════════════════════════ */
document.getElementById("categoryFilter")?.addEventListener("change", loadPosts);

/* ═══════════════════════════════════════════════════════════════
   LOGOUT
═══════════════════════════════════════════════════════════════ */
document.getElementById("logout-btn")?.addEventListener("click", e => {
  e.preventDefault();
  auth.signOut().then(() => window.location.href = "login.html");
});

/* ═══════════════════════════════════════════════════════════════
   AUTH STATE
═══════════════════════════════════════════════════════════════ */
/* Auth State is handled by auth-guard.js */
auth.onAuthStateChanged(async user => {
  if (!user) return; // Guard handles redirect
  currentUser = user;

  const initials = (user.displayName || "U").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase();
  const avatarEl = document.getElementById("topbarAvatar");
  if (avatarEl) avatarEl.textContent = initials;

  try {
    const uDoc = await db.collection("users").doc(user.uid).get();
    if (uDoc.exists && uDoc.data().role === "admin") {
      isAdmin = true;
      const adminLink = document.getElementById("admin-link");
      if (adminLink) adminLink.style.display = "flex";
    }
  } catch (err) { console.warn("Admin check failed:", err); }

  loadPosts();
});

/* ═══════════════════════════════════════════════════════════════
   HERO STATS
═══════════════════════════════════════════════════════════════ */
db.collection("posts").get().then(s => {
  const el = document.getElementById("stat-posts");
  if (el) el.textContent = s.size;
}).catch(() => {});