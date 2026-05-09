/**
 * Auth Guard - The Ascent Circle
 * Centralized authentication and profile completion enforcement.
 * AUTOMATED FLOW: Verification -> Profile -> Access
 */

(function() {
    // Wait for Firebase to be available
    const checkFirebase = setInterval(() => {
        if (typeof firebase !== 'undefined' && firebase.auth) {
            clearInterval(checkFirebase);
            initGuard();
        }
    }, 100);

    function initGuard() {
        const auth = firebase.auth();
        const db = firebase.firestore();

        auth.onAuthStateChanged(async (user) => {
            const publicPages = ['login.html', 'signup.html', 'faq.html', 'contact.html'];
            const currentPage = window.location.pathname.split('/').pop() || 'index.html';

            // 1. Guest Handling
            if (!user) {
                if (!publicPages.includes(currentPage) && currentPage !== 'index.html' && currentPage !== 'verify-email.html') {
                    window.location.href = 'login.html';
                }
                return;
            }

            // 2. Verification Gate & Fresh State Check
            let currentUser = auth.currentUser;
            const isGoogleUser = currentUser.providerData.some(p => p.providerId === 'google.com');
            const isPhoneAccount = currentUser.email && currentUser.email.endsWith('@phoneuser.ascentcircle');
            
            // For Google users, always reload once to ensure we have the latest verified status
            if (isGoogleUser && !currentUser.emailVerified) {
                await currentUser.reload();
                currentUser = auth.currentUser; // Get fresh instance after reload
            }

            // Sync verification status to Firestore immediately if verified in Auth but not in DB
            if (currentUser.emailVerified || isPhoneAccount || isGoogleUser) {
                // We treat Google users as verified for UX if Firebase is being slow
                const verifiedStatus = (currentUser.emailVerified || isPhoneAccount || isGoogleUser);
                
                db.collection('users').doc(currentUser.uid).get().then(doc => {
                    if (doc.exists && doc.data().emailVerified !== true && verifiedStatus) {
                        db.collection('users').doc(currentUser.uid).update({ 
                            emailVerified: true,
                            updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                        }).catch(e => console.error("Sync Error:", e));
                    }
                });

                // If they are on the verify page, move them forward
                if (currentPage === 'verify-email.html') {
                    window.location.href = 'index.html';
                    return;
                }
            } else {
                // Truly unverified and not a Google/Phone user
                if (currentPage !== 'verify-email.html' && !publicPages.includes(currentPage)) {
                    window.location.href = 'verify-email.html';
                    return;
                }
            }

            // 3. Profile Completion Gate
            if (currentPage !== 'complete-profile.html' && !publicPages.includes(currentPage)) {
                try {
                    const uDoc = await db.collection('users').doc(currentUser.uid).get();
                    
                    if (!uDoc.exists) {
                        window.location.href = 'complete-profile.html';
                        return;
                    }

                    const d = uDoc.data();
                    const mandatoryFields = ['name', 'phone', 'year', 'course', 'college', 'gender'];
                    const isIncomplete = mandatoryFields.some(f => !d[f] || d[f] === 'Not Specified' || d[f] === '—');

                    if (isIncomplete) {
                        window.location.href = 'complete-profile.html';
                        return;
                    }
                } catch (e) {
                    console.error('Auth Guard Error:', e);
                }
            } else if (currentPage === 'complete-profile.html') {
                const uDoc = await db.collection('users').doc(currentUser.uid).get();
                if (uDoc.exists) {
                    const d = uDoc.data();
                    const mandatoryFields = ['name', 'phone', 'year', 'course', 'college', 'gender'];
                    const isComplete = mandatoryFields.every(f => d[f] && d[f] !== 'Not Specified' && d[f] !== '—');
                    if (isComplete) {
                        window.location.href = 'index.html';
                    }
                }
            }
        });
    }
})();
