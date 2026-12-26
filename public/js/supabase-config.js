// ========================================================
// The Ascent Circle - Supabase Client Configuration
// ========================================================
// This is a pure Supabase setup with a compatibility layer for legacy code.
// All data operations go directly to Supabase PostgreSQL backend.
// NO Firebase dependencies - fully Supabase-powered.

// ── 1. CONFIGURATION ──
const SUPABASE_URL = "https://lhjmawpuoytnuksvqsak.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_Bxw4KmMiEBK3DN9Re8cqFg_IdrC8Tae";

// Only development hosts accept a local test backend.
const localDevelopment = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const supabaseUrl = (localDevelopment && localStorage.getItem('AC_SUPABASE_URL')) || SUPABASE_URL;
const supabaseAnonKey = (localDevelopment && localStorage.getItem('AC_SUPABASE_ANON_KEY')) || SUPABASE_ANON_KEY;

// Warn user if credentials are not configured
if (supabaseUrl === "YOUR_SUPABASE_PROJECT_URL" || supabaseAnonKey === "YOUR_SUPABASE_ANON_KEY") {
    console.warn("⚠️ Supabase credentials not configured in public/js/supabase-config.js! " +
                 "Please set your SUPABASE_URL and SUPABASE_ANON_KEY to fully enable the database.");
}

// ── 2. INITIALIZE SUPABASE CLIENT ──
let supabaseClient = null;
if (typeof supabase !== 'undefined') {
    const storage = {
        getItem(key) { return sessionStorage.getItem(key) ?? localStorage.getItem(key); },
        setItem(key, value) {
            const temporary = sessionStorage.getItem('ac_session_only') === 'true';
            (temporary ? sessionStorage : localStorage).setItem(key, value);
            (temporary ? localStorage : sessionStorage).removeItem(key);
        },
        removeItem(key) {
            sessionStorage.removeItem(key);
            localStorage.removeItem(key);
        }
    };
    supabaseClient = supabase.createClient(supabaseUrl, supabaseAnonKey, { auth: { storage } });
} else {
    console.error("❌ Supabase SDK CDN not loaded! Make sure @supabase/supabase-js is imported in the HTML.");
}

// Plain text and web links inserted by page templates.
function acEscape(value) {
    return String(value ?? '').replace(/[&<>"']/g, ch => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
}

function acWebUrl(value, allowRelative = false) {
    if (typeof value !== 'string' || !value.trim()) return '';
    try {
        const url = new URL(value, allowRelative ? location.href : undefined);
        return ['https:', 'http:'].includes(url.protocol) ? url.href : '';
    } catch { return ''; }
}

// ── 3. DATE/TIMESTAMP HELPER ──
// Converts database ISO timestamps into objects mocking Firestore's Timestamp
function convertTimestamps(obj) {
    if (!obj || typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) {
        return obj.map(convertTimestamps);
    }
    const result = {};
    for (const key in obj) {
        const val = obj[key];
        // Check if value is a timestamp string
        if (typeof val === 'string' && (key.endsWith('At') || key.endsWith('Date') || key === 'timestamp' || /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(val))) {
            const date = new Date(val);
            if (!isNaN(date.getTime())) {
                result[key] = {
                    toDate: () => date,
                    toMillis: () => date.getTime(),
                    seconds: Math.floor(date.getTime() / 1000),
                    nanoseconds: (date.getTime() % 1000) * 1e6
                };
                continue;
            }
        }
        if (val && typeof val === 'object') {
            result[key] = convertTimestamps(val);
        } else {
            result[key] = val;
        }
    }
    return result;
}

// ── 3.5. GLOBAL FRIENDLY ERROR SANITIZER ──
function getFriendlyErrorMessage(err) {
    if (!err) return 'An unexpected error occurred. Please try again.';
    
    // Extract message string
    const raw = typeof err === 'string' 
        ? err 
        : (err.message || err.error_description || err.details || err.toString() || '');
    
    const msg = raw.toLowerCase();
    const code = (err.code || err.status || '').toString().toLowerCase();

    if (msg.includes('teamgallery') || msg.includes('team gallery')) {
        if (msg.includes('schema cache') || msg.includes('relation') || msg.includes('does not exist')) {
            return 'Team gallery is not set up in Supabase yet. Run schema.sql in Supabase SQL Editor, then refresh.';
        }
        if (msg.includes('array') || msg.includes('validation') || msg.includes('constraint')) {
            return 'Team gallery data does not match the Supabase schema. Ensure teamGallery.photos is TEXT[] by running schema.sql.';
        }
    }

    // 1. Row Level Security (RLS) & Authorization errors
    if (
        msg.includes('row-level security') ||
        msg.includes('row level policy') ||
        msg.includes('violates row-level security policy') ||
        msg.includes('rls') ||
        code === '42501' ||
        code === 'pgrst301' ||
        msg.includes('permission denied')
    ) {
        return 'Access denied: You do not have authorization to perform this operation, or your session has expired.';
    }

    // 2. Email Rate Limiting & Quotas & SMTP Timeouts
    if (
        msg.includes('rate limit') ||
        msg.includes('over_email_send_rate_limit') ||
        msg.includes('too many requests') ||
        msg.includes('error sending confirmation email') ||
        msg.includes('confirmation email') ||
        msg.includes('error sending email') ||
        msg.includes('504') ||
        msg.includes('500') ||
        msg.includes('gateway timeout') ||
        msg.includes('internal server error') ||
        code === '429' ||
        code === '504' ||
        code === '500' ||
        code === 'auth/too-many-requests' ||
        (err && typeof err === 'object' && (err.status === 504 || err.status === 500 || err.status === 429))
    ) {
        return 'Email service timeout: Unable to send confirmation email via SMTP right now. Please sign up using Continue with Google above, or try again in a few minutes.';
    }

    // 3. Duplicate Records / Unique Violations
    if (
        msg.includes('user_already_exists') ||
        msg.includes('user already registered') ||
        msg.includes('email already in use') ||
        msg.includes('duplicate key') ||
        code === '23505'
    ) {
        return 'An account or record with this information already exists.';
    }

    // 4. Invalid Credentials
    if (
        msg.includes('invalid login credentials') ||
        msg.includes('invalid_credentials') ||
        code === 'auth/invalid-credential' ||
        code === 'auth/wrong-password' ||
        code === 'auth/user-not-found'
    ) {
        return 'Invalid email or password. Please check your credentials and try again.';
    }

    // 5. Session / Token Expiry
    if (
        msg.includes('jwt expired') ||
        msg.includes('invalid claim') ||
        msg.includes('token expired') ||
        msg.includes('auth/session-expired')
    ) {
        return 'Your session has expired. Please sign in again to continue.';
    }

    // 6. Network & Connection issues
    if (
        msg.includes('failed to fetch') ||
        msg.includes('networkerror') ||
        msg.includes('connection refused') ||
        code === 'pgrst000'
    ) {
        return 'Network error: Unable to connect to the server. Please check your internet connection.';
    }

    // 7. General SQL / Database / PostgREST internal details filter
    if (
        msg.includes('violates') ||
        msg.includes('postgres') ||
        msg.includes('postgrest') ||
        msg.includes('foreign key') ||
        msg.includes('null value in column') ||
        msg.includes('syntax error') ||
        msg.includes('table') ||
        msg.includes('column') ||
        msg.includes('pgrst')
    ) {
        return 'Operation could not be completed due to a validation constraint. Please verify your data and try again.';
    }

    // Fallback if message is too long or contains technical details
    if (raw.length > 200) {
        return 'An unexpected system error occurred. Please try refreshing the page or trying again.';
    }

    return raw || 'An unexpected error occurred. Please try again.';
}

function createFriendlyError(err) {
    if (!err) return new Error('An unexpected error occurred. Please try again.');
    const friendlyMessage = getFriendlyErrorMessage(err);
    const newErr = new Error(friendlyMessage);
    if (typeof err === 'object') {
        newErr.code = err.code || err.status || 'ERROR';
        newErr.originalError = err;
        newErr.details = err.details;
        newErr.hint = err.hint;
    }
    return newErr;
}

window.getFriendlyErrorMessage = getFriendlyErrorMessage;
window.createFriendlyError = createFriendlyError;

// ── 4. DATA SANITIZATION HELPER ──
const TABLE_COLUMNS = {
    'users': [
        'id', 'name', 'email', 'phone', 'gender', 'college', 'course', 'year', 'bio', 'interests', 
        'linkedin', 'github', 'instagram', 'portfolio', 'avatarUrl', 'avatarURL', 'photoURL', 
        'role', 'points', 'activityCount', 'emailVerified', 'providerId', 'profileComplete', 
        'questionsAsked', 'answersGiven', 'bookmarks', 'registeredEvents', 'proposedEvents', 
        'createdAt', 'updatedAt', 'lastLogin'
    ],
    'projects': ['id', 'title', 'description', 'status', 'requiredSkills', 'ownerId', 'ownerName', 'ownerEmail', 'createdAt', 'updatedAt'],
    'project_applications': [
        'id', 'projectId', 'applicantId', 'applicantName', 'applicantEmail', 'applicantPhone', 
        'role', 'year', 'course', 'college', 'message', 'linkedin', 'github', 'instagram', 
        'portfolio', 'status', 'appliedAt', 'reviewedAt', 'reviewedBy'
    ],
    'posts': ['id', 'title', 'content', 'tags', 'authorId', 'authorName', 'authorAvatar', 'likes', 'flagged', 'moderationScore', 'moderationStatus', 'createdAt', 'updatedAt'],
    'post_replies': ['id', 'postId', 'authorId', 'authorName', 'authorAvatar', 'content', 'text', 'createdAt'],
    'qna': ['id', 'question', 'user', 'userId', 'replyCount', 'likes', 'answer', 'createdAt', 'updatedAt'],
    'qna_replies': ['id', 'qnaId', 'authorId', 'authorName', 'user', 'userName', 'content', 'text', 'createdAt'],
    'resources': [
        'id', 'title', 'description', 'subject', 'type', 'year', 'link', 'downloadURL', 'filePath', 
        'uploaderUid', 'uploaderId', 'uploaderName', 'status', 'featured', 'approvedBy', 'approvedAt', 'likes', 'createdAt'
    ],
    'events': [
        'id', 'title', 'description', 'startDate', 'endDate', 'dateText', 'customDateText', 'dateMode', 
        'dateMonth', 'dateDay', 'dateYear', 'location', 'partner', 'registerLink', 'maxParticipants', 
        'tags', 'category', 'featured', 'imageUrl', 'imgPathRef', 'prize', 'status', 'statusOverride', 
        'approvedBy', 'approvedAt', 'createdAt', 'updatedAt'
    ],
    'event-proposals': [
        'id', 'title', 'description', 'desc', 'venue', 'location', 'partner', 'dateText', 'category',
        'image', 'imageUrl', 'proposedBy', 'proposedById', 'date', 'dateMode', 'evMonth', 'evYear',
        'customDt', 'regLink', 'registerLink', 'prize', 'maxPart', 'maxParticipants', 'tags',
        'featured', 'status', 'createdAt', 'updatedAt'
    ],
    'walloffame-proposals': [
        'id', 'name', 'title', 'category', 'cgpa', 'prize', 'awardName', 'team', 'points', 'course', 'organisation', 'year', 'photo', 'description', 'quote',
        'status', 'proposedBy', 'proposedById', 'photos', 'createdAt', 'updatedAt'
    ],
    'walloffame': ['id', 'name', 'title', 'email', 'phone', 'year', 'category', 'points', 'awardName', 'team', 'description', 'imageUrl', 'imgPathRef', 'photos', 'createdAt', 'cgpa', 'prize', 'course', 'organisation', 'quote', 'photo', 'approvedBy', 'approvedAt', 'updatedAt'],
    'teamGallery': ['id', 'photos', 'updatedAt'],
    'faqs': ['id', 'question', 'answer', 'category', 'askedBy', 'answeredBy', 'answeredAt', 'helpful', 'createdAt', 'updatedAt'],
    'announcements': ['id', 'title', 'message', 'content', 'type', 'audience', 'btnText', 'btnLink', 'active', 'pinned', 'readCount', 'priority', 'color', 'imageUrl', 'expiry', 'createdAt', 'updatedAt'],
    'scheduledPosts': ['id', 'title', 'message', 'content', 'type', 'audience', 'btnText', 'btnLink', 'scheduledFor', 'published', 'active', 'createdAt', 'updatedAt'],
    'notifications': ['id', 'to', 'message', 'title', 'type', 'read', 'userId', 'timestamp', 'createdAt'],
    'auditLogs': ['id', 'userId', 'userName', 'userRole', 'actionType', 'details', 'action', 'timestamp', 'createdAt'],
    'communityQueries': ['id', 'name', 'email', 'phone', 'course', 'query', 'question', 'answer', 'helpful', 'createdAt', 'updatedAt'],
    'inquiries': ['id', 'type', 'name', 'email', 'phone', 'message', 'details', 'organization', 'pocName', 'pocEmail', 'pocPhone', 'reply', 'createdAt', 'updatedAt', 'status'],
    'contributions': ['id', 'name', 'phone', 'title', 'details', 'fileURL', 'userId', 'status', 'createdAt', 'updatedAt'],
    'analytics': ['id', 'type', 'page', 'userId', 'platform', 'userAgent', 'metadata', 'createdAt', 'timestamp']
};

function cleanFirebaseData(data, tableName) {
    if (!data) return data;
    const cleaned = {};
    const allowedFields = tableName ? TABLE_COLUMNS[tableName] : null;

    for (const key in data) {
        if (data[key] === undefined) continue;
        if (allowedFields && !allowedFields.includes(key) && key !== 'id') {
            console.warn(`[cleanFirebaseData] Stripping unknown field '${key}' for table '${tableName}'`);
            continue;
        }
        let val = data[key];
        if (val && typeof val === 'object') {
            if (val._isServerTimestamp || (val._type === 'FieldValue' && val._op === 'serverTimestamp')) {
                cleaned[key] = new Date().toISOString();
            } else if (val._isIncrement) {
                cleaned[key] = val; // Evaluated during update/set operation
            } else if (typeof val.toDate === 'function') {
                cleaned[key] = val.toDate().toISOString();
            } else {
                cleaned[key] = val;
            }
        } else {
            cleaned[key] = val;
        }
    }
    return cleaned;
}

// Current tables use integer counts. Older rows may still contain a list of member IDs.
const likeCount = likes => Array.isArray(likes) ? likes.length : Number(likes) || 0;
function memberLiked(table, id, likes, uid) {
    if (!uid) return false;
    return Array.isArray(likes) ? likes.includes(uid) :
        likeCount(likes) > 0 && localStorage.getItem(['ac_like', table, id, uid].join(':')) === '1';
}

async function toggleMemberLike(table, id, uid) {
    const ref = db.collection(table).doc(id);
    const snap = await ref.get();
    if (!snap.exists || !uid) throw new Error('Please refresh and try again.');
    const previous = snap.data().likes ?? 0;
    const liked = !memberLiked(table, id, previous, uid);
    let likes;
    if (Array.isArray(previous)) {
        likes = liked ? [...previous, uid] : previous.filter(item => item !== uid);
        await ref.update({ likes });
    } else {
        const delta = liked ? 1 : -1;
        let rpcLikes = null;
        if (supabaseClient?.rpc) {
            const rpcRes = await supabaseClient.rpc('toggle_like', { p_table: table, p_id: id, p_delta: delta });
            if (!rpcRes.error && typeof rpcRes.data === 'number') {
                rpcLikes = rpcRes.data;
            }
        }
        if (rpcLikes !== null) {
            likes = rpcLikes;
        } else {
            likes = Math.max(0, likeCount(previous) + delta);
            const { data, error } = await supabaseClient.from(table).update({ likes })
                .eq('id', id).eq('likes', previous).select('id');
            if (error || !data?.length) throw new Error('Could not save your like. Refresh and try again.');
        }
        const key = ['ac_like', table, id, uid].join(':');
        if (liked) localStorage.setItem(key, '1');
        else localStorage.removeItem(key);
        notifyLocalChange(table);
    }
    return { liked, likes };
}

const localListeners = {};
function registerLocalListener(tableName, handler) {
    if (!localListeners[tableName]) {
        localListeners[tableName] = [];
    }
    localListeners[tableName].push(handler);
    return () => {
        localListeners[tableName] = localListeners[tableName].filter(h => h !== handler);
    };
}
function notifyLocalChange(tableName) {
    if (localListeners[tableName]) {
        localListeners[tableName].forEach(handler => {
            try { handler(); } catch (err) { console.error("Error in local listener:", err); }
        });
    }
}

const pendingProfileSyncs = new Map();
function syncPendingProfile(user) {
    if (!user?.uid || !user.emailVerified) return;
    if (pendingProfileSyncs.has(user.uid)) return pendingProfileSyncs.get(user.uid);
    const sync = (async () => {
        const key = 'ac_pending_profile_' + user.uid;
        const legacy = JSON.parse(localStorage.getItem('ac_pending_profile_latest') || 'null');
        const pending = JSON.parse(localStorage.getItem(key) || 'null') || (legacy?.uid === user.uid && legacy);
        if (!pending || pending.email !== user.email) return;
        const profile = { email: user.email, emailVerified: true };
        for (const field of ['name', 'phone', 'college', 'course', 'year', 'gender']) {
            if (typeof pending[field] === 'string') profile[field] = pending[field];
        }
        await db.collection('users').doc(user.uid).set(profile, { merge: true });
        localStorage.removeItem(key);
        if (legacy?.uid === user.uid) localStorage.removeItem('ac_pending_profile_latest');
    })().catch(() => console.warn('Pending profile could not be saved. Please retry after signing in.'))
        .finally(() => pendingProfileSyncs.delete(user.uid));
    pendingProfileSyncs.set(user.uid, sync);
    return sync;
}

class DocumentSnapshot {
    constructor(id, exists, data) {
        this.id = id;
        this.exists = exists;
        this._data = data;
    }
    data() {
        return this._data;
    }
}

class QueryDocumentSnapshot extends DocumentSnapshot {
    constructor(id, data) {
        super(id, true, data);
    }
}

class QuerySnapshot {
    constructor(docs) {
        this.docs = docs;
        this.size = docs.length;
        this.empty = docs.length === 0;
    }
    forEach(callback) {
        this.docs.forEach(callback);
    }
}

// Deduplicate concurrent identical read queries across components
const inflightReadQueries = new Map();
function runDedupedRead(key, fetcher) {
    if (inflightReadQueries.has(key)) {
        return inflightReadQueries.get(key);
    }
    const promise = Promise.resolve().then(fetcher).finally(() => {
        inflightReadQueries.delete(key);
    });
    inflightReadQueries.set(key, promise);
    return promise;
}

class CollectionReference {
    constructor(supabase, path, parentDocId = null, subCollectionName = null) {
        this.supabase = supabase;
        this.path = path;
        this.parentDocId = parentDocId;
        this.subCollectionName = subCollectionName;
        this.filters = [];
        this.orderBys = [];
        this.limitVal = null;
    }

    doc(id) {
        // Return a DocumentReference for this document
        return new DocumentReference(this.supabase, this.path, this.parentDocId ? this.parentDocId : id, this.parentDocId ? this.subCollectionName : null, this.parentDocId ? id : null);
    }

    where(field, op, val) {
        let f = field;
        if (this.path === 'users' && f === 'activeness') f = 'points';
        const newRef = new CollectionReference(this.supabase, this.path, this.parentDocId, this.subCollectionName);
        newRef.filters = [...this.filters, { field: f, op, val }];
        newRef.orderBys = [...this.orderBys];
        newRef.limitVal = this.limitVal;
        return newRef;
    }

    orderBy(field, direction = 'asc') {
        let f = field;
        if (this.path === 'users' && f === 'activeness') f = 'points';
        const newRef = new CollectionReference(this.supabase, this.path, this.parentDocId, this.subCollectionName);
        newRef.filters = [...this.filters];
        newRef.orderBys = [...this.orderBys, { field: f, direction }];
        newRef.limitVal = this.limitVal;
        return newRef;
    }

    limit(val) {
        const newRef = new CollectionReference(this.supabase, this.path, this.parentDocId, this.subCollectionName);
        newRef.filters = [...this.filters];
        newRef.orderBys = [...this.orderBys];
        newRef.limitVal = val;
        return newRef;
    }

    _getTableName() {
        if (this.subCollectionName) {
            if (this.path === 'projects' && this.subCollectionName === 'applications') return 'project_applications';
            if (this.path === 'posts' && this.subCollectionName === 'replies') return 'post_replies';
            if (this.path === 'qna' && this.subCollectionName === 'replies') return 'qna_replies';
            if (this.path === 'users' && this.subCollectionName === 'notifications') return 'notifications';
            return `${this.path}_${this.subCollectionName}`;
        }
        if (this.path === 'event-proposals') return 'event-proposals';
        return this.path;
    }

    _getForeignKeyField() {
        if (this.subCollectionName) {
            if (this.path === 'projects' && this.subCollectionName === 'applications') return 'projectId';
            if (this.path === 'posts' && this.subCollectionName === 'replies') return 'postId';
            if (this.path === 'qna' && this.subCollectionName === 'replies') return 'qnaId';
            if (this.path === 'users' && this.subCollectionName === 'notifications') return 'to';
        }
        return null;
    }

    _buildQuery() {
        const tableName = this._getTableName();
        let q = this.supabase.from(tableName).select('*');

        const fkField = this._getForeignKeyField();
        if (fkField) {
            q = q.eq(fkField, this.parentDocId);
        }

        // Apply filters
        for (const f of this.filters) {
            let { field, op, val } = f;
            
            // Automatically convert JS Date objects to ISO strings for PostgREST queries
            if (val instanceof Date) {
                val = val.toISOString();
            }
            
            const allowedFields = TABLE_COLUMNS[tableName];
            if (allowedFields && !allowedFields.includes(field)) {
                throw new Error('This filter is unavailable. Please refresh and try again.');
            }

            if (op === '==') q = q.eq(field, val);
            else if (op === '!=') q = q.neq(field, val);
            else if (op === '>') q = q.gt(field, val);
            else if (op === '>=') q = q.gte(field, val);
            else if (op === '<') q = q.lt(field, val);
            else if (op === '<=') q = q.lte(field, val);
            else if (op === 'array-contains') q = q.contains(field, [val]);
            else if (op === 'in') q = q.in(field, val);
        }

        // Apply ordering (validate against TABLE_COLUMNS allowlist to prevent column injection)
        const allowedOrderFields = TABLE_COLUMNS[tableName];
        for (const order of this.orderBys) {
            if (allowedOrderFields && !allowedOrderFields.includes(order.field)) {
                throw new Error('This sort order is unavailable. Please refresh and try again.');
            }
            q = q.order(order.field, { 
                ascending: order.direction === 'asc',
                nullsFirst: order.direction === 'asc'
            });
        }

        // Apply limit
        if (this.limitVal !== null) {
            q = q.limit(this.limitVal);
        }

        return q;
    }

    async get() {
        const dedupKey = `col:${this._getTableName()}:${this.parentDocId ?? ''}:${JSON.stringify(this.filters)}:${JSON.stringify(this.orderBys)}:${this.limitVal ?? ''}`;
        return runDedupedRead(dedupKey, async () => {
            const pageSize = 1000;
            let data = [];
            let offset = 0;

            while (true) {
                let query = this._buildQuery();
                if (this.limitVal === null) {
                    query = query.range(offset, offset + pageSize - 1);
                }

                const { data: page, error } = await query;
                if (error) {
                    console.error("Firestore get error:", error);
                    throw createFriendlyError(error);
                }

                const rows = page || [];
                data.push(...rows);
                if (this.limitVal !== null || rows.length < pageSize) break;
                offset += pageSize;
            }

            const docs = data.map(row => {
                if (this.path === 'users') {
                    row.activeness = row.points || 0;
                }
                const snap = new QueryDocumentSnapshot(row.id, convertTimestamps(row));
                snap.ref = this.doc(row.id);
                return snap;
            });
            return new QuerySnapshot(docs);
        });
    }

    async paginate(page = 1, pageSize = 20) {
        const safeLimit = Math.max(1, Math.min(200, Number.parseInt(pageSize, 10) || 20));
        const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
        const offset = (safePage - 1) * safeLimit;

        const tableName = this._getTableName();
        let q = this.supabase.from(tableName).select('*', { count: 'exact' });
        const fkField = this._getForeignKeyField();
        if (fkField) q = q.eq(fkField, this.parentDocId);

        for (const f of this.filters) {
            let { field, op, val } = f;
            if (val instanceof Date) val = val.toISOString();
            const allowedFields = TABLE_COLUMNS[tableName];
            if (allowedFields && !allowedFields.includes(field)) {
                throw new Error('This filter is unavailable. Please refresh and try again.');
            }
            if (op === '==') q = q.eq(field, val);
            else if (op === '!=') q = q.neq(field, val);
            else if (op === '>') q = q.gt(field, val);
            else if (op === '>=') q = q.gte(field, val);
            else if (op === '<') q = q.lt(field, val);
            else if (op === '<=') q = q.lte(field, val);
            else if (op === 'array-contains') q = q.contains(field, [val]);
            else if (op === 'in') q = q.in(field, val);
        }

        const allowedOrderFields = TABLE_COLUMNS[tableName];
        for (const order of this.orderBys) {
            if (allowedOrderFields && !allowedOrderFields.includes(order.field)) {
                throw new Error('This sort order is unavailable. Please refresh and try again.');
            }
            q = q.order(order.field, {
                ascending: order.direction === 'asc',
                nullsFirst: order.direction === 'asc'
            });
        }

        const { data: rows, count, error } = await q.range(offset, offset + safeLimit - 1);
        if (error) {
            console.error("Firestore paginate error:", error);
            throw createFriendlyError(error);
        }

        const docs = (rows || []).map(row => {
            if (this.path === 'users') row.activeness = row.points || 0;
            const snap = new QueryDocumentSnapshot(row.id, convertTimestamps(row));
            snap.ref = this.doc(row.id);
            return snap;
        });

        const total = typeof count === 'number' ? count : docs.length;
        const totalPages = Math.max(1, Math.ceil(total / safeLimit));
        const snapshot = new QuerySnapshot(docs);
        snapshot.pagination = {
            page: safePage,
            limit: safeLimit,
            total,
            totalPages,
            hasNext: safePage < totalPages,
            hasPrev: safePage > 1,
            nextPage: safePage < totalPages ? safePage + 1 : null,
            prevPage: safePage > 1 ? safePage - 1 : null
        };
        return snapshot;
    }

    async add(data) {
        const tableName = this._getTableName();
        const extraData = {};
        const fkField = this._getForeignKeyField();
        if (fkField) {
            extraData[fkField] = this.parentDocId;
        }

        const finalData = { ...data, ...extraData };
        if (tableName === 'users' && finalData.activeness !== undefined) {
            finalData.points = finalData.activeness;
            delete finalData.activeness;
        }

        // Special mapping for communityQueries 'question' -> 'query'
        if (tableName === 'communityQueries') {
            if (finalData.question !== undefined) {
                finalData.query = finalData.question;
                delete finalData.question;
            }
            if (!finalData.email && auth.currentUser) {
                finalData.email = auth.currentUser.email;
            }
        }

        const cleanedData = cleanFirebaseData(finalData, tableName);
        let currentPayload = { ...cleanedData };
        let insertedData = null;
        let lastError = null;

        for (let attempt = 0; attempt < 30; attempt++) {
            const { data: resData, error } = await this.supabase.from(tableName).insert([currentPayload]).select();
            if (error) {
                lastError = error;
                const match = (error.message || '').match(/Could not find the '([^']+)' column/i);
                if (match && match[1] && currentPayload.hasOwnProperty(match[1])) {
                    console.warn(`[Supabase Compatibility] Stripping missing column '${match[1]}' from '${tableName}' insert and retrying...`);
                    delete currentPayload[match[1]];
                    continue;
                }
                console.error("Firestore add error:", error);
                throw createFriendlyError(error);
            }
            insertedData = resData;
            lastError = null;
            break;
        }
        if (lastError) throw createFriendlyError(lastError);

        const newId = insertedData[0]?.id || '';
        notifyLocalChange(tableName);
        return this.doc(newId);
    }

    onSnapshot(onNext, onError) {
        const tableName = this._getTableName();
        const fkField = this._getForeignKeyField();

        const fetchAndEmit = () => {
            this.get().then(snapshot => {
                onNext(snapshot);
            }).catch(err => {
                if (onError) onError(err);
            });
        };

        fetchAndEmit();

        // Register local listener for instantaneous updates
        const unregister = registerLocalListener(tableName, fetchAndEmit);

        // Setup real-time subscription
        const uniqueId = Math.random().toString(36).substring(2, 10);
        const filterStr = fkField ? `${fkField}=eq.${this.parentDocId}` : undefined;
        const channel = this.supabase.channel(`public:${tableName}-changes-${uniqueId}`)
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: tableName, filter: filterStr },
                () => {
                    fetchAndEmit();
                }
            )
            .subscribe();

        // Return unsubscribe trigger
        return () => {
            unregister();
            this.supabase.removeChannel(channel);
        };
    }
}

class DocumentReference {
    constructor(supabase, path, docIdOrParentDocId, subCollectionName = null, subDocId = null) {
        this.supabase = supabase;
        this.path = path;
        if (subCollectionName) {
            this.parentDocId = docIdOrParentDocId;
            this.subCollectionName = subCollectionName;
            this.id = subDocId;
        } else {
            this.parentDocId = null;
            this.subCollectionName = null;
            this.id = docIdOrParentDocId;
        }
    }

    collection(subColName) {
        return new CollectionReference(this.supabase, this.path, this.id, subColName);
    }

    _getTableName() {
        if (this.subCollectionName) {
            if (this.path === 'projects' && this.subCollectionName === 'applications') return 'project_applications';
            if (this.path === 'posts' && this.subCollectionName === 'replies') return 'post_replies';
            if (this.path === 'qna' && this.subCollectionName === 'replies') return 'qna_replies';
            if (this.path === 'users' && this.subCollectionName === 'notifications') return 'notifications';
            return `${this.path}_${this.subCollectionName}`;
        }
        if (this.path === 'event-proposals') return 'event-proposals';
        return this.path;
    }

    _scope(query) {
        const fk = new CollectionReference(this.supabase, this.path, this.parentDocId, this.subCollectionName)._getForeignKeyField();
        const byId = query.eq('id', this.id);
        return fk ? byId.eq(fk, this.parentDocId) : byId;
    }

    async get() {
        const tableName = this._getTableName();
        const dedupKey = `doc:${tableName}:${this.parentDocId ?? ''}:${this.id}`;
        return runDedupedRead(dedupKey, async () => {
            const { data, error } = await this._scope(this.supabase.from(tableName).select('*')).single();
            if (error) {
                if (error.code === 'PGRST116') { // Document does not exist
                    return new DocumentSnapshot(this.id, false, null);
                }
                console.error("Firestore doc get error:", error);
                throw error;
            }
            if (tableName === 'users' && data) {
                data.activeness = data.points || 0;
            }
            return new DocumentSnapshot(this.id, true, convertTimestamps(data));
        });
    }

    async set(data, options = {}) {
        const tableName = this._getTableName();
        const extraData = {};
        if (this.subCollectionName) {
            const fk = new CollectionReference(this.supabase, this.path, this.parentDocId, this.subCollectionName)._getForeignKeyField();
            extraData[fk] = this.parentDocId;
        }

        const finalData = { ...data, ...extraData };
        if (tableName === 'users' && finalData.activeness !== undefined) {
            finalData.points = finalData.activeness;
            delete finalData.activeness;
        }

        // Special mapping for communityQueries 'question' -> 'query'
        if (tableName === 'communityQueries' && finalData.question !== undefined) {
            finalData.query = finalData.question;
            delete finalData.question;
        }

        const cleanedData = cleanFirebaseData(finalData, tableName);
        cleanedData.id = this.id;
        let currentPayload = { ...cleanedData };
        let lastError = null;

        for (let attempt = 0; attempt < 5; attempt++) {
            const { error } = await this.supabase.from(tableName).upsert([currentPayload], { onConflict: 'id' });
            if (error) {
                lastError = error;
                const match = (error.message || '').match(/Could not find the '([^']+)' column/i);
                if (match && match[1] && currentPayload.hasOwnProperty(match[1])) {
                    console.warn(`[Supabase Compatibility] Stripping missing column '${match[1]}' from '${tableName}' set/upsert and retrying...`);
                    delete currentPayload[match[1]];
                    continue;
                }
                
                console.error("Firestore set error:", error);
                throw createFriendlyError(error);
            }
            lastError = null;
            break;
        }
        if (lastError) throw createFriendlyError(lastError);
        notifyLocalChange(tableName);
    }

    async update(data) {
        const tableName = this._getTableName();
        let finalData = { ...data };

        if (tableName === 'users' && finalData.activeness !== undefined) {
            finalData.points = finalData.activeness;
            delete finalData.activeness;
        }

        // Special mapping for communityQueries 'question' -> 'query'
        if (tableName === 'communityQueries' && finalData.question !== undefined) {
            finalData.query = finalData.question;
            delete finalData.question;
        }

        // Handle Firestore field increment helper
        let hasIncrement = false;
        for (const key in finalData) {
            if (finalData[key] && finalData[key]._isIncrement) {
                hasIncrement = true;
                break;
            }
        }

        if (hasIncrement) {
            const { data: currentDoc } = await this._scope(this.supabase.from(tableName).select('*')).single();
            if (currentDoc) {
                for (const key in finalData) {
                    if (finalData[key] && finalData[key]._isIncrement) {
                        const currentVal = Number(currentDoc[key] || 0);
                        finalData[key] = currentVal + finalData[key].val;
                    }
                }
            }
        }

        const cleanedData = cleanFirebaseData(finalData, tableName);
        let currentPayload = { ...cleanedData };
        let updatedRows = null;
        let lastError = null;

        for (let attempt = 0; attempt < 5; attempt++) {
            const { data: resData, error } = await this._scope(this.supabase.from(tableName).update(currentPayload)).select();
            if (error) {
                lastError = error;
                const match = (error.message || '').match(/Could not find the '([^']+)' column/i);
                if (match && match[1] && currentPayload.hasOwnProperty(match[1])) {
                    console.warn(`[Supabase Compatibility] Stripping missing column '${match[1]}' from '${tableName}' update and retrying...`);
                    delete currentPayload[match[1]];
                    continue;
                }
                console.error("Firestore update error:", error);
                throw createFriendlyError(error);
            }
            updatedRows = resData;
            lastError = null;
            break;
        }
        if (lastError) throw createFriendlyError(lastError);
        if (!updatedRows || updatedRows.length === 0) {
            throw new Error('No changes saved. Refresh and try again.');
        }
        notifyLocalChange(tableName);
    }

    async delete() {
        const tableName = this._getTableName();
        const { data: deletedRows, error } = await this._scope(this.supabase.from(tableName).delete()).select();
        if (error) {
            console.error("Firestore delete error:", error);
            throw createFriendlyError(error);
        }
        if (!deletedRows || deletedRows.length === 0) {
            throw new Error('No changes saved. Refresh and try again.');
        }
        notifyLocalChange(tableName);
    }

    onSnapshot(onNext, onError) {
        const tableName = this._getTableName();

        const fetchAndEmit = () => {
            this.get().then(snapshot => {
                onNext(snapshot);
            }).catch(err => {
                if (onError) onError(err);
            });
        };

        fetchAndEmit();

        // Register local listener for instantaneous updates
        const unregister = registerLocalListener(tableName, fetchAndEmit);

        // Setup real-time subscription
        const uniqueId = Math.random().toString(36).substring(2, 10);
        const channel = this.supabase.channel(`public:${tableName}-doc-${this.id}-${uniqueId}`)
            .on(
                'postgres_changes',
                { event: '*', schema: 'public', table: tableName, filter: `id=eq.${this.id}` },
                () => {
                    fetchAndEmit();
                }
            )
            .subscribe();

        // Return unsubscribe trigger
        return () => {
            unregister();
            this.supabase.removeChannel(channel);
        };
    }
}

class WriteBatch {
    constructor(supabase) {
        this.supabase = supabase;
        this.ops = [];
        this.deleteRefs = [];
    }
    set(docRef, data, options = {}) {
        this.ops.push(async () => docRef.set(data, options));
        return this;
    }
    update(docRef, data) {
        this.ops.push(async () => docRef.update(data));
        return this;
    }
    delete(docRef) {
        this.deleteRefs.push(docRef);
        return this;
    }
    async commit() {
        // Batch deletes by (tableName, fk, parentDocId) to avoid N+1 sequential DELETE requests
        if (this.deleteRefs.length) {
            const groups = new Map();
            for (const ref of this.deleteRefs) {
                const tableName = ref._getTableName();
                const fk = ref.subCollectionName
                    ? new CollectionReference(this.supabase, ref.path, ref.parentDocId, ref.subCollectionName)._getForeignKeyField()
                    : null;
                const key = `${tableName}::${fk || ''}::${ref.parentDocId ?? ''}`;
                if (!groups.has(key)) {
                    groups.set(key, { tableName, fk, parentDocId: ref.parentDocId, ids: [] });
                }
                groups.get(key).ids.push(ref.id);
            }

            const touchedTables = new Set();
            for (const group of groups.values()) {
                for (let i = 0; i < group.ids.length; i += 200) {
                    const chunk = group.ids.slice(i, i + 200);
                    let q = this.supabase.from(group.tableName).delete().in('id', chunk);
                    if (group.fk && group.parentDocId !== null && group.parentDocId !== undefined) {
                        q = q.eq(group.fk, group.parentDocId);
                    }
                    const { error } = await q;
                    if (error) {
                        console.error("Firestore batch delete error:", error);
                        throw createFriendlyError(error);
                    }
                }
                touchedTables.add(group.tableName);
            }
            touchedTables.forEach(table => notifyLocalChange(table));
        }

        if (this.ops.length) {
            await Promise.all(this.ops.map(op => op()));
        }
    }
}

// ── 6. AUTHENTICATION COMPATIBILITY CLASS ──

class UserCredential {
    constructor(user) {
        this.user = user;
    }
}

class SupabaseAuthWrapper {
    constructor(supabase) {
        this.supabase = supabase;
        this.currentUser = null;
        this._listeners = [];
        this._initialized = false;

        // Let the SDK finish restoring the session and processing OAuth before routing.
        this.supabase.auth.onAuthStateChange((event, session) => {
            if (event === 'PASSWORD_RECOVERY') window.isPasswordResetFlow = true;
            const previous = this.currentUser;
            const user = session?.user ? this._wrapUser(session.user) : null;
            this.currentUser = user;
            if (this._initialized && previous?.uid === user?.uid && previous?.email === user?.email &&
                previous?.emailVerified === user?.emailVerified && event !== 'PASSWORD_RECOVERY') return;
            this._initialized = true;
            const listeners = this._listeners.slice();
            // Defer database operations until the auth callback has released its lock.
            setTimeout(() => {
                if (this.currentUser?.uid !== user?.uid) return;
                for (const listener of listeners) {
                    if (this._listeners.includes(listener)) listener(this.currentUser);
                }
            }, 0);
        });
    }

    _wrapUser(rawUser) {
        const provider = rawUser.app_metadata?.provider || 'email';
        const normalizedProvider = provider.includes('google') ? 'google.com' : (provider.includes('phone') ? 'phone' : provider);
        const self = this;

        return {
            uid: rawUser.id,
            email: rawUser.email,
            displayName: rawUser.user_metadata?.displayName || rawUser.user_metadata?.name || rawUser.user_metadata?.full_name || '',
            photoURL: rawUser.user_metadata?.photoURL || rawUser.user_metadata?.avatar_url || rawUser.user_metadata?.picture || '',
            emailVerified: Boolean(rawUser.email && rawUser.email_confirmed_at),
            phoneNumber: rawUser.phone || null,
            providerData: [{ providerId: normalizedProvider }],
            async reload() {
                const { data, error } = await self.supabase.auth.getUser();
                if (error) throw createFriendlyError(error);
                if (data?.user?.id !== this.uid) throw new Error('Sign in again to check your email.');
                Object.assign(this, self._wrapUser(data.user));
                if (self.currentUser?.uid === this.uid) self.currentUser = this;
            },
            async updateEmail(email) {
                const { error } = await self.supabase.auth.updateUser({ email });
                if (error) throw createFriendlyError(error);
            },
            async updateProfile({ displayName, photoURL }) {
                const updates = { data: { displayName, name: displayName } };
                if (photoURL) updates.data.photoURL = photoURL;
                const { error } = await self.supabase.auth.updateUser(updates);
                if (error) throw error;
            },
            async updatePassword(newPassword) {
                const { error } = await self.supabase.auth.updateUser({ password: newPassword });
                if (error) throw createFriendlyError(error);
            },
            async sendEmailVerification() {
                if (!this.email) throw new Error('An email address is required.');
                const { error } = await self.supabase.auth.resend({ type: 'signup', email: this.email });
                if (error) throw createFriendlyError(error);
            },
            async getIdToken(forceRefresh = false) {
                const { data } = await self.supabase.auth.getSession();
                return data?.session?.access_token || '';
            }
        };
    }

    onAuthStateChanged(callback) {
        this._listeners.push(callback);
        // Call immediately with existing state only if initial check has completed
        if (this._initialized) {
            callback(this.currentUser);
        }
        return () => {
            this._listeners = this._listeners.filter(l => l !== callback);
        };
    }

    async signInWithEmailAndPassword(email, password) {
        try {
            const { data, error } = await this.supabase.auth.signInWithPassword({ email, password });
            if (error) throw error;
            const wrapped = this._wrapUser(data.user);
            this.currentUser = wrapped;
            return new UserCredential(wrapped);
        } catch (err) {
            const compatErr = createFriendlyError(err);
            const errMsg = (err.message || '').toLowerCase();
            if (err.code === 'email_not_confirmed') {
                compatErr.code = 'auth/email-not-confirmed';
            } else if (err.status === 400 || errMsg.includes('invalid') || errMsg.includes('credentials') || errMsg.includes('not found')) {
                compatErr.code = 'auth/invalid-credential';
            } else if (err.status === 429 || errMsg.includes('too many') || errMsg.includes('rate limit')) {
                compatErr.code = 'auth/too-many-requests';
            } else {
                compatErr.code = 'auth/invalid-credential';
            }
            throw compatErr;
        }
    }

    async createUserWithEmailAndPassword(email, password) {
        const { data, error } = await this.supabase.auth.signUp({ email, password });
        if (error) {
            const compatErr = createFriendlyError(error);
            const errMsg = (error.message || '').toLowerCase();
            if (
                error.status === 429 || 
                error.status === 504 || 
                error.status === 500 || 
                errMsg.includes('rate limit') || 
                errMsg.includes('too many') || 
                errMsg.includes('over_email_send_rate_limit') ||
                errMsg.includes('confirmation email') ||
                errMsg.includes('error sending') ||
                errMsg.includes('504') ||
                errMsg.includes('500') ||
                errMsg.includes('gateway timeout') ||
                errMsg.includes('internal server error')
            ) {
                compatErr.code = 'auth/too-many-requests';
            }
            throw compatErr;
        }
        if (!data || !data.user) {
            throw new Error('Failed to create account. Please try again.');
        }

        // Check if user already exists (Supabase returns user object with identities: [] if email exists)
        if (data.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
            const err = new Error('An account with this email address already exists. Please sign in instead.');
            err.code = 'auth/email-already-in-use';
            throw err;
        }

        const wrapped = this._wrapUser(data.user);
        if (data.session?.user) this.currentUser = wrapped;
        return new UserCredential(wrapped);
    }

    async signOut() {
        const { error } = await this.supabase.auth.signOut();
        if (error) throw createFriendlyError(error);
        this.currentUser = null;
    }

    _getRedirectUrl(page) {
        const path = window.location.pathname;
        if (path.includes('/public/')) {
            return window.location.origin + '/public/' + page;
        }
        return window.location.origin + '/' + page;
    }

    async sendPasswordResetEmail(email, actionCodeSettings) {
        const redirectUrl = actionCodeSettings?.url || this._getRedirectUrl('login.html?mode=resetPassword');
        const { error } = await this.supabase.auth.resetPasswordForEmail(email, {
            redirectTo: redirectUrl
        });
        if (error) throw createFriendlyError(error);
    }

    async confirmPasswordReset(code, newPassword) {
        const { error } = await this.supabase.auth.updateUser({ password: newPassword });
        if (error) throw createFriendlyError(error);
    }

    async setPersistence(persistence) {
        sessionStorage.setItem('ac_session_only', String(persistence === 'SESSION'));
    }

    async signInWithPopup(provider) {
        let providerName = 'google';
        if (provider && provider.providerId) {
            providerName = provider.providerId.replace('.com', '');
        }
        const { error } = await this.supabase.auth.signInWithOAuth({
            provider: providerName,
            options: {
                redirectTo: this._getRedirectUrl('dashboard.html')
            }
        });
        if (error) throw error;
        return new Promise(() => {});
    }
}

// ── 7. STORAGE COMPATIBILITY CLASS ──

class StorageUploadTask {
    constructor(promise) {
        this._promise = promise;
    }
    then(onFulfilled, onRejected) {
        return this._promise.then(onFulfilled, onRejected);
    }
}

class StorageReference {
    constructor(supabase, path) {
        this.supabase = supabase;
        this.path = path;
    }

    async put(file) {
        // Upload path elements, storing files in the default bucket 'resources'
        const bucket = "resources";
        const { data, error } = await this.supabase.storage.from(bucket).upload(this.path, file, {
            upsert: true
        });
        if (error) throw error;
        return new StorageUploadTask(Promise.resolve(data));
    }

    async getDownloadURL() {
        const bucket = "resources";
        const { data } = this.supabase.storage.from(bucket).getPublicUrl(this.path);
        return data.publicUrl;
    }
}

class SupabaseStorageWrapper {
    constructor(supabase) {
        this.supabase = supabase;
    }
    ref(path) {
        return new StorageReference(this.supabase, path);
    }
}

// ── 8. GLOBAL EXPORTS ──

class FirebaseCompatSDK {
    constructor(supabase) {
        this.supabase = supabase;
        this._authInstance = new SupabaseAuthWrapper(supabase);
        this._firestoreInstance = {
            supabase: supabase,
            collection: (path) => new CollectionReference(supabase, path),
            batch: () => new WriteBatch(supabase)
        };
        this._storageInstance = new SupabaseStorageWrapper(supabase);

        // Define functions with properties attached to resolve prototype method overrides
        const firestoreFunc = () => this._firestoreInstance;
        firestoreFunc.FieldValue = {
            serverTimestamp: () => ({ _isServerTimestamp: true }),
            increment: (val) => ({ _isIncrement: true, val: val })
        };
        this.firestore = firestoreFunc;

        const authFunc = () => this._authInstance;
        authFunc.GoogleAuthProvider = class {
            constructor() {
                this.providerId = 'google.com';
            }
        };
        authFunc.Auth = {
            Persistence: {
                LOCAL: 'LOCAL',
                SESSION: 'SESSION',
                NONE: 'NONE'
            }
        };
        authFunc.RecaptchaVerifier = class {
            constructor(containerId, options) {}
            render() { return Promise.resolve(0); }
        };
        this.auth = authFunc;

        const storageFunc = () => this._storageInstance;
        this.storage = storageFunc;
    }

    apps = [{ name: '[DEFAULT]' }];

    initializeApp() {
        return this;
    }

    appCheck() {
        // Mock App Check so calls to appCheck.activate() do not crash the app
        return {
            activate: () => {}
        };
    }
}

// Instantiate the compatibility layers
const firebase = new FirebaseCompatSDK(supabaseClient);
const db = firebase.firestore();
const auth = firebase.auth();

// Inject Firebase modules into window so sub-scripts don't fail
window.firebase = firebase;
window.db = db;
window.auth = auth;
