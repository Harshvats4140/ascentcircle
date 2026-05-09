const { onDocumentCreated } = require("firebase-functions/v2/firestore");
const { onCall, HttpsError } = require("firebase-functions/v2/https");
const admin = require("firebase-admin");
const { OpenAI } = require("openai");

admin.initializeApp();

// Owners List (UIDs)
const OWNERS = ['3p3i6Y9XQJUnr9Yv7Kj3O16TqL62', 'qN7vY9yZ6Yf7T4r5t8y1U2i3O4p5', 'V0G1i2t3A4r5S6h7V8a9t1s0C1i2'];

/**
 * Moderate Forum Posts
 */
exports.moderateForumPost = onDocumentCreated("posts/{postId}", async (event) => {
    const snap = event.data;
    if (!snap) return null;
    const post = snap.data();
    if (!post || !post.content) return null;

    // Basic blocklist check (Simplified for now)
    const blocklist = ["fuck", "bitch", "chutiya", "bc", "mc", "bsdk"];
    const text = post.content.toLowerCase();
    
    if (blocklist.some(word => text.includes(word))) {
        return snap.ref.update({
            flagged: true,
            moderationStatus: 'flagged_by_blocklist'
        });
    }
    return null;
});

/**
 * Admin: Manage Authentication Users
 * Operation types: 'list', 'delete', 'disable', 'enable', 'resetPassword'
 */
exports.adminManageUser = onCall(async (request) => {
    // 1. Auth check
    if (!request.auth) {
        throw new HttpsError('unauthenticated', 'The function must be called while authenticated.');
    }

    const uid = request.auth.uid;
    
    // 2. Role check (Check if UID is in OWNERS or has admin role in Firestore)
    const userDoc = await admin.firestore().collection('users').doc(uid).get();
    const userData = userDoc.data();
    const isOwner = OWNERS.includes(uid);
    const isAdmin = userData && (userData.role === 'admin' || userData.role === 'team');

    if (!isOwner && !isAdmin) {
        throw new HttpsError('permission-denied', 'Only administrators can perform this action.');
    }

    const { action, targetUid, targetEmail, disabled } = request.data;

    try {
        switch (action) {
            case 'list':
                const listUsersResult = await admin.auth().listUsers(1000);
                return { users: listUsersResult.users };

            case 'delete':
                if (!isOwner) throw new HttpsError('permission-denied', 'Only Owners can delete users from Auth.');
                await admin.auth().deleteUser(targetUid);
                return { success: true, message: 'User deleted from Auth.' };

            case 'toggleStatus':
                await admin.auth().updateUser(targetUid, { disabled: disabled });
                return { success: true, message: `User ${disabled ? 'disabled' : 'enabled'}.` };

            case 'resetPassword':
                const link = await admin.auth().generatePasswordResetLink(targetEmail);
                return { success: true, link: link };

            default:
                throw new HttpsError('invalid-argument', 'Invalid action type.');
        }
    } catch (error) {
        console.error('Admin Manage User Error:', error);
        throw new HttpsError('internal', error.message);
    }
});