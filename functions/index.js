// ===================================================================
// The Ascent Circle - Firebase Moderation Cloud Function (index.js)
// Version: 6.3 (Final Production-Ready Version)
// ===================================================================
const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { defineSecret } = require("firebase-functions/params");
const { onInit } = require("firebase-functions/v2");
const admin = require("firebase-admin");
const { OpenAI } = require("openai");

// Initialize services that do not require secrets at the global scope.
admin.initializeApp();

// Use defineSecret for sensitive values like API keys. This is the
// recommended, secure method for 2nd Gen functions.
const openAiApiKey = defineSecret("OPENAI_API_KEY");

// Declare the client variable globally. It will be initialized at runtime.
let openai;

// Use the onInit hook to safely initialize clients that need secrets.
// This runs only once when a new server instance starts up, preventing crashes.
onInit(() => {
  try {
    openai = new OpenAI({
      apiKey: openAiApiKey.value(),
    });
    console.log("OpenAI client initialized successfully.");
  } catch (error) {
    console.error("CRITICAL: Failed to initialize OpenAI client in onInit.", error);
  }
});

// ===================================================================
// === COMPREHENSIVE BLOCKLIST ===
// Your guaranteed first line of defense. Add severe, unambiguous slurs
// in lowercase. This list will instantly catch words the AI might miss.
// ===================================================================
const blocklist = [
  // --- Severe Hindi/Urdu/Punjabi Slurs (and common transliterations) ---
  "bhnchod", "behenchod", "bhenchod",
  "bsdk", "bhosdike",
  "gndwe", "gandu",
  "madarchod", "mc", "maderchod",
  "chutiya", "choot",
  "randi", "raand",
  "lund", "lauda", "loda",
  "jhaat", "bc",
  "harami", "haramkhor",
  "kutta", "kutte", "kutiya",

  // --- Common English Profanity ---
  "fuck", "fucker", "fucking",
  "shit", "shitty",
  "bitch",
  "asshole",
  "cunt",
  "dick", "dickhead",
  "pussy",
  "bastard",
  "wanker",
  "slut",

  // --- Derogatory / Hate Speech Terms ---
  "nigger", "nigga",
  "faggot",
  "tranny",
  "retard",
  
  // --- Insults & Harassment ---
  "idiot",
  "stupid",
  "moron",
  "kill yourself", "kys", // Self-harm encouragement
];

// --- PRODUCTION-READY FUNCTION DEFINITION ---
// This includes the { secrets: [openAiApiKey] } object to grant the
// function permission to access the secret, resolving discovery timeouts.
exports.moderateForumPost = onDocumentCreated(
  { secrets: [openAiApiKey] },
  async (event) => {
    console.log("Running Hybrid Moderation (AI + Blocklist) - v6.3");

    const snap = event.data;
    if (!snap) return null;

    const post = snap.data();
    const text = post.content;
    if (!text) return null;

    const lowerCaseText = text.toLowerCase();

    // 1. BLOCKLIST CHECK (First line of defense)
    if (blocklist.some(word => lowerCaseText.includes(word))) {
      console.log(`Post ${snap.id} flagged instantly by a blocklist match.`);
      return snap.ref.update({
        flagged: true,
        moderationScore: 1.0,
        moderationStatus: 'flagged_by_blocklist',
      });
    }

    // 2. AI MODERATION (Second line of defense)
    try {
      if (!openai) {
        console.error("OpenAI client is not available. Initialization may have failed.");
        throw new Error("OpenAI client not initialized.");
      }

      const moderation = await openai.moderations.create({
        input: text,
        model: "omni-moderation-latest",
      });

      const result = moderation.results[0];
      const scores = result.category_scores;
      const moderationScore = Math.max(...Object.values(scores));

      // CUSTOM THRESHOLD LOGIC
      if (moderationScore > 0.6) {
        console.log(`Post ${snap.id} flagged by AI with score ${moderationScore} (Threshold: 0.6).`);
        return snap.ref.update({
          flagged: true,
          moderationScore: moderationScore,
          moderationStatus: 'flagged_by_ai_threshold',
          moderationDetails: scores,
        });
      } else {
        return snap.ref.update({
          flagged: false,
          moderationScore: moderationScore,
          moderationStatus: 'approved_by_ai',
        });
      }
    } catch (error) {
      console.error(`Moderation error for post ${snap.id}:`, error.message || error);
      return snap.ref.update({
        moderationError: true,
        moderationStatus: 'moderation_failed_openai',
      });
    }
  }
);