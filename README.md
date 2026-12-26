<div align="center">

<!-- Official Brand Crest -->
<a href="https://github.com/Harshvats4140/ascentcircle">
  <img src="public/assets/images/ascentcirclelogo.png" alt="The Ascent Circle Official Logo" width="132" height="132" />
</a>

<h1>The Ascent Circle</h1>

<p>
  <strong>Where Learning Meets Doing</strong> — A Production-Hardened Student Ecosystem, Academic Hub, Project Incubator &amp; Aura AI Platform
</p>

<!-- 3D Animated Hero Banner featuring the Levitating Official Logo -->
<img src=".github/assets/hero-3d.svg" alt="The Ascent Circle — 3D Animated Hero Banner" width="100%" />

<br />
<br />

<!-- Tech Stack & Production Readiness Badges -->
[![Supabase](https://img.shields.io/badge/Supabase-Auth%20%7C%2022--Table%20RLS%20%7C%20Realtime-3ECF8E?style=for-the-badge&logo=supabase&logoColor=white)](https://supabase.com/)
[![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?style=for-the-badge&logo=nodedotjs&logoColor=white)](https://nodejs.org/)
[![Express 5](https://img.shields.io/badge/Express-5.3-0b2240?style=for-the-badge&logo=express&logoColor=white)](https://expressjs.com/)
[![Redis](https://img.shields.io/badge/Redis-Caching%20%26%20Queues-DC382D?style=for-the-badge&logo=redis&logoColor=white)](https://redis.io/)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-Pooled%20%26%20Indexed-4169E1?style=for-the-badge&logo=postgresql&logoColor=white)](schema.sql)
[![Groq AI](https://img.shields.io/badge/Groq-Llama%203.3%2070B-F55036?style=for-the-badge)](https://groq.com/)
[![OpenTelemetry](https://img.shields.io/badge/OpenTelemetry-W3C%20Tracing-F5A800?style=for-the-badge&logo=opentelemetry&logoColor=black)](lib/tracing.js)
[![Docker](https://img.shields.io/badge/Docker-Nginx%20%2B%20Cluster-2496ED?style=for-the-badge&logo=docker&logoColor=white)](docker-compose.yml)
[![PWA Ready](https://img.shields.io/badge/PWA-Installable-5A0FC8?style=for-the-badge&logo=pwa&logoColor=white)](public/manifest.json)
[![Tests](https://img.shields.io/badge/Tests-35%20Passing-16A96B?style=for-the-badge&logo=checkmarx&logoColor=white)](tests/site.test.cjs)

<br />

<p>
  <a href="#-3d-module-matrix--features"><strong>Features</strong></a> •
  <a href="#-live-3d-system-architecture"><strong>Architecture</strong></a> •
  <a href="#-production-engineering-highlights"><strong>Engineering</strong></a> •
  <a href="#-platform-modules-directory"><strong>Modules</strong></a> •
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

### 🔐 Accounts, RBAC & Database Security
- **Supabase Auth**: Supports Email/Password and Google OAuth sign-in with email verification (`verify-email.html`), mandatory profile onboarding (`complete-profile.html`), and route protection (`auth-guard.js`).
- **22-Table Row Level Security (`schema.sql`)**: Least-privilege PostgreSQL RLS across all 22 tables using `SECURITY DEFINER` role helpers (`is_staff()`, `is_admin()`, `current_user_role()`) that prevent role self-escalation, plus atomic `toggle_like` and `increment_faq_helpful` RPCs.
- **Hardened API Security**: Native **Argon2id** password hashing (`lib/security.js`), HMAC-signed `HttpOnly`/`SameSite=Lax`/`Secure` session cookies (`lib/cookies.js`), server-side RBAC middleware (`lib/rbac.js`), SQL injection guard (`lib/sql-guard.js`), sliding-window rate limiting (`lib/rate-limiter.js`), and server-only API keys.

### 🎓 Student Tools & Community Ecosystem
- **Home & Academic Roadmaps (`index.html`)**: Community landing hub with announcements popup, 4-year roadmaps, partner marquee, and peer WhatsApp group routing.
- **Notes Library (`notes.html`)**: Searchable academic resources, past papers, lab manuals, and handouts with debounced search, year/subject/type filters, saved bookmarks with **Undo** support, and **+10 Aura XP** on moderation approval.
- **Discussion Hub & Q&A (`forum.html`)**: Realtime moderated discussions with batched reply loading (eliminating N+1 queries), optimistic replies, and 5-second **Undo** on post/reply deletion.
- **Project Incubator (`project.html`, `project-detail.html`, `project-responses.html`)**: Publish project ideas with GIN-indexed `requiredSkills`, apply for roles, and review incoming applicants.
- **Events & Hackathons (`events.html`)**: Discover workshops, webinars, and hackathons with community event proposals and WebP-optimized media.
- **Student Dashboard (`dashboard.html`)**: Unified profile hub, live notifications, contribution analytics, virtual-scrolled leaderboard, Q&A with Undo deletion, and a built-in **SGPA / CGPA Calculator**.
- **Recognition & People (`walloffame.html`, `team.html`)**: Approved student achievements, Aura XP leaderboard, and core team gallery.
- **Support & Inquiries (`faq.html`, `contact.html`, `404.html`)**: Virtual-scrolled FAQs with atomic helpful votes, validated contact forms with clear error summaries, and a branded custom 404 page.

### 🤖 Aura AI Smart Guide
- Available as a **floating site-wide assistant** (`public/js/aura.js`) and **full-screen chat** (`public/chatbot.html`).
- Routed through `POST /api/aura` with Redis response caching, **Singleflight** request coalescing, **Circuit Breaker** protection, and Groq's `llama-3.3-70b-versatile` model — automatically falling back to an offline knowledge base if upstream AI is unavailable.

### 🛡️ Team Operations & Admin Control Center
- **Team Dashboard (`ascent.html`)**: Operational workspace for community queries, forum moderation, and contact inquiries.
- **Admin Console (`admin.html`)**: Moderation queues for notes, event proposals, and Wall of Fame entries, plus announcements, scheduled posts, audit logs, analytics, and media library management.

---

## 🏗️ Live 3D System Architecture

<div align="center">
  <img src=".github/assets/architecture-3d.svg" alt="The Ascent Circle 3D System Architecture" width="100%" />
</div>

<br />

| Layer | Technology | Responsibility |
| :--- | :--- | :--- |
| **Frontend & UX** | HTML5, CSS3 (`tokens.css`, `ui-polish.css`, `mobile.css`), Vanilla JS | 20 responsive zero-overflow pages, shared design tokens, skeleton loaders, optimistic UI, virtual scrolling, clear form error summaries, undo toasts, retryable error states & `prefers-reduced-motion` |
| **PWA & Media** | `manifest.json`, `sw.js`, WebP Pipeline, Brotli Compression | Installable PWA shell, lazy-loaded WebP images with transparent content negotiation, CLS guards & Brotli/Gzip compression (`compression.js`) |
| **Stateless API & Scaling** | Node.js 18+, Express 5 (`server.js`), Cluster (`cluster.js`), Worker (`worker.js`), Nginx | Stateless multi-process scaling, load balancing (`nginx.conf`), Redis/memory caching (`cache.js`), Singleflight deduplication, Circuit Breaker, Idempotency Keys & background job queue |
| **Database & Pooling** | Supabase (`@supabase/supabase-js` v2), PostgreSQL `pg` Pool (`lib/db-pool.js`) | 22-table PostgreSQL schema with **28 B-tree/GIN indexes**, full RLS, atomic RPCs, parameterized connection pooling, Realtime subscriptions & Storage |
| **Observability & Reliability** | OpenTelemetry (`lib/tracing.js`), Structured Logger (`lib/logger.js`), p95 SLO Monitor (`lib/metrics.js`) | W3C `traceparent` propagation, JSON logs with secret redaction, `/metrics` Prometheus scrape + `/readyz` SLO probes, API timeouts, automated gzipped backups & automated rollback gate |
| **AI Engine** | Groq API (`llama-3.3-70b-versatile`) | Server-side Aura AI chat completions using `GROQ_API_KEY` (never exposed to clients) |
| **Quality & Automation** | Node.js Test Runner (`node:test`), Dependabot, GitHub Actions | 35 automated unit + E2E integration tests, weekly Dependabot updates & CI security audit workflows |

---

## ⚡ Production Engineering Highlights

<table>
  <tr>
    <td width="50%" valign="top">
      <h4>🚀 Performance &amp; Scale</h4>
      <ul>
        <li><strong>Redis + In-Memory Cache</strong> with Singleflight request coalescing</li>
        <li><strong>Brotli &amp; Gzip Compression</strong> (skips already-compressed binary WebP/PNG)</li>
        <li><strong>28 PostgreSQL Indexes</strong> (composite B-tree, partial &amp; GIN skill index) + <code>pg</code> connection pooling</li>
        <li><strong>N+1 Query Elimination</strong> via batched <code>IN</code> reply subscriptions &amp; chunked <code>WriteBatch</code> deletes</li>
        <li><strong>Horizontal Scaling</strong> via Node Cluster, dedicated job worker, Docker Compose &amp; Nginx load balancer</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h4>🛡️ Security, Reliability &amp; UX</h4>
      <ul>
        <li><strong>22-Table RLS + Argon2id + RBAC</strong> + SQLi guard + rate limiting + secure <code>HttpOnly</code> cookies</li>
        <li><strong>Circuit Breaker, Idempotency Keys &amp; API Timeouts</strong> (504 Gateway Timeout on slow requests)</li>
        <li><strong>OpenTelemetry W3C Tracing</strong>, structured JSON logs, p95 latency SLO monitoring, automated backups &amp; rollback verification</li>
        <li><strong>Polished UX</strong>: Skeleton loaders, optimistic UI, virtual scrolling, clear form error summaries, 5s <strong>Undo</strong> toasts &amp; reduced-motion support</li>
        <li><strong>Automated Dependencies</strong>: Weekly Dependabot PRs &amp; GitHub Actions <code>npm audit</code> CI checks</li>
      </ul>
    </td>
  </tr>
</table>

---

## 🗺️ Platform Modules Directory

<details>
<summary><strong>📂 Click to explore all pages &amp; full repository layout</strong></summary>

<br />

| Module | File | Purpose |
| :--- | :--- | :--- |
| **Landing & Roadmaps** | `public/index.html` | Community home, announcements popup, 4-year roadmap & WhatsApp group modal |
| **Student Dashboard** | `public/dashboard.html` | Profile overview, notifications, analytics, virtual leaderboard, Q&A & SGPA/CGPA calculator |
| **Notes Library** | `public/notes.html` | Academic notes browser, debounced search, year/subject filters & Undo-backed bookmarks |
| **Discussion Hub** | `public/forum.html` | Realtime moderated forum discussions, batched replies & Undo post/reply deletion |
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
| **Help, Contact & 404** | `public/faq.html`, `public/contact.html`, `public/404.html` | Dynamic FAQs, validated contact forms & custom branded 404 page |

```text
the-ascent-circle/
├── .github/
│   ├── assets/                        # 3D animated README SVGs (with embedded official logo)
│   ├── dependabot.yml                 # Weekly automated npm, Docker & Actions dependency updates
│   └── workflows/                     # Automated backups, dependency audit & rollback deploy CI
├── lib/
│   ├── circuit-breaker.js             # Upstream fault isolation (CLOSED / OPEN / HALF_OPEN)
│   ├── cookies.js                     # HMAC-signed HttpOnly / SameSite / Secure session cookies
│   ├── db-pool.js                     # Parameterized PostgreSQL connection pooler (pg)
│   ├── idempotency.js                 # Replay-safe Idempotency-Key middleware
│   ├── job-queue.js & jobs.js         # Redis / in-memory async background job queue
│   ├── logger.js                      # Trace-correlated structured JSON logger with redaction
│   ├── metrics.js                     # Real-time p50/p95/p99 latency SLO & Prometheus exporter
│   ├── rate-limiter.js                # Sliding-window API/Auth/Aura rate limiter
│   ├── rbac.js                        # Role & permission guards (guest/user/team/admin)
│   ├── security.js                    # Native Argon2id password hashing & verification
│   ├── singleflight.js                # Concurrent duplicate API request coalescing
│   ├── sql-guard.js                   # SQL injection middleware & parameterized query builder
│   ├── timeout.js                     # Per-route AbortController API timeout middleware
│   ├── tracing.js                     # OpenTelemetry W3C traceparent + OTLP span exporter
│   └── validator.js                   # Server-side API payload & query validators
├── public/
│   ├── assets/images/                 # Official logo (ascentcirclelogo.png) & WebP media
│   ├── css/                           # tokens.css, ui-polish.css, mobile.css & page stylesheets
│   ├── js/                            # Page controllers, ui-polish.js, supabase-config.js & aura.js
│   └── *.html                         # 20 responsive HTML views (incl. custom 404.html)
├── scripts/                           # Backups, rollback verifier, WebP converter & media manifest
├── tests/                             # site.test.cjs & integration.test.cjs (35 automated tests)
├── schema.sql                         # Complete 22-table Postgres schema, 28 indexes, RLS & RPCs
├── server.js, cluster.js, worker.js   # Stateless API server, multi-core cluster & job worker
├── cache.js, compression.js           # Redis/memory cache & Brotli/Gzip middleware
├── Dockerfile, docker-compose.yml     # Multi-replica containerized deployment stack
└── nginx.conf                         # Least-connection reverse proxy & load balancer config
```

</details>

---

## 🎨 Visual Identity & Design System

- **Official Emblem**: [`public/assets/images/ascentcirclelogo.png`](public/assets/images/ascentcirclelogo.png) — circular Navy, Teal, and Ascent Lime upward crest representing continuous growth and peer collaboration.
- **Typography**: Pairs **Playfair Display** for editorial headings with **Plus Jakarta Sans** for crisp interface legibility.
- **Shared Design Tokens (`public/css/tokens.css`)**: Centralized spacing, radii, shadows, typography, motion curves, and light/dark palettes featuring Deep Navy (`#0b2240` / `#0d1826`), Electric Blue (`#2d8dd9` / `#5ba8f5`), Aura Gold (`#f5a623`), Emerald (`#2fd98a`), and Cosmic Violet (`#7c3aed`), with full `prefers-reduced-motion` support.

---

## 🚀 Quick Start & Local Setup

### 1. Prerequisites
- [**Node.js 18+**](https://nodejs.org/) (tested on Node 18–24)
- A [**Supabase**](https://supabase.com/) project
- A [**Groq API Key**](https://console.groq.com/keys) (optional — Aura falls back to its offline guide if omitted)
- Optional: **Redis** (`REDIS_URL`) for distributed caching/queues & **PostgreSQL Pool URL** (`DATABASE_POOL_URL`)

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

Key environment variables (see [`.env.example`](.env.example) for the complete list):

| Variable | Required | Description |
| :--- | :---: | :--- |
| `GROQ_API_KEY` | For live Aura AI | Groq API key used exclusively server-side by `POST /api/aura` |
| `SESSION_SECRET` | Recommended | 32+ byte random hex secret for HMAC-signed `HttpOnly` session cookies |
| `REDIS_URL` | Optional | Shared Redis URL for caching, rate limiting, idempotency & job queue |
| `DATABASE_POOL_URL` / `DATABASE_URL` | Optional | PostgreSQL pooler URL for `lib/db-pool.js` & automated `pg_dump` backups |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD_HASH` | Optional | Server-side admin login using an Argon2id password hash |
| `PORT` | Optional | Express server port (defaults to `3000`) |

### 4. Initialize the Supabase Database
1. Open your **Supabase SQL Editor** and run [`schema.sql`](schema.sql) to provision all 22 tables, 28 performance indexes, signup triggers, 22-table Row Level Security policies, and atomic RPC helpers (`toggle_like`, `increment_faq_helpful`).
2. Enable Email/Password and Google providers in **Supabase Auth** and configure allowed redirect URLs.
3. Create the `media-library` bucket in **Supabase Storage** for admin media uploads.

### 5. Run Locally

```bash
# Single stateless server
npm start

# Multi-core clustered server (horizontal scaling)
npm run start:cluster

# Dedicated background job worker
npm run start:worker

# Development mode with auto-reload
npm run dev
```

---

## 🧪 Testing & Verification

Run the full automated test suite (**35 unit + end-to-end integration tests** via Node.js native `node:test`):

```bash
npm test
```

| Script | Purpose |
| :--- | :--- |
| `npm test` | Runs all 35 tests across `tests/site.test.cjs` & `tests/integration.test.cjs` |
| `npm run backup` | Creates a verified gzipped database/storage backup with retention pruning |
| `npm run rollback:verify` | Health/readiness/p95 SLO verification gate for automated rollback |
| `npm run deps:audit` | Audits production dependencies (`npm audit --omit=dev`) |
| `npm run deps:check` | Lists outdated npm dependencies |
| `npm run convert:webp` | Batch-converts image assets to WebP |
| `npm run predeploy` | Regenerates `public/media-library.json` |

---

## 🌐 Deployment

- **Containerized Horizontal Stack (Recommended)**: Run `docker compose up -d --build` to launch stateless API replicas behind **Nginx** (`nginx.conf`), a dedicated background job worker, and **Redis** with live `/healthz`, `/readyz`, and `/metrics` probes.
- **Managed Node.js Hosting**: Deploy on Render, Railway, Fly.io, or a VPS running `npm run start:cluster` (or `npm start`) so static pages and all `/api/*` endpoints share one origin.
- **Hybrid Static + API Hosting**: `firebase.json` is configured with security headers and ignore rules for `public/`. If hosting static files separately, proxy `/api/*` to your hosted `server.js` instance.

---

<div align="center">

<!-- 3D Animated Horizon Footer -->
<img src=".github/assets/footer-3d.svg" alt="Rise Together with The Ascent Circle — 3D Animated Footer" width="100%" />

</div>
