/**
 * Auth Guard - The Ascent Circle
 * Centralized authentication and profile completion enforcement.
 * AUTOMATED FLOW: Verification -> Profile -> Access
 */

(function() {
    const publicPages = ['login.html', 'signup.html', 'faq.html', 'contact.html', 'index.html', 'verify-email.html'];
    const currentPage = window.location.pathname.split('/').pop() || 'index.html';
    const isProtectedPage = !publicPages.includes(currentPage);

    // Immediately inject blocker for protected pages to prevent flash of content
    if (isProtectedPage) {
        const style = document.createElement('style');
        style.id = 'auth-guard-loading-blocker';
        style.innerHTML = `
            #page-loader:not(.auth-checked) {
                opacity: 1 !important;
                visibility: visible !important;
                display: flex !important;
            }
            body:not(.auth-checked-body) {
                overflow: hidden !important;
            }
        `;
        document.head.appendChild(style);
    }

    function removeBlocker() {
        const loader = document.getElementById('page-loader');
        if (loader) {
            loader.classList.add('auth-checked');
        }
        document.body.classList.add('auth-checked-body');
        const style = document.getElementById('auth-guard-loading-blocker');
        if (style) {
            style.remove();
        }
    }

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
            const compatPublicPages = ['login.html', 'signup.html', 'faq.html', 'contact.html'];
            const compatCurrentPage = window.location.pathname.split('/').pop() || 'index.html';

            // Check if user is currently resetting password via recovery link
            const isRecoveryFlow = window.location.hash.includes('type=recovery') || 
                                   window.location.search.includes('type=recovery') || 
                                   window.location.search.includes('mode=resetPassword') ||
                                   window.isPasswordResetFlow;
            if (isRecoveryFlow && compatCurrentPage === 'login.html') {
                removeBlocker();
                return;
            }

            // 1. Guest Handling
            if (!user) {
                if (!compatPublicPages.includes(compatCurrentPage) && compatCurrentPage !== 'index.html' && compatCurrentPage !== 'verify-email.html') {
                    window.location.href = 'login.html';
                } else {
                    removeBlocker();
                }
                return;
            }

            const currentUser = user;
            if (!currentUser.emailVerified) {
                if (!compatPublicPages.includes(compatCurrentPage) && compatCurrentPage !== 'complete-profile.html' && compatCurrentPage !== 'verify-email.html') {
                    window.location.replace('verify-email.html');
                    return;
                }
                removeBlocker();
                return;
            }
            if (compatCurrentPage === 'verify-email.html') {
                window.location.replace('index.html');
                return;
            }
            await syncPendingProfile(currentUser);
            if (auth.currentUser?.uid !== currentUser.uid) return;

            // 3. Profile Completion Gate
            if (compatCurrentPage !== 'complete-profile.html' && !compatPublicPages.includes(compatCurrentPage)) {
                try {
                    const uDoc = await db.collection('users').doc(currentUser.uid).get();
                    
                    if (!uDoc.exists) {
                        window.location.href = 'complete-profile.html';
                        return;
                    }

                    const d = uDoc.data();
                    window.currentUserProfile = d;
                    if (d.emailVerified !== true || d.email !== currentUser.email) {
                        db.collection('users').doc(currentUser.uid).update({
                            email: currentUser.email, emailVerified: true, updatedAt: firebase.firestore.FieldValue.serverTimestamp()
                        }).catch(() => console.warn('Profile verification status could not be synced.'));
                    }
                    const mandatoryFields = ['name', 'phone', 'year', 'course', 'college'];
                    const isIncomplete = mandatoryFields.some(f => !d[f] || d[f] === 'Not Specified' || d[f] === '—');

                    if (isIncomplete) {
                        window.location.href = 'complete-profile.html';
                        return;
                    }
                } catch (e) {
                    if (isProtectedPage) {
                        const message = document.createElement('p');
                        message.textContent = 'We could not load your profile. Check your connection and try again.';
                        const retry = document.createElement('button');
                        retry.textContent = 'Try again';
                        retry.onclick = () => window.location.reload();
                        document.body.replaceChildren(message, retry);
                    }
                }
            } else if (compatCurrentPage === 'complete-profile.html') {
                const uDoc = await db.collection('users').doc(currentUser.uid).get();
                if (uDoc.exists) {
                    const d = uDoc.data();
                    window.currentUserProfile = d;
                    const mandatoryFields = ['name', 'phone', 'year', 'course', 'college'];
                    const isComplete = mandatoryFields.every(f => d[f] && d[f] !== 'Not Specified' && d[f] !== '—');
                    if (isComplete) {
                        window.location.href = 'index.html';
                        return;
                    }
                }
            }

            // All checks passed! Remove the loading blocker.
            removeBlocker();
        });
    }
})();
