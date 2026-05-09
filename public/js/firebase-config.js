// Centralized Firebase Configuration
// NOTE: Firebase API keys for web apps are public by design.
// Security is enforced via Firebase Security Rules and App Check.
// Consolidating here for better project management and reducing exposure footprint.

const firebaseConfig = {
  apiKey: "AIzaSyAiPw7r_CrNXMUq61FA6paSYhD8pnZCQpQ",
  authDomain: "ascentcircle.firebaseapp.com",
  projectId: "ascentcircle",
  storageBucket: "ascentcircle.appspot.com",
  messagingSenderId: "245447766367",
  appId: "1:245447766367:web:230ff25e32df85e35006ea"
};

// Initialize Firebase
if (!firebase.apps.length) {
    firebase.initializeApp(firebaseConfig);
}

// App Check setup (reCAPTCHA v3)
// Site Key: 6LdmP9osAAAAAOYKXxzZIZwGUpds0ksUTkNZPXC3
const appCheck = firebase.appCheck();

// Check if running locally to use Debug Provider
const isLocal = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';

if (isLocal) {
    // For local development, use Debug Provider.
    // It will print a debug token in the console. 
    // Add that token to the Firebase Console -> App Check -> Apps -> Manage Debug Tokens.
    self.FIREBASE_APPCHECK_DEBUG_TOKEN = true;
    appCheck.activate(
        new firebase.appCheck.ReCaptchaV3Provider('6LdmP9osAAAAAOYKXxzZIZwGUpds0ksUTkNZPXC3'), 
        true
    );
} else {
    // Production: Standard ReCaptchaV3Provider
    appCheck.activate(
        new firebase.appCheck.ReCaptchaV3Provider('6LdmP9osAAAAAOYKXxzZIZwGUpds0ksUTkNZPXC3'),
        true
    );
}

// Global references
const db = firebase.firestore();
const auth = firebase.auth();

