// ===================================================================
// The EduBridge - Firebase Configuration & Helpers (firebase.js)
// Version: 5.1 (Definitive, Secure, and Production-Ready)
// ===================================================================

// --- 1. FIREBASE INITIALIZATION ---
// CRITICAL: Replace these placeholder values with your project's actual Firebase configuration keys.
// You can find these in your Firebase project settings.
const firebaseConfig = {
  apiKey: "AIzaSyAJFXRelDMx_iI5TU7Ik054qfcJC5mLPk4",
  authDomain: "ascentcircle.firebaseapp.com",
  projectId: "ascentcircle",
  storageBucket: "ascentcircle.appspot.com",
  messagingSenderId: "245447766367",
  appId: "1:245447766367:web:230ff25e32df85e35006ea",
  measurementId: "G-7PP9BYWZT3"
};

// Initialize Firebase App
firebase.initializeApp(firebaseConfig);

// Get references to Firebase services for use across the application
const auth = firebase.auth();
const db = firebase.firestore();
const storage = firebase.storage();

console.log("Firebase services initialized successfully.");

// --- 2. AUTHENTICATION HELPER FUNCTIONS ---

/**
 * Creates a new user in Firebase Auth and saves their details to Firestore.
 * @param {string} name The user's full name.
 * @param {string} email The user's email address.
 * @param {string} phone The user's phone number.
 * @param {string} year The user's academic year.
 * @param {string} password The user's chosen password.
 * @returns {Promise<firebase.auth.UserCredential>}
 */
async function signUpUser(name, email, phone, year, password) {
    const userCredential = await auth.createUserWithEmailAndPassword(email, password);
    const user = userCredential.user;
    await user.updateProfile({ displayName: name });
    await db.collection('userstore').doc(user.uid).set({
        name, email, phone, year,
        role: 'user', points: 0,
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
    return userCredential;
}

/**
 * Logs a user in with their email and password.
 * @param {string} email The user's email.
 * @param {string} password The user's password.
 * @returns {Promise<firebase.auth.UserCredential>}
 */
async function loginUser(email, password) {
    return auth.signInWithEmailAndPassword(email, password);
}

/**
 * Logs the current user out and redirects to the homepage.
 */
function logoutUser() {
    auth.signOut().then(() => {
        console.log("User logged out successfully.");
        window.location.href = 'index.html'; // Redirect to homepage for a clean exit
    }).catch(error => {
        console.error("Logout Error:", error);
    });
}

// --- 3. FIRESTORE DATABASE HELPER FUNCTIONS ---

/**
 * Fetches a user's data document from Firestore.
 * @param {string} uid The user's unique ID.
 * @returns {Promise<object|null>} The user's data object, or null if not found.
 */
async function getUserData(uid) {
    if (!uid) return null;
    try {
        const userDoc = await db.collection('userstore').doc(uid).get();
        return userDoc.exists ? { id: userDoc.id, ...userDoc.data() } : null;
    } catch (error) {
        console.error("Error fetching user data:", error);
        return null;
    }
}

/**
 * Updates a user's profile information (e.g., email, phone).
 * @param {string} uid The UID of the user to update.
 * @param {object} data An object containing the fields to update.
 * @returns {Promise<void>}
 */
async function updateUserProfile(uid, data) {
    return db.collection('userstore').doc(uid).update(data);
}

/**
 * Adds points to a user's score for community contributions.
 * @param {string} uid The UID of the user to reward.
 * @param {number} pointsToAdd The number of points to add.
 * @returns {Promise<void>}
 */
async function addUserPoints(uid, pointsToAdd) {
    const userRef = db.collection('userstore').doc(uid);
    return userRef.update({
        points: firebase.firestore.FieldValue.increment(pointsToAdd)
    });
}

/**
 * Listens for changes to the top contributors for the leaderboard.
 * @param {function} callback A function to call with the leaderboard data.
 * @returns {function} The unsubscribe function for the listener.
 */
function listenForLeaderboard(callback) {
    return db.collection('userstore').orderBy('points', 'desc').limit(5).onSnapshot(snapshot => {
        const leaderboard = snapshot.docs.map(doc => doc.data());
        callback(leaderboard);
    }, error => {
        console.error("Leaderboard listener error:", error);
    });
}

// --- 4. FIREBASE STORAGE HELPER FUNCTIONS ---

/**
 * Uploads a study material file and creates a pending record in Firestore.
 * This version now correctly includes the description field from the dashboard form.
 * @param {File} file The file to upload.
 * @param {string} title The title of the material.
 * @param {string} description The description of the material.
 * @param {string} uploaderUid The UID of the user uploading the material.
 * @param {string} uploaderName The name of the user uploading the material.
 * @returns {Promise<void>}
 */
async function uploadStudyMaterial(file, title, description, uploaderUid, uploaderName) {
    const filePath = `studyMaterials/${uploaderUid}/${Date.now()}-${file.name}`;
    const storageRef = storage.ref(filePath);
    
    await storageRef.put(file);
    const downloadURL = await storageRef.getDownloadURL();
    
    await db.collection('studyMaterials').add({
        title, description, downloadURL, filePath,
        uploaderUid, uploaderName,
        status: 'pending', // Always pending for admin review
        createdAt: firebase.firestore.FieldValue.serverTimestamp()
    });
}
