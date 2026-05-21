# 🌌 The Ascent Circle

[![Firebase](https://img.shields.io/badge/Firebase-FFCA28?style=for-the-badge&logo=firebase&logoColor=black)](https://firebase.google.com/)
[![HTML5](https://img.shields.io/badge/HTML5-E34F26?style=for-the-badge&logo=html5&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/HTML)
[![CSS3](https://img.shields.io/badge/CSS3-1572B6?style=for-the-badge&logo=css3&logoColor=white)](https://developer.mozilla.org/en-US/docs/Web/CSS)
[![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=for-the-badge&logo=javascript&logoColor=black)](https://developer.mozilla.org/en-US/docs/Web/JavaScript)
[![OpenAI](https://img.shields.io/badge/AI--Aura-412991?style=for-the-badge&logo=openai&logoColor=white)](https://openai.com/)

**The Ascent Circle** is a premium, highly interactive, and production-ready web ecosystem designed for student communities. Built on a fully serverless architecture using Firebase, it empowers students with resource sharing, active project collaboration, dynamic discussion forums, and automated AI assistance under a stunning modern UI.

---

## ✨ Key Features & Capabilities

### 🛡️ Core Authentication & Strict Profiling
- **Secure Onboarding**: Complete sign-up and sign-in flow powered by **Firebase Auth**, with automatic user verification using `verify-email.html`.
- **Strict Profile Gatekeeping**: Any user trying to access the circle is checked against database-enforced requirements (Name, Phone, Academic Year). Incomplete profiles are automatically redirected to `complete-profile.html` to guarantee authentic member directory data.
- **Global Security Guard**: Integrated `auth-guard.js` running on all dashboard and members-only routes.

### 📅 Premium Events & Partner Showcase
- **Glassmorphism Design**: High-depth, fluid cards rendered on dynamic event backdrops with smooth visual cues.
- **Partner Marquee**: An infinite-loop marquee showcasing community sponsors and partners with a stylized glass badge.
- **Side-Drawer Navigation**: Modern side-drawer interface for seamless viewing of event details, schedules, and active registrations.
- **Event Proposals**: Direct proposal submission pathway for verified team members with dynamic partner metadata support.

### 🤖 Aura AI Chatbot
- **Responsive Pinned UI**: Designed specifically to provide a non-scrolling, high-end app-like interface for mobile devices.
- **Contextual Dialogues**: Pinned touch-target suggestion chips situated perfectly above the dynamic keyboard area for rapid prompt selection.
- **Elegant Backdrop**: Glassmorphism chat container utilizing beautiful HSL-tuned gradients and smooth transitions.

### 📚 Global Resource Center (Study Notes)
- **Contrast-Polished Note Viewer**: An optimized grid presenting notes, slides, and cheat sheets with rich tags.
- **Direct Downloads**: Instantly download community notes with clear, secure backend access checks.
- **Moderation Queue**: Member-submitted notes enter a `pending` state, allowing administrators to audit materials before they are listed globally.

### 💬 Moderated Q&A & Community Forums
- **Real-Time Interactive Threads**: High-performance community forum utilizing real-time Firestore listeners.
- **Automated Text Moderation**: Cloud functions (`functions/index.js`) filter posts through a custom, locally managed blocklist to flag abusive words instantly.
- **Visual Avatar Rails**: Clean user profile displays and categorized reply nesting.

### 🏆 Gamified Wall of Fame
- **Dynamic Leaderboard**: Visualizes the top community members based on system points.
- **Point Economy**: Users earn points dynamically for community actions (publishing notes, launching verified projects, or supporting active forums).

### 🛠️ Professional Administrator Console
- **Direct User Controls**: Audit and edit Auth profiles directly (list users, toggle status to disable/enable, generate password resets, or permanently delete).
- **Queue Management**: Review pending event proposals and approve study material uploads in real time.
- **Side-Drawer Views**: Quick-action side rails keeping management interactions light, modern, and rapid.

---

## 🎨 Premium Visual Identity & Design System

The platform has been designed from the ground up to provide a premium, cohesive, and deeply aesthetic user experience:
- **Fonts**: Leverages clean, premium typography using Google Fonts (**Outfit** for high-impact headings and **Inter** for exceptional body readability).
- **Aesthetic Foundations**: Fully utilizes CSS variables for design tokenization, featuring glassmorphism surfaces (`backdrop-filter`), rich dark mode palettes, subtle shimmer loading states, and elegant micro-animations on interactive states.
- **Responsive Mechanics**: Tailored with custom mobile media queries, a slide-out hamburger control menu, and fixed screen-height safeguards to prevent mobile body overflows.
- **PWA Ready**: Progressive Web App capabilities included via `sw.js` and a defined `manifest.json` for rapid caching and installation support.

---

## 💻 Tech Stack & Architecture

```mermaid
graph TD
    A[Frontend: Vanilla HTML5 / CSS3 / ES6 Javascript] -->|Firebase Client SDK| B[Firebase Auth]
    A -->|Firebase Client SDK| C[Cloud Firestore]
    A -->|Firebase Client SDK| D[Cloud Storage]
    A -->|App Check: reCAPTCHA v3| E[Firebase App Check Security Layer]
    C -->|"Trigger: posts/{postId}"| F[Firebase Cloud Functions]
    F -->|Moderate Content| C
    F -->|Admin SDK Actions| B
```

- **Frontend**: Single-Page & Multi-Page layouts using Vanilla JS, customized high-end CSS, and Tailwind triggers.
- **Database**: **Cloud Firestore** for real-time document collections.
- **Storage**: **Firebase Cloud Storage** for high-performance file sharing and downloads.
- **Compute**: **Firebase Cloud Functions (Node.js 20)** handling automated post moderation and Auth administration routines.
- **Security**: **Firebase App Check** configured with ReCaptcha V3.

---

## 🚀 Getting Started & Setup

### 1. Prerequisites
- [Node.js](https://nodejs.org/) (Version 18 or 20 recommended)
- [Firebase CLI](https://firebase.google.com/docs/cli) (`npm install -g firebase-tools`)

### 2. Install Dependencies
Restore dependencies in both the root directory and the cloud functions directory:
```bash
# Root dependencies
npm install

# Functions dependencies
cd functions
npm install
cd ..
```

### 3. Environment Variables
Local secrets are fully isolated from version control. Configure your variables using `.env` files.

#### Root `.env` Configuration
Create a `.env` file in the root workspace directory:
```env
# --- Firebase Client Configuration ---
FIREBASE_API_KEY="YOUR_FIREBASE_API_KEY"
FIREBASE_AUTH_DOMAIN="YOUR_PROJECT_ID.firebaseapp.com"
FIREBASE_PROJECT_ID="YOUR_PROJECT_ID"
FIREBASE_STORAGE_BUCKET="YOUR_PROJECT_ID.appspot.com"
FIREBASE_MESSAGING_SENDER_ID="YOUR_MESSAGING_SENDER_ID"
FIREBASE_APP_ID="YOUR_APP_ID"
FIREBASE_MEASUREMENT_ID="YOUR_MEASUREMENT_ID"
GROQ_API_KEY="YOUR_GROQ_API_KEY"
```

#### Cloud Functions `.env` Configuration
Create a `.env` file in the `functions/` directory:
```env
PERSPECTIVE_API_KEY="YOUR_PERSPECTIVE_API_KEY"
OPENAI_API_KEY="YOUR_OPENAI_API_KEY"
```

### 4. Running the Development Servers
Use the Firebase emulator suite to run the database and functions locally:
```bash
# Start the Firestore and Cloud Function Emulators
npm run serve
```
For local static rendering, serve the `public/` directory via any local static server (e.g., Live Server or Npx Serve).

---

## 🔒 Security Configuration
Database protection is fully enforced using strict validation schemas.
- **Firestore Security Rules**: Rules are structured inside `firestore.rules` preventing unauthenticated write requests and ensuring data structures match specified schemas.
- **App Check Protection**: ReCAPTCHA v3 tokens are required on the web client (`public/js/firebase-config.js`). Local development utilizes standard `self.FIREBASE_APPCHECK_DEBUG_TOKEN = true` to facilitate debugging with the emulator.

---

## 📜 Deployment

Deploy the entire suite (Hosting, Firestore rules, and Cloud Functions) using the Firebase CLI:
```bash
# Deploy both Cloud Functions and Web Hosting components
firebase deploy
```
