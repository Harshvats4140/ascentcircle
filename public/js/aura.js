/* ════════════════════════════════════════
   AURA — THE ASCENT CIRCLE AI GUIDE
   Centralized Knowledge Base & Logic
   Version 2.2 - Design Sync Master
════════════════════════════════════════ */

const CONTACT_INFO = {
  email: 'ascentcircle.community@gmail.com',
  phone: '+91 8708083952',
  whatsapp: 'https://chat.whatsapp.com/G7riibhO9XS4KzJTbm1m0O',
  linkedin: 'https://www.linkedin.com/company/the-ascent-circle',
  instagram: 'https://www.instagram.com/ascent_circle',
  contact_page: 'contact.html'
};

const AURA_KB = [
  /* ── GREETINGS & IDENTITY ── */
  {
    k: ['hi', 'hello', 'hey', 'hiya', 'sup', 'good morning', 'good afternoon', 'namaste', 'helo', 'hii', 'heya'],
    r: `👋 **Hi there!** I'm **Aura**, your friendly neighborhood guide to **The Ascent Circle**! ✨\n\nI'm so glad you're here! I can help you with all sorts of things:\n- 🗂️ **Navigating** the platform with ease\n- 📚 Finding the best **notes & resources**\n- 🚀 Launching ideas in the **Project Incubator**\n- 💬 Joining the buzz in the **Discussion Hub**\n- 📊 Tracking scores with the **GPA Calculator**\n- 🗓️ Checking out upcoming **Events**\n\nWhat's on your mind today? 😊`,
    s: ['What is Ascent Circle?', 'How do I sign up?', 'Show all features']
  },
  {
    k: ['who are you', 'who r u', 'what are you', 'what is aura', 'tell me about yourself', 'introduce yourself', 'your name', 'aura'],
    r: `✨ I'm **Aura** — your digital mentor and guide for **The Ascent Circle**! 🤖\n\nThink of me as your personal assistant for this community. I'm here to:\n- Help you find exactly what you need\n- Explain how all our cool features work\n- Answer any "how-to" questions\n- Make sure you have the best experience possible!\n\nI'm always learning, just like you! How can I help you grow today? 🌟`,
    s: ['What is Ascent Circle?', 'Show me all features', 'How do I get started?']
  },

  /* ── GPA CALCULATOR ── */
  {
    k: ['gpa', 'cgpa', 'sgpa', 'calculator', 'calculate gpa', 'grade', 'grades', 'score', 'percentage', 'cgpa calculator'],
    r: `📊 **Track Your Success!**\n\nOur **GPA & CGPA Calculator** is designed to make academic tracking a breeze! 🎓\n\n**Quick Access:**\n1. Head over to your **[Dashboard](dashboard.html)**\n2. Look for **"GPA Calculator"** in the sidebar\n\n**Why you'll love it:**\n- 📈 Calculate SGPA for each semester\n- 🎓 Get your overall CGPA instantly\n- 🔢 Optimized for the CU grading system (A+=10, etc.)\n- 💾 Your data stays updated in real-time!\n\nNeed help entering your grades? Just ask! ✍️`,
    s: ['Go to Dashboard', 'How do points work?', 'Where are notes?']
  },

  /* ── PLATFORM CORE & MISSION ── */
  {
    k: [
      'what is ascent circle', 'what is this platform', 'tell me about ascent circle',
      'about this website', 'explain this site', 'what does this do', 'about', 'about us',
      'what is this', 'website info', 'platform info', 'ascent circle info', 'vision',
      'mission', 'purpose', 'goal', 'why ascent circle', 'about the platform',
      'about content', 'site info', 'roadmap', 'platform details', 'who are you guys'
    ],
    r: `🎓 **The Ascent Circle** is a vibrant student-led ecosystem built to bridge the gap between learning and doing! 🚀\n\n**Our Mission:** To provide every student with the resources, mentorship, and team they need to succeed.\n\n**Key Features:**\n- 📚 **[Notes Library](notes.html)** — 150+ academic resources\n- 💬 **[Discussion Hub](forum.html)** — Where ideas meet answers\n- 🚀 **[Project Incubator](project.html)** — Where dreams find teams\n- 📊 **[GPA Calculator](dashboard.html)** — Track your academic progress\n- 🏆 **[Wall of Fame](wall-of-fame.html)** — Recognition for your hard work\n\nIt's your one-stop-shop for everything you need to excel in college! 🌟`,
    s: ['How do I join?', 'Show all features', 'Meet the Team']
  },
  {
    k: ['how to start', 'get started', 'getting started', 'new here', 'first time', 'where to begin', 'how to use', 'tutorial', 'guide'],
    r: `🚀 **Welcome to the Family!** Here's how to kickstart your journey:\n\n1. **[Create Account](signup.html)** — It only takes a minute!\n2. **[Verify Email](login.html)** — Secure your spot in the circle\n3. **[Setup Profile](complete-profile.html)** — Tell us what you're passionate about\n4. **Explore [Dashboard](dashboard.html)** — Dive into your personalized home!\n\nI'll be right here if you need any help along the way! Ready? Let's go! 🌈`,
    s: ['Sign Up now', 'What is the dashboard?', 'Browse Notes']
  },

  /* ── RESOURCES & NOTES ── */
  {
    k: ['notes', 'notes library', 'resources', 'study material', 'past paper', 'papers', 'lab manual', 'assignment', 'project report', 'pyq', 'handout', 'pdf', 'study guide'],
    r: `📚 **Master Your Subjects!**\n\nOur **Notes Library** is packed with **150+ peer-contributed resources** to help you ace your exams! 📖\n\n- 📂 **Everything Organized:** Find exactly what you need by Year and Subject\n- 📄 **All Types:** Notes, Past Papers, Lab Manuals, and more!\n- 📤 **Be a Hero:** Share your own notes and earn **+10 points** to climb the leaderboard!\n\nCheck it out here: **[Notes Library](notes.html)**. Happy studying! ✍️`,
    s: ['How to submit notes?', 'Search for subjects', 'How to earn points?']
  },

  /* ── DISCUSSIONS ── */
  {
    k: ['discussion', 'forum', 'ask question', 'how to post', 'q&a', 'community forum', 'post question'],
    r: `💬 **Join the Conversation!**\n\nThe **Discussion Hub** is the heart of our community. Got a doubt? Just ask! 🗣️\n\n- 📝 **Ask Away:** Use the "+ New Discussion" button to start a thread\n- 👍 **Give & Take:** Like and reply to help your fellow students\n- 🛡️ **Always Safe:** Our friendly AI (that's me!) keeps things respectful.\n\nSee what's trending: **[Discussion Hub](forum.html)**. See you there! 👋`,
    s: ['How to post?', 'View latest topics', 'What is AI moderation?']
  },

  /* ── PROJECTS ── */
  {
    k: ['project', 'incubator', 'collaborate', 'find team', 'team up', 'project ideas'],
    r: `🚀 **Build Something Amazing!**\n\nGot a big idea? The **Project Incubator** is the perfect place to find your dream team! 🤝\n\n- 💡 **Share Your Vision:** Post your project and what skills you need\n- 🤝 **Join a Mission:** Browse projects and apply to the ones you love\n- 🔔 **Stay Updated:** I'll notify you the moment an owner reviews your request!\n\nLet's build the future: **[Project Incubator](project.html)**. 🛠️`,
    s: ['Post a project', 'Browse projects', 'View my applications']
  },

  /* ── PLACEMENT & JOBS ── */
  {
    k: ['placement', 'job', 'interview', 'tpp', 'company', 'preparation', 'internship', 'career', 'roadmap'],
    r: `💼 **Prep for the Future!**\n\nWe're dedicated to helping you land your dream role! 🚀\n\n- 🗺️ **Success Roadmaps:** Check the Career Roadmaps on our [Home page](index.html).\n- 📑 **TPP Resources:** We've got specialized notes in the [Notes Library](notes.html).\n- 🤝 **Insider Tips:** Ask seniors about their interview experiences in the [Forum](forum.html).\n\nKeep contributing — our top members often get exclusive referrals! 🌟`,
    s: ['View Roadmaps', 'Notes Library', 'Upcoming Workshops']
  },

  /* ── TEAM & CONTACT ── */
  {
    k: ['team', 'founders', 'harsh vats', 'brahamjeet', 'atishay', 'contact', 'help', 'support', 'email', 'bug', 'feedback', 'who made this', 'creators', 'owners', 'developers', 'contact team', 'team info', 'about us', 'about the team', 'developers of this site'],
    r: `👥 **We're Here for You!**\n\nNeed a human touch? The team is always ready to help! ❤️\n- **The Crew:** Meet the faces behind the platform at the **[Team Page](team.html)**.\n- **Support:** Drop us a line at **${CONTACT_INFO.email}**.\n- **Feedback:** Found a bug? Have an idea? Tell us on the **[Contact Page](contact.html)**.\n\nWe usually get back to you within **24 hours**! ⏰`,
    s: ['Join WhatsApp', 'Meet the Team', 'Report a Bug']
  },

  /* ── SOCIAL & COMMUNITY ── */
  {
    k: ['whatsapp', 'instagram', 'linkedin', 'social media', 'group'],
    r: `🌐 **Stay in the Loop!**\n\nDon't miss out on the latest updates, memes, and networking opportunities! 📲\n\n- 📸 **[Instagram](${CONTACT_INFO.instagram})** — For the best community vibes\n- 💼 **[LinkedIn](${CONTACT_INFO.linkedin})** — For the professional side of things\n- 💬 **[WhatsApp Group](${CONTACT_INFO.whatsapp})** — Chat with 10000+ members instantly!\n\nCome say hi! 👋`,
    s: ['Join WhatsApp', 'Follow on Instagram']
  },
  {
    k: ['what can you do', 'features', 'help me', 'show all features', 'list features', 'capabilities'],
    r: `✨ **I'm your all-in-one assistant!** Here's a taste of what I can do for you:\n\n1. 🗂️ **Navigation** — I'll show you the way to any page\n2. 📚 **Study Power** — Access 150+ curated notes\n3. 🚀 **Project Match** — Find teammates for your next big thing\n4. 💬 **Community Wisdom** — Get your questions answered in the Forum\n5. 📊 **Academic Track** — Use our custom GPA calculator\n6. 🗓️ **Events** — Never miss a workshop or hackathon\n7. 🏆 **Wall of Fame** — Get the recognition you deserve!\n\nJust ask, and I'll guide you! What's first? 🌈`,
    s: ['Browse Notes', 'Join a Project', 'GPA Calculator']
  },
  {
    k: ['how to sign up', 'how do i sign up', 'create account', 'register', 'how to register'],
    r: `🔐 **Joining the Circle is easy and fun!** 🎈\n\n1. Head to the **[Sign Up](signup.html)** page\n2. Choose **Email** or **Google Account** for a quick start\n3. Complete your profile and snag your first **10 XP**! 🌟\n\nI'm here to help if you hit any bumps. Can't wait to see you inside! 😊`,
    s: ['Sign Up now', 'Why join?', 'How to earn points?']
  },
  {
    k: ['my profile', 'profile', 'account', 'dashboard', 'settings', 'user profile', 'my account', 'user dashboard'],
    r: `👤 **Your Personal Command Center!**\n\nYour **[Dashboard](dashboard.html)** is where the magic happens! 🌟\n\n- 🖼️ **My Profile:** View your stats, contributions, and your **XP Leaderboard** rank.\n- ⚙️ **Account Settings:** Update your info or change your profile picture.\n- 📊 **Activity:** Track your notes, projects, and discussions in one place.\n\nReady to see your progress? **[Go to My Profile](dashboard.html)**! 🚀`,
    s: ['Go to Dashboard', 'How to earn XP?', 'GPA Calculator']
  },
  {
    k: ['wall of fame', 'leaderboard', 'top contributors', 'rank', 'ranking', 'fame', 'champions'],
    r: `🏆 **Meet the Legends!**\n\nThe **Wall of Fame** celebrates our most active and helpful community members! 🌟\n\n- 🥇 **Rankings:** See who's leading the pack in XP and contributions.\n- 💎 **Achievements:** Earn badges for sharing notes and helping others.\n- 🚀 **Get Noticed:** Top members often get exclusive perks and networking opportunities!\n\nCheck out the champions: **[Wall of Fame](wall-of-fame.html)**. Will you be next? 😎`,
    s: ['How to earn points?', 'View Leaderboard', 'Browse Notes']
  },
  {
    k: ['site navigation', 'navigation', 'map', 'where is', 'how to find', 'menu', 'pages'],
    r: `🗺️ **Never get lost!** Here's a quick map of **The Ascent Circle**:\n\n- 🏠 **[Home](index.html)** — Overview & News\n- 📚 **[Notes](notes.html)** — Study Resources\n- 💬 **[Forum](forum.html)** — Discussions\n- 🚀 **[Projects](project.html)** — Collaboration\n- 📊 **[Dashboard](dashboard.html)** — Your Profile & GPA\n- 🗓️ **[Events](events.html)** — Upcoming Workshops\n- 👥 **[Team](team.html)** — About Us\n\nStill looking for something specific? Just ask! 🧭`,
    s: ['Show all features', 'What is Ascent Circle?', 'Contact team']
  },
  {
    k: ['events', 'upcoming events', 'workshops', 'hackathons', 'webinars', 'seminars', 'contest', 'event', 'competition'],
    r: `🗓️ **Stay Ahead of the Curve!**\n\nDon't miss out on the latest workshops, hackathons, and networking sessions! 🚀\n\n- 📅 **Upcoming:** Check out what's happening next in the **[Events Page](events.html)**.\n- 🏆 **Workshops:** Level up your skills with hands-on sessions led by industry experts.\n- 🚀 **Hackathons:** Build, innovate, and compete for amazing prizes!\n\nWant to host an event? [Contact the Team](contact.html) to discuss your idea! 💡`,
    s: ['View latest events', 'How to join?', 'Wall of Fame']
  }
];

const FALLBACK_AURA = `Hmm, I'm still learning that one! 🤔 But don't worry, I can still help you with:\n\n- 📚 [Notes & Resources](notes.html)\n- 💬 [Community Discussions](forum.html)\n- 🚀 [Building Projects](project.html)\n- 📊 [GPA Tracking](dashboard.html)\n\nTry rephrasing your question or pick a topic below! 🤖✨`;

/* ════════════════════════════════════════
   AURA BRAIN - Optimized NLP Engine
   (No changes needed to core logic)
════════════════════════════════════════ */

function auraBrain(input) {
  const query = input.toLowerCase().replace(/[?!.,;:'"]/g, '').trim();
  if (!query) return null;

  let bestMatch = null;
  let highestScore = 0;

  AURA_KB.forEach(entry => {
    let score = 0;
    entry.k.forEach(keyword => {
      if (query === keyword) score += 100;
      else if (query.includes(keyword)) score += (keyword.length * 2);
      else {
        const queryWords = query.split(' ');
        const kwWords = keyword.split(' ');
        const matches = kwWords.filter(w => queryWords.includes(w));
        if (matches.length === kwWords.length) score += kwWords.length * 5;
        else if (matches.length > 0) score += matches.length * 1.5;
      }
    });

    if (score > highestScore) {
      highestScore = score;
      bestMatch = entry;
    }
  });

  if (highestScore > 2) {
    return {
      response: bestMatch.r,
      suggestions: bestMatch.s || []
    };
  }

  return {
    response: FALLBACK_AURA,
    suggestions: ['What is Ascent Circle?', 'Show all features', 'Contact team']
  };
}

/* ════════════════════════════════════════
   AURA UI CONTROLLER
════════════════════════════════════════ */

const AuraUI = {
  isTyping: false,
  inited: false,

  init(config = { mode: 'widget' }) {
    this.config = config;
    this.setupEventListeners();

    if (this.config.mode === 'full') {
      this.initFullMode();
    } else {
      this.initWidgetMode();
    }
  },

  initWidgetMode() {
    const widget = document.getElementById('aura-widget');
    if (!widget) return;

    // Inject enhanced header and footer if not present
    if (!widget.querySelector('.wh-status')) {
      const header = widget.querySelector('.widget-header');
      if (header) {
        header.innerHTML = `
        <div class="wh-left">
          <div class="wh-avatar"><img src="assets/images/aura-logo.svg" style="width:100%;height:100%;border-radius:50%;object-fit:cover;"></div>
          <div class="wh-info">
            <div class="wh-name">Aura</div>
            <div class="wh-status">Online • AI Website Guide</div>
          </div>
        </div>
        <div class="wh-actions">
          <button class="wh-btn" id="widgetFullBtn" title="Full Screen"><i class="fas fa-expand"></i></button>
          <button class="wh-btn" id="widgetCloseBtn" title="Close"><i class="fas fa-times"></i></button>
        </div>
      `;
      }
    }

    if (!widget.querySelector('.widget-footer')) {
      const footer = document.createElement('div');
      footer.className = 'widget-footer';
      footer.innerHTML = `AURA ✨ Official Guide of The Ascent Circle`;
      widget.appendChild(footer);
    }
  },

  setupEventListeners() {
    const isWidget = this.config.mode === 'widget';
    const sendBtn = document.getElementById(isWidget ? 'widgetSendBtn' : 'fullChatSendBtn');
    const input = document.getElementById(isWidget ? 'widgetInput' : 'fullChatInput');

    if (sendBtn && input) {
      sendBtn.onclick = () => this.handleUserAction();
      input.onkeydown = (e) => {
        if (e.key === 'Enter' && !e.shiftKey) {
          e.preventDefault();
          this.handleUserAction();
        }
      };
    }

    // ── THEME TOGGLE LOGIC ──
    const addThemeToggle = (headerSelector) => {
      const header = document.querySelector(headerSelector);
      if (header && !header.querySelector('.theme-local-toggle')) {
        const toggle = document.createElement('button');
        toggle.className = 'wh-btn theme-local-toggle';

        // Default to platform theme if no local preference
        let savedTheme = localStorage.getItem('aura-theme');
        if (!savedTheme) {
          savedTheme = document.documentElement.getAttribute('data-theme') || 'dark';
        }
        const isCurrentlyLight = savedTheme === 'light';
        toggle.innerHTML = isCurrentlyLight ? '<i class="fas fa-sun"></i>' : '<i class="fas fa-moon"></i>';

        toggle.style.marginLeft = '8px';
        toggle.title = "Toggle Chat Theme";

        const actions = header.querySelector('.wh-actions') || header.querySelector('.full-chat-actions');
        if (actions) actions.appendChild(toggle); // Put at the end (right)

        toggle.onclick = (e) => {
          e.stopPropagation();
          this.toggleLocalTheme(toggle);
        };

        // Initial state
        if (isCurrentlyLight) {
          this.toggleLocalTheme(toggle, true);
        } else if (savedTheme === 'dark') {
          // Explicitly ensure dark theme class is NOT present or handled
          const container = isWidget ? document.getElementById('aura-widget') : document.querySelector('.full-page-chatbot');
          if (container) container.classList.remove('light-theme');
        }
      }
    };

    if (isWidget) {
      addThemeToggle('.widget-header');
    } else {
      addThemeToggle('.chat-header'); // For full mode
    }

    // ── GLOBAL DELEGATION ──
    document.addEventListener('click', (e) => {
      // 1. Suggestion Chips (Dynamic & Static)
      const chip = e.target.closest('.suggestion-chip, .w-chip');
      if (chip) {
        const text = chip.innerText.replace(/^[^a-zA-Z0-9]+/, '').trim();
        this.handleUserAction(text);
        return;
      }

      // 2. Sidebar Buttons (Full Page)
      const sideBtn = e.target.closest('.quick-topic');
      if (sideBtn) {
        const text = sideBtn.innerText.trim();
        console.log('[Aura] Sidebar topic clicked:', text);
        this.handleUserAction(text);
        return;
      }

      // 3. Widget Controls
      if (e.target.closest('#widgetCloseBtn')) {
        const widget = document.getElementById('aura-widget');
        const fab = document.getElementById('aura-fab');
        if (widget && fab) {
          widget.classList.remove('open');
          fab.classList.remove('active');
          fab.innerHTML = `<img src="assets/images/aura-logo.svg" alt="Aura" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
          document.body.style.overflow = ''; // Unlock scroll
        }
      }
      if (e.target.closest('#widgetFullBtn')) {
        window.location.href = 'chatbot.html';
      }

      // 4. Mobile Nav Integration
      if (e.target.closest('#mobileAuraLink')) {
        e.preventDefault();
        const fab = document.getElementById('aura-fab');
        if (fab) {
          fab.click();
          // On mobile, also scroll to top to ensure visibility
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      }
    });

    if (isWidget) {
      const fabContainer = document.querySelector('.aura-fab-container');
      const fab = document.getElementById('aura-fab');
      const widget = document.getElementById('aura-widget');

      if (fabContainer && fab && widget) {
        // Use Avatar by default
        fab.innerHTML = `<img src="assets/images/aura-logo.svg" alt="Aura" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;

        // DRAGGABLE LOGIC - Apply to container
        let isDragging = false;
        let startX, startY, initialX, initialY;

        const startDragging = (clientX, clientY) => {
          isDragging = false;
          startX = clientX;
          startY = clientY;
          const rect = fabContainer.getBoundingClientRect();
          initialX = rect.left;
          initialY = rect.top;
        };

        const doDragging = (clientX, clientY) => {
          if (window.innerWidth <= 768) return; // Disable dragging on mobile (full screen mode)

          if (Math.abs(clientX - startX) > 5 || Math.abs(clientY - startY) > 5) {
            isDragging = true;
            fabContainer.style.cursor = 'grabbing';
            fabContainer.style.bottom = 'auto';
            fabContainer.style.right = 'auto';

            let nextX = initialX + (clientX - startX);
            let nextY = initialY + (clientY - startY);

            nextX = Math.max(10, Math.min(window.innerWidth - fabContainer.offsetWidth - 10, nextX));
            nextY = Math.max(10, Math.min(window.innerHeight - fabContainer.offsetHeight - 10, nextY));

            fabContainer.style.left = nextX + 'px';
            fabContainer.style.top = nextY + 'px';
          }
        };

        const stopDragging = () => {
          if (!isDragging) return;
          fabContainer.style.cursor = 'grab';

          const rect = fabContainer.getBoundingClientRect();
          if (window.innerWidth > 768) {
            widget.style.bottom = 'auto';
            widget.style.right = 'auto';
            widget.style.left = Math.min(window.innerWidth - 400, Math.max(20, rect.left - 320)) + 'px';
            widget.style.top = Math.min(window.innerHeight - 620, Math.max(20, rect.top - 620)) + 'px';
          }
        };

        // Mouse Events
        fabContainer.onmousedown = (e) => {
          startDragging(e.clientX, e.clientY);
          const onMouseMove = (moveE) => doDragging(moveE.clientX, moveE.clientY);
          const onMouseUp = () => {
            stopDragging();
            document.removeEventListener('mousemove', onMouseMove);
            document.removeEventListener('mouseup', onMouseUp);
          };
          document.addEventListener('mousemove', onMouseMove);
          document.addEventListener('mouseup', onMouseUp);
        };

        // Touch Events
        fabContainer.ontouchstart = (e) => {
          const touch = e.touches[0];
          startDragging(touch.clientX, touch.clientY);
        };
        fabContainer.ontouchmove = (e) => {
          const touch = e.touches[0];
          doDragging(touch.clientX, touch.clientY);
        };
        fabContainer.ontouchend = () => stopDragging();

        fabContainer.onclick = (e) => {
          if (isDragging) {
            e.preventDefault();
            return;
          }
          const isOpen = widget.classList.toggle('open');
          fab.classList.toggle('active');

          if (window.innerWidth <= 768) {
            document.body.style.overflow = isOpen ? 'hidden' : '';
          }

          if (isOpen) {
            fab.innerHTML = `<i class="fas fa-times" style="font-size: 1.5rem;"></i>`;
            if (!this.inited) {
              this.inited = true;
              this.showTyping(true);
              setTimeout(() => {
                this.showTyping(false);
                const firstMsg = "👋 **Hi there!** I'm **Aura**, your friendly AI guide for **The Ascent Circle**!<br><br>I'm so excited to help you explore our community. What can I show you first? 😊";
                const initialChips = ["What is Ascent Circle?", "How do I sign up?", "Show all features"];
                this.addBotMessage(firstMsg, initialChips);
              }, 600);
            }
          } else {
            fab.innerHTML = `<img src="assets/images/aura-logo.svg" alt="Aura" style="width:100%;height:100%;border-radius:50%;object-fit:cover;">`;
          }
        };
      }
    }

    // Help Button logic for Full Mode
    if (this.config.mode === 'full') {
      const helpBtn = document.getElementById('fullHelpBtn');
      if (helpBtn) {
        helpBtn.onclick = () => {
          this.addBotMessage("💡 **Quick Tip:** You can ask me things like 'Where are the notes?' or 'How do I earn points?'. I'm here to make your journey smoother! Just type away! 😊");
        };
      }
    }
  },

  initFullMode() {
    if (!this.inited) {
      this.inited = true;
      this.showTyping(true);
      setTimeout(() => {
        this.showTyping(false);
        this.addBotMessage("👋 **Hello!** I'm your digital guide, Aura. I'm here to help you get the most out of **The Ascent Circle**! Ask me anything! 😊✨");
      }, 800);
    }
  },

  async handleUserAction(text) {
    const isWidget = this.config.mode === 'widget';
    const input = document.getElementById(isWidget ? 'widgetInput' : 'fullChatInput');
    const msg = text || (input ? input.value : '');

    if (!msg.trim()) return;
    if (this.isTyping) {
      console.log('[Aura] Blocked: AI is currently typing...');
      return;
    }

    if (!text && input) input.value = '';
    this.addUserMessage(msg);
    this.showTyping(true);

    if (!this.history) this.history = [];
    const historyPayload = this.history.slice(0, -1).map(h => ({ sender: h.sender, text: h.text }));

    try {
      const idemKey = (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function')
        ? crypto.randomUUID()
        : `aura-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;
      const response = await fetch('/api/aura', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Idempotency-Key': idemKey
        },
        body: JSON.stringify({ message: msg, history: historyPayload })
      });

      this.showTyping(false);

      if (response.ok) {
        const data = await response.json();
        this.addBotMessage(data.response, data.suggestions);
      } else {
        throw new Error('API server returned error status ' + response.status);
      }
    } catch (err) {
      console.warn('[Aura AI] Fetch failed, falling back to local KB:', err);
      // Fallback to local KB
      const result = auraBrain(msg);
      this.showTyping(false);
      if (result) {
        this.addBotMessage(result.response, result.suggestions);
      } else {
        this.addBotMessage(FALLBACK_AURA, ['What is Ascent Circle?', 'Show all features']);
      }
    }
  },

  addUserMessage(text) { this.renderMessage('user', text); },
  addBotMessage(text, suggestions = []) { this.renderMessage('bot', text, suggestions); },

  getChipIcon(text) {
    const icons = {
      'start': 'fa-rocket',
      'features': 'fa-lightbulb',
      'notes': 'fa-book-reader',
      'sign up': 'fa-user-plus',
      'dashboard': 'fa-chart-pie',
      'project': 'fa-code-branch',
      'points': 'fa-coins',
      'team': 'fa-users',
      'whatsapp': 'fa-whatsapp',
      'bug': 'fa-bug',
      'gpa': 'fa-calculator',
      'event': 'fa-calendar-alt'
    };
    const t = text.toLowerCase();
    for (const [key, icon] of Object.entries(icons)) {
      if (t.includes(key)) return `<i class="fas ${icon}"></i> `;
    }
    return '';
  },

  renderMessage(sender, text, suggestions = []) {
    const isWidget = this.config.mode === 'widget';
    const container = document.getElementById(isWidget ? 'widgetMessages' : 'fullChatMessages');
    if (!container) return;

    if (!this.history) this.history = [];
    this.history.push({ sender, text });
    if (this.history.length > 10) this.history.shift();

    const formattedText = this.formatMarkdown(text);
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

    if (isWidget) {
      // Widget Style Rendering
      const msgRow = document.createElement('div');
      msgRow.className = `w-msg-row ${sender}`;
      msgRow.innerHTML = `
        <div class="w-msg-av ${sender}-av">
          <img src="assets/images/aura-logo.svg" alt="${sender}">
        </div>
        <div class="w-bubble">${formattedText}</div>
      `;
      container.appendChild(msgRow);

      if (suggestions.length > 0) {
        const sugCont = document.createElement('div');
        sugCont.className = 'suggestions-row';
        suggestions.forEach(s => {
          const chip = document.createElement('button');
          chip.className = 'suggestion-chip';
          chip.innerHTML = this.getChipIcon(s);
          chip.append(document.createTextNode(s));
          sugCont.appendChild(chip);
        });
        container.appendChild(sugCont);
      }
    } else {
      // Full Mode Rendering (Matches chatbot.css premium styles)
      const msgRow = document.createElement('div');
      msgRow.className = `msg-row ${sender}`;
      msgRow.innerHTML = `
        <div class="msg-avatar ${sender}-av">
          <img src="assets/images/aura-logo.svg" alt="${sender}">
        </div>
        <div class="msg-content">
          <div class="msg-bubble">${formattedText}</div>
          <div class="msg-time">${time}</div>
        </div>
      `;
      container.appendChild(msgRow);

      if (suggestions.length > 0) {
        const sugCont = document.createElement('div');
        sugCont.className = 'suggestions-row';
        suggestions.forEach(s => {
          const chip = document.createElement('button');
          chip.className = 'suggestion-chip';
          chip.innerHTML = this.getChipIcon(s);
          chip.append(document.createTextNode(s));
          sugCont.appendChild(chip);
        });
        container.appendChild(sugCont);
      }
    }

    // Ensure scroll to bottom with micro-delay for rendering
    setTimeout(() => {
      const suggestionsRow = container.querySelector('.suggestions-row:last-child');
      if (suggestionsRow) {
        suggestionsRow.scrollIntoView({ behavior: 'smooth', block: 'end' });
      } else {
        container.scrollTop = container.scrollHeight;
      }
    }, 150);
  },

  showTyping(show) {
    this.isTyping = show;
    const isWidget = this.config.mode === 'widget';
    const container = document.getElementById(isWidget ? 'widgetMessages' : 'fullChatMessages');
    if (!container) return;

    const existing = container.querySelector(isWidget ? '.w-typing' : '.typing-indicator');
    if (show && !existing) {
      const indicator = document.createElement('div');
      if (isWidget) {
        indicator.className = 'w-typing';
        indicator.innerHTML = `<span class="w-typing-dot"></span><span class="w-typing-dot"></span><span class="w-typing-dot"></span>`;
      } else {
        indicator.className = 'typing-indicator';
        indicator.innerHTML = `<span class="typing-dot"></span><span class="typing-dot"></span><span class="typing-dot"></span>`;
      }
      container.appendChild(indicator);
      setTimeout(() => {
        container.scrollTop = container.scrollHeight;
      }, 50);
    } else if (!show && existing) { existing.remove(); }
  },

  toggleLocalTheme(btn, isInitial = false) {
    const isWidget = this.config.mode === 'widget';
    // For widget, use #aura-widget. For full mode, use .full-page-chatbot or similar
    const container = isWidget
      ? document.getElementById('aura-widget')
      : document.querySelector('.full-page-chatbot');

    if (!container) return;

    const isLight = container.classList.toggle('light-theme');
    if (this.config.mode === 'full') {
      document.body.classList.toggle('light-theme', isLight);
    }
    const icon = btn.querySelector('i');

    if (isLight) {
      if (icon) icon.className = 'fas fa-sun';
      if (!isInitial) localStorage.setItem('aura-theme', 'light');
    } else {
      if (icon) icon.className = 'fas fa-moon';
      if (!isInitial) localStorage.setItem('aura-theme', 'dark');
    }
  },

  formatMarkdown(text) {
    if (!text) return '';
    return acEscape(text)
      .replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
      .replace(/\*(.*?)\*/g, '<em>$1</em>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, (_, label, href) => {
        const url = acWebUrl(href.replace(/&amp;/g, '&'), true);
        return url ? '<a href="' + acEscape(url) + '" target="_blank" rel="noopener noreferrer">' + label + '</a>' : label;
      })
      .replace(/\n/g, '<br>');
  }
};
