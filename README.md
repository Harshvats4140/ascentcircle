<div align="center">

<!-- 3D Animated Hero Banner -->
<img src=".github/assets/hero-3d.svg" alt="The Ascent Circle — 3D Animated Hero Banner" width="100%" />

<br />
<br />

<!-- Tech Stack & Platform Badges -->
[![Supabase](https://img.shields.io/badge/Supabase-Auth%20%7C%20Postgres%20%7C%20Realtime-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express 5](https://img.shields.io/badge/Express-5.x-0b2240?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![Groq AI](https://img.shields.io/badge/Groq-Llama%203.3%2070B-F55036?style=for-the-badge)](https://groq.com/)
[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/JavaScript-ES%20Browser-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![PWA Ready](https://img.shields.io/badge/PWA-Installable-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)](public/manifest.json)

<br />

<p>
  <strong>The Ascent Circle</strong> is a student-led digital ecosystem bridging the gap between <em>learning</em> and <em>doing</em>.<br />
  Powered by a multi-page HTML5/CSS3/JS frontend, <strong>Supabase</strong> (Auth, 22-table PostgreSQL with RLS, Realtime &amp; Storage),<br />
  an <strong>Express 5</strong> API server, and <strong>Aura AI</strong> backed by Groq's Llama 3.3 70B Versatile model.
</p>

<p>
  <a href="#-3d-module-matrix--features"><strong>Features</strong></a> •
  <a href="#-live-3d-system-architecture"><strong>Architecture</strong></a> •
  <a href="#-platform-modules-directory"><strong>Pages &amp; Modules</strong></a> •
  <a href="#-quick-start--local-setup"><strong>Quick Start</strong></a> •
  <a href="#-testing--verification"><strong>Testing</strong></a> •
  <a href="#-deployment"><strong>Deployment</strong></a>
</p>

</div>

---

## ✨ 3D Module Matrix & Features

<div align="center">
  <img src=".github/assets/features-3d.svg" alt="The Ascent Circle 3D Isometric Feature Matrix" width="100%" />
</div>

<br />

### 🔐 Accounts & Member Access
- **Supabase Auth**: Supports Email/Password and Google OAuth sign-in with email verification (`verify-email.html`) and profile onboarding (`complete-profile.html`).
- **Route Protection (`auth-guard.js`)**: Verifies that signed-in members have completed their name, phone, academic year, course, and college before entering protected workflows.
- **Compatibility Adapter (`public/js/supabase-config.js`)**: Exposes a Firebase-style compatibility API for existing frontend scripts while routing authentication, database queries, and live Realtime subscriptions directly to Supabase.

### 🎓 Student Tools & Community Ecosystem
- **Home & Academic Roadmaps (`index.html`)**: Introduces the community, surfaces active announcements, and provides year-oriented roadmaps and peer WhatsApp group routing.
- **Notes Library (`notes.html`)**: Browse curated academic resources, past papers, lab manuals, and handouts filtered by year, subject, and type. New submissions enter a pending moderation queue and earn **+10 Aura XP** upon approval.
- **Discussion Hub & Q&A (`forum.html`)**: Ask academic questions, reply to peers, and receive live updates via Supabase Postgres change subscriptions, backed by client-side moderation checks.
- **Project Incubator (`project.html`, `project-detail.html`, `project-responses.html`)**: Publish project ideas with required skills, discover teammates, submit role applications, and review incoming applicants from dedicated management views.
- **Events & Hackathons (`events.html`)**: Discover workshops, webinars, and hackathons with registration links and community event proposal forms.
- **Student Dashboard (`dashboard.html`)**: Unified hub for member profiles, live notifications, contribution analytics, leaderboard previews, and a built-in **SGPA / CGPA Calculator**.
- **Recognition & People (`walloffame.html`, `team.html`)**: Celebrate approved student achievements and Aura XP leaders on the Wall of Fame, and meet the core creators and contributors on the Team page.
- **Support & Inquiries (`faq.html`, `contact.html`)**: Searchable FAQs, community queries, and math-CAPTCHA-protected inquiry forms.

### 🤖 Aura AI Smart Guide
- Accessible both as a **floating site-wide widget** (`public/js/aura.js`) and a **full-screen chat experience** (`public/chatbot.html`).
- Calls `POST /api/aura` on the Express server, forwarding bounded conversation context to Groq's OpenAI-compatible Chat Completions API (`llama-3.3-70b-versatile`) and returning context-aware suggestion chips.
- Automatically falls back to Aura's built-in offline keyword knowledge base whenever the API endpoint is unavailable.

### 🛡️ Team Operations & Admin Control Center
- **Team Dashboard (`ascent.html`)**: Dedicated operational workspace for managing community queries, forum posts, and contact inquiries.
- **Admin Console (`admin.html`)**: Full moderation queues for notes, event proposals, and Wall of Fame submissions, alongside tools for events, announcements, scheduled posts, audit logs, and media assets.
- **Media Library**: Managed via the Supabase Storage `media-library` bucket, complemented by `GET /api/media` on the Express server to safely enumerate allowed image assets under `public/assets`.
- **Database Security**: Production access controls are enforced via PostgreSQL **Row Level Security (RLS)** policies defined in [`schema.sql`](schema.sql).

---

## 🏗️ Live 3D System Architecture

<div align="center">
  <img src=".github/assets/architecture-3d.svg" alt="The Ascent Circle 3D System Architecture" width="100%" />
</div>

<br />

| Layer | Technology | Responsibility |
| :--- | :--- | :--- |
| **Frontend & UI** | HTML5, CSS3, Vanilla JS, Font Awesome 6 | 19 multi-page views, dark/light CSS token theming, glassmorphism & responsive mobile drawers (`mobile.css`) |
| **PWA Layer** | `manifest.json`, `sw.js`, `pwa-handler.js` | Installable web app shell caching, install banner prompts & push event scaffolding |
| **API & Static Server** | Node.js 18+, Express 5 (`server.js`) | Serves `public/` with strict extension allowlist, CSP/security headers, `POST /api/aura` & `GET /api/media` |
| **Database & Auth** | Supabase (`@supabase/supabase-js` v2) | Auth (Email/Google), 22-table PostgreSQL schema with RLS, Realtime subscriptions & Storage (`media-library`) |
| **AI Engine** | Groq API (`llama-3.3-70b-versatile`) | Server-side Aura AI chat completions using `GROQ_API_KEY` (never exposed to browser code) |
| **Testing & Tooling** | Node.js built-in Test Runner (`node:test`) | Automated verification of case-sensitive links, unique HTML IDs, JS syntax, auth flows & API routes |

> [!NOTE]
> **Backend Clarification:** There is no active Firestore data layer in the current implementation. Legacy Firebase-style helper names remain inside `public/js/supabase-config.js` as a compatibility adapter, and `firebase.json` remains configured for static hosting of `public/`, while all live application data and authentication run on **Supabase**.

---

## 🗺️ Platform Modules Directory

<details>
<summary><strong>📂 Click to explore all 19 web pages &amp; repository layout</strong></summary>

<br />

| Module | File | Purpose |
| :--- | :--- | :--- |
| **Landing & Roadmaps** | `public/index.html` | Community home, announcements popup, 4-year roadmap & WhatsApp group modal |
| **Student Dashboard** | `public/dashboard.html` | Profile overview, notifications, analytics, leaderboard & SGPA/CGPA calculator |
| **Notes Library** | `public/notes.html` | Academic notes browser, year/subject filters & resource submissions |
| **Discussion Hub** | `public/forum.html` | Realtime moderated forum discussions & Q&A threads |
| **Project Incubator** | `public/project.html` | Project showcase, skill filtering & posting new ideas |
| **Project Details** | `public/project-detail.html` | Individual project view & teammate application form |
| **Project Responses** | `public/project-responses.html` | Owner dashboard to review & manage incoming project applications |
| **Events Hub** | `public/events.html` | Workshops, hackathons, registrations & community event proposals |
| **Aura AI Full Chat** | `public/chatbot.html` | Full-screen Aura AI guide with suggestion chips & theme toggle |
| **Wall of Fame** | `public/walloffame.html` | Gamified achievements showcase & Aura XP leaderboard |
| **Team Directory** | `public/team.html` | Community leadership, roles & team moments gallery |
| **Team Dashboard** | `public/ascent.html` | Internal team workspace for queries, forum & contact operations |
| **Admin Console** | `public/admin.html` | Moderation queues, announcements, events, media picker & audit tools |
| **Auth & Onboarding** | `login.html`, `signup.html`, `verify-email.html`, `complete-profile.html` | End-to-end Supabase authentication & mandatory profile completion flow |
| **Help & Contact** | `public/faq.html`, `public/contact.html` | Dynamic FAQs & protected contact inquiry forms |

```text
the-ascent-circle/
├── .github/
│   ├── assets/                 # 3D animated README SVGs
│   └── workflows/              # Firebase Hosting CI/CD workflows
├── public/
│   ├── assets/                 # Logos, event banners, Wall of Fame & team imagery
│   ├── css/                    # Page stylesheets, dark/light tokens & mobile.css
│   ├── js/                     # Page controllers, supabase-config.js, auth-guard.js & aura.js
│   ├── manifest.json           # PWA manifest
│   ├── sw.js                   # Service worker
│   └── *.html                  # 19 multi-page HTML views
├── scripts/
│   ├── generate-media-manifest.js  # Predeploy static media index generator
│   └── batch-promote-users.js      # Admin user utility script
├── tests/
│   └── site.test.cjs           # Automated Node.js test suite
├── schema.sql                  # Complete 22-table Supabase PostgreSQL + RLS schema
├── server.js                   # Hardened Express 5 static + Aura/Media API server
├── firebase.json               # Static hosting headers & ignore rules
└── .env.example                # Environment variable template
```

</details>

---

## 🎨 Visual Identity & Design System

- **Typography**: Pairs **Playfair Display** for editorial headings with **Plus Jakarta Sans** for clean UI readability.
- **Design Tokenization**: Driven by CSS custom properties (`:root` and `:root[data-theme="dark"]`) featuring Deep Navy (`#0b2240` / `#0d1826`), Electric Blue (`#2d8dd9` / `#5ba8f5`), Aura Gold (`#f5a623`), Emerald (`#2fd98a`), and Cosmic Violet (`#7c3aed`).
- **Glassmorphism & Motion**: Translucent frosted surfaces (`backdrop-filter`), subtle skeleton shimmer loaders, toast notifications, and responsive slide-out mobile navigation (`public/css/mobile.css`).

---

## 🚀 Quick Start & Local Setup

### 1. Prerequisites
- [**Node.js 18+**](https://nodejs.org/)
- A [**Supabase**](https://supabase.com/) project
- A [**Groq API Key**](https://console.groq.com/keys) (optional — Aura falls back to its built-in offline guide if omitted)

### 2. Clone & Install

```bash
git clone https://github.com/Harshvats4140/ascentcircle.git
cd ascentcircle
npm install
```

### 3. Configure Environment Variables

```bash
cp .env.example .env
```

Set your server variables inside `.env`:

| Variable | Required | Description |
| :--- | :---: | :--- |
| `GROQ_API_KEY` | For live Aura AI | Groq API key used exclusively server-side by `POST /api/aura` |
| `PORT` | Optional | Express server port (defaults to `3000`) |

> [!TIP]
> The browser Supabase client is initialized in [`public/js/supabase-config.js`](public/js/supabase-config.js). During local development, you can override it without editing source files by setting `AC_SUPABASE_URL` and `AC_SUPABASE_ANON_KEY` in `localStorage`. **Never** expose a Supabase `service_role` key in browser code.

### 4. Initialize the Supabase Database
1. Open your **Supabase SQL Editor** and run [`schema.sql`](schema.sql) to provision all 22 tables (`users`, `projects`, `project_applications`, `posts`, `post_replies`, `qna`, `qna_replies`, `resources`, `events`, `event-proposals`, `walloffame`, `walloffame-proposals`, `teamGallery`, `faqs`, `announcements`, `auditLogs`, `communityQueries`, `inquiries`, `contributions`, `notifications`, `scheduledPosts`, `analytics`), signup triggers, and RLS policies.
2. Enable Email/Password and Google providers in **Supabase Auth** and configure your allowed redirect URLs.
3. Create the `media-library` bucket in **Supabase Storage** for admin media uploads.

### 5. Run Locally

```bash
# Production-style local run
npm start

# Development run with auto-reload (nodemon)
npm run dev

# Open http://localhost:3000
```

---

## 🧪 Testing & Verification

Run the built-in automated test suite (Node.js native `node:test`):

```bash
npm test
```

The suite in [`tests/site.test.cjs`](tests/site.test.cjs) validates:
- Case-sensitive existence of all local HTML links, scripts, stylesheets, and image references
- Uniqueness of every DOM `id` attribute across all pages
- Syntax parsing of every browser script and `public/sw.js`
- Supabase auth compatibility adapter behavior (signup verification & session hydration)
- Express server security headers, static allowlist filtering, and API validation

To regenerate the static media manifest before deploying:

```bash
npm run predeploy
```

---

## 🌐 Deployment

- **Full-Stack Deployment (Recommended)**: Deploy on a Node.js-capable host (Render, Railway, Fly.io, VPS, etc.) running `npm start` so both static pages and `/api/aura` + `/api/media` work seamlessly under one origin.
- **Hybrid Static + API Hosting**: `firebase.json` is configured with security headers and ignore rules for Firebase Hosting (`public/`). If deploying static files to Firebase Hosting, configure a rewrite/proxy for `/api/*` to a hosted instance of `server.js` — deploying `public/` alone will not run `/api/aura`.
- **Production Checklist**: Set `GROQ_API_KEY` and `PORT` in server environment variables, verify Supabase OAuth redirect URLs, keep `.env` out of Git, and audit PostgreSQL RLS policies before opening to members.

---

## 🔭 Roadmap & Future Improvements

<details>
<summary><strong>🚀 Planned enhancements for upcoming releases</strong></summary>

<br />

- **Security & Reliability**: Expand CI test coverage for RLS policies and moderation queues, add rate limiting to `/api/aura`, and gradually migrate remaining compatibility-adapter calls to direct Supabase v2 queries.
- **Student Experience**: Add validated direct file uploads for notes, opt-in push notification preferences, skill-based teammate matching in the Project Incubator, and editable saved academic roadmaps.
- **Aura AI Evolution**: Ground Aura responses in live platform content with direct deep-links to relevant pages and resources, plus expanded multilingual support and accessibility audits.

</details>

---

<div align="center">

<!-- 3D Animated Horizon Footer -->
<img src=".github/assets/footer-3d.svg" alt="Rise Together with The Ascent Circle — 3D Animated Footer" width="100%" />

</div>
