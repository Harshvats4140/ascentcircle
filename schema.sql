-- ========================================================
-- The Ascent Circle - Supabase PostgreSQL Database Schema
-- ========================================================
-- IMPORTANT: All primary keys and foreign keys use TEXT, not UUID,
-- because data was migrated from Firebase which uses string IDs.
-- auth.uid() is always cast to ::text for RLS comparisons.
-- ========================================================

-- Enable UUID extension (still useful for generating IDs)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ── 1. USERS TABLE ──
CREATE TABLE IF NOT EXISTS public.users (
    id TEXT PRIMARY KEY,
    name TEXT,
    email TEXT UNIQUE,
    phone TEXT,
    gender TEXT,
    college TEXT,
    course TEXT,
    year TEXT,
    bio TEXT,
    interests TEXT[],
    linkedin TEXT,
    github TEXT,
    instagram TEXT,
    portfolio TEXT,
    "avatarUrl" TEXT,
    "avatarURL" TEXT,
    "photoURL" TEXT,
    role TEXT DEFAULT 'user',
    points INTEGER DEFAULT 0,
    "activityCount" INTEGER DEFAULT 0,
    "emailVerified" BOOLEAN DEFAULT false,
    "providerId" TEXT,
    "profileComplete" BOOLEAN DEFAULT false,
    "questionsAsked" INTEGER DEFAULT 0,
    "answersGiven" INTEGER DEFAULT 0,
    bookmarks TEXT[],
    "registeredEvents" TEXT[],
    "proposedEvents" TEXT[],
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW(),
    "lastLogin" TIMESTAMPTZ DEFAULT NOW()
);

-- ── 2. PROJECTS TABLE ──
CREATE TABLE IF NOT EXISTS public.projects (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    title TEXT NOT NULL,
    description TEXT,
    status TEXT DEFAULT 'open',
    "requiredSkills" TEXT[],
    "ownerId" TEXT,
    "ownerName" TEXT,
    "ownerEmail" TEXT,
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- ── 3. PROJECT APPLICATIONS TABLE ──
CREATE TABLE IF NOT EXISTS public.project_applications (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "projectId" TEXT,
    "applicantId" TEXT,
    "applicantName" TEXT,
    "applicantEmail" TEXT,
    "applicantPhone" TEXT,
    role TEXT,
    year TEXT,
    course TEXT,
    college TEXT,
    message TEXT,
    linkedin TEXT,
    github TEXT,
    instagram TEXT,
    portfolio TEXT,
    status TEXT DEFAULT 'pending',
    "appliedAt" TIMESTAMPTZ DEFAULT NOW(),
    "reviewedAt" TIMESTAMPTZ,
    "reviewedBy" TEXT
);

-- ── 4. POSTS (FORUM) TABLE ──
CREATE TABLE IF NOT EXISTS public.posts (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    title TEXT,
    content TEXT,
    tags TEXT[],
    "authorId" TEXT,
    "authorName" TEXT,
    "authorAvatar" TEXT,
    likes INTEGER DEFAULT 0,
    flagged BOOLEAN DEFAULT false,
    "moderationScore" DOUBLE PRECISION,
    "moderationStatus" TEXT DEFAULT 'approved',
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- ── 5. POST REPLIES TABLE ──
CREATE TABLE IF NOT EXISTS public.post_replies (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "postId" TEXT,
    "authorId" TEXT,
    "authorName" TEXT,
    "authorAvatar" TEXT,
    content TEXT,
    text TEXT,
    "createdAt" TIMESTAMPTZ DEFAULT NOW()
);

-- ── 6. QNA TABLE ──
CREATE TABLE IF NOT EXISTS public.qna (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    question TEXT,
    "user" JSONB,
    "userId" TEXT,
    "replyCount" INTEGER DEFAULT 0,
    likes INTEGER DEFAULT 0,
    answer TEXT,
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.qna ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMPTZ DEFAULT NOW();

-- ── 7. QNA REPLIES TABLE ──
CREATE TABLE IF NOT EXISTS public.qna_replies (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "qnaId" TEXT,
    "authorId" TEXT,
    "authorName" TEXT,
    "user" JSONB,
    "userName" TEXT,
    content TEXT,
    text TEXT,
    "createdAt" TIMESTAMPTZ DEFAULT NOW()
);

-- ── 8. RESOURCES TABLE ──
CREATE TABLE IF NOT EXISTS public.resources (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    title TEXT NOT NULL,
    description TEXT,
    subject TEXT,
    type TEXT,
    year TEXT,
    link TEXT,
    "downloadURL" TEXT,
    "filePath" TEXT,
    "uploaderUid" TEXT,
    "uploaderId" TEXT,
    "uploaderName" TEXT,
    status TEXT DEFAULT 'pending',
    featured BOOLEAN NOT NULL DEFAULT false,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMPTZ,
    likes INTEGER DEFAULT 0,
    "createdAt" TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.resources ADD COLUMN IF NOT EXISTS featured BOOLEAN NOT NULL DEFAULT false;

-- ── 9. EVENTS TABLE ──
CREATE TABLE IF NOT EXISTS public.events (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    title TEXT NOT NULL,
    description TEXT,
    "desc" TEXT,
    "startDate" TIMESTAMPTZ,
    "endDate" TIMESTAMPTZ,
    "dateText" TEXT,
    "customDateText" TEXT,
    "customDt" TEXT,
    "dateMode" TEXT,
    "dateMonth" TEXT,
    "dateDay" TEXT,
    "dateYear" TEXT,
    "evMonth" INTEGER,
    "evYear" INTEGER,
    location TEXT,
    venue TEXT,
    partner TEXT,
    "registerLink" TEXT,
    "regLink" TEXT,
    "maxParticipants" INTEGER,
    "maxPart" INTEGER,
    tags TEXT[],
    category TEXT,
    featured BOOLEAN DEFAULT false,
    "imageUrl" TEXT,
    image TEXT,
    "imgPathRef" TEXT,
    prize TEXT,
    status TEXT DEFAULT 'approved',
    "statusOverride" TEXT,
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.events ADD COLUMN IF NOT EXISTS featured BOOLEAN DEFAULT false;

-- ── 10. EVENT PROPOSALS TABLE ──
CREATE TABLE IF NOT EXISTS public."event-proposals" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    title TEXT NOT NULL,
    description TEXT,
    "desc" TEXT,
    venue TEXT,
    location TEXT,
    partner TEXT,
    "dateText" TEXT,
    date TEXT,
    "dateMode" TEXT,
    "evMonth" INTEGER,
    "evYear" INTEGER,
    "customDt" TEXT,
    category TEXT,
    image TEXT,
    "imageUrl" TEXT,
    "proposedBy" TEXT,
    "proposedById" TEXT,
    "regLink" TEXT,
    "registerLink" TEXT,
    prize TEXT,
    "maxPart" INTEGER,
    "maxParticipants" INTEGER,
    tags TEXT[],
    featured BOOLEAN DEFAULT false,
    status TEXT DEFAULT 'pending',
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- ── 11. WALL OF FAME TABLE ──
CREATE TABLE IF NOT EXISTS public.walloffame (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name TEXT,
    title TEXT,
    email TEXT,
    phone TEXT,
    year TEXT,
    category TEXT,
    points INTEGER DEFAULT 0,
    "awardName" TEXT,
    team TEXT,
    description TEXT,
    "imageUrl" TEXT,
    "imgPathRef" TEXT,
    cgpa TEXT,
    prize TEXT,
    course TEXT,
    organisation TEXT,
    quote TEXT,
    photo TEXT,
    photos TEXT[],
    "approvedBy" TEXT,
    "approvedAt" TIMESTAMPTZ,
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- ── SHARED TEAM GALLERY ──
CREATE TABLE IF NOT EXISTS public."teamGallery" (
  id TEXT PRIMARY KEY,
  photos TEXT[] DEFAULT '{}',
  "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);

  -- ── 11b. WALL OF FAME PROPOSALS TABLE ──
  CREATE TABLE IF NOT EXISTS public."walloffame-proposals" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name TEXT NOT NULL,
    title TEXT,
    category TEXT,
    cgpa TEXT,
    prize TEXT,
    "awardName" TEXT,
    team TEXT,
    points INTEGER DEFAULT 0,
    course TEXT,
    organisation TEXT,
    year TEXT,
    photo TEXT,
    photos TEXT[],
    description TEXT,
    quote TEXT,
    status TEXT DEFAULT 'pending',
    "proposedBy" TEXT,
    "proposedById" TEXT,
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
  );

-- ── 12. FAQS TABLE ──
CREATE TABLE IF NOT EXISTS public.faqs (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    question TEXT NOT NULL,
    answer TEXT NOT NULL,
    category TEXT,
    "askedBy" TEXT,
    "answeredBy" TEXT,
    "answeredAt" TIMESTAMPTZ,
    helpful INTEGER DEFAULT 0,
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.faqs ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMPTZ DEFAULT NOW();

-- ── 13. ANNOUNCEMENTS TABLE ──
CREATE TABLE IF NOT EXISTS public.announcements (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    title TEXT,
    message TEXT,
    content TEXT,
    type TEXT DEFAULT 'info',
    audience TEXT DEFAULT 'all',
    "btnText" TEXT,
    "btnLink" TEXT,
    active BOOLEAN DEFAULT true,
    pinned BOOLEAN DEFAULT false,
    "readCount" INTEGER DEFAULT 0,
    priority INTEGER DEFAULT 0,
    color TEXT,
    "imageUrl" TEXT,
    expiry TEXT,
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT true;
ALTER TABLE public.announcements ADD COLUMN IF NOT EXISTS priority INTEGER DEFAULT 0;

-- ── 14. AUDIT LOGS TABLE ──
CREATE TABLE IF NOT EXISTS public."auditLogs" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "userId" TEXT,
    "userName" TEXT,
    "userRole" TEXT,
    "actionType" TEXT,
    action TEXT,
    details TEXT,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    "createdAt" TIMESTAMPTZ DEFAULT NOW()
);

-- ── 15. COMMUNITY QUERIES TABLE ──
CREATE TABLE IF NOT EXISTS public."communityQueries" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name TEXT,
    email TEXT,
    phone TEXT,
    course TEXT,
    query TEXT,
    question TEXT,
    answer TEXT,
    helpful INTEGER DEFAULT 0,
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public."communityQueries" ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMPTZ DEFAULT NOW();

-- ── 16. INQUIRIES TABLE ──
CREATE TABLE IF NOT EXISTS public.inquiries (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    type TEXT,
    name TEXT,
    email TEXT,
    phone TEXT,
    message TEXT,
    details TEXT,
    organization TEXT,
    "pocName" TEXT,
    "pocEmail" TEXT,
    "pocPhone" TEXT,
    reply TEXT,
    status TEXT DEFAULT 'pending',
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.inquiries ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending';

-- ── 17. CONTRIBUTIONS TABLE ──
CREATE TABLE IF NOT EXISTS public.contributions (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    name TEXT,
    phone TEXT,
    title TEXT,
    details TEXT,
    "fileURL" TEXT,
    "userId" TEXT,
    status TEXT DEFAULT 'pending',
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);
ALTER TABLE public.contributions ADD COLUMN IF NOT EXISTS "updatedAt" TIMESTAMPTZ DEFAULT NOW();

-- ── 18. NOTIFICATIONS TABLE ──
CREATE TABLE IF NOT EXISTS public.notifications (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    "to" TEXT,
    message TEXT,
    title TEXT,
    type TEXT,
    read BOOLEAN DEFAULT false,
    "userId" TEXT,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    "createdAt" TIMESTAMPTZ DEFAULT NOW()
);

-- ── 19. SCHEDULED POSTS TABLE ──
CREATE TABLE IF NOT EXISTS public."scheduledPosts" (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    title TEXT,
    message TEXT,
    content TEXT,
    type TEXT DEFAULT 'info',
    audience TEXT DEFAULT 'all',
    "btnText" TEXT,
    "btnLink" TEXT,
    "scheduledFor" TIMESTAMPTZ,
    published BOOLEAN DEFAULT false,
    active BOOLEAN DEFAULT true,
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    "updatedAt" TIMESTAMPTZ DEFAULT NOW()
);

-- ── 20. ANALYTICS TABLE ──
CREATE TABLE IF NOT EXISTS public.analytics (
    id TEXT PRIMARY KEY DEFAULT gen_random_uuid()::text,
    type TEXT,
    page TEXT,
    "userId" TEXT,
    platform TEXT,
    "userAgent" TEXT,
    metadata JSONB,
    "createdAt" TIMESTAMPTZ DEFAULT NOW(),
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- ── 21. AUTH TRIGGER FOR NEW USER PROFILES ──
-- Automatically inserts a profile into public.users when a user signs up via Supabase Auth.
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.users (
    id, name, email, role, points, "emailVerified", "profileComplete",
    "avatarUrl", "avatarURL", "photoURL", "providerId"
  )
  VALUES (
    new.id::text,
    COALESCE(new.raw_user_meta_data->>'name', new.raw_user_meta_data->>'displayName', ''),
    new.email,
    'user',
    0,
    COALESCE((new.raw_user_meta_data->>'email_verified')::boolean, false),
    false,
    COALESCE(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture', ''),
    COALESCE(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture', ''),
    COALESCE(new.raw_user_meta_data->>'avatar_url', new.raw_user_meta_data->>'picture', ''),
    COALESCE(new.raw_app_meta_data->>'provider', 'email')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ══════════════════════════════════════════════════
-- ROW LEVEL SECURITY (RLS) POLICIES & SAFE RPC HELPERS
-- All auth.uid() comparisons use ::text cast because
-- ids are TEXT (migrated from Firebase string UIDs)
-- ══════════════════════════════════════════════════

-- Reusable security-definer helpers (avoid RLS recursion & prevent role self-escalation)
CREATE OR REPLACE FUNCTION public.is_staff()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = auth.uid()::text AND u.role IN ('admin', 'team')
  );
$$;

CREATE OR REPLACE FUNCTION public.is_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.users u
    WHERE u.id = auth.uid()::text AND u.role = 'admin'
  );
$$;

CREATE OR REPLACE FUNCTION public.current_user_role()
RETURNS TEXT
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT u.role FROM public.users u WHERE u.id = auth.uid()::text LIMIT 1;
$$;

-- Safe atomic Like RPC (lets authenticated members toggle likes without widening table UPDATE RLS)
CREATE OR REPLACE FUNCTION public.toggle_like(p_table TEXT, p_id TEXT, p_delta INTEGER)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_likes INTEGER;
BEGIN
  IF auth.role() <> 'authenticated' THEN
    RAISE EXCEPTION 'Authentication required to like items.' USING ERRCODE = '42501';
  END IF;
  IF p_delta NOT IN (-1, 1) THEN
    RAISE EXCEPTION 'Invalid like delta.' USING ERRCODE = '22023';
  END IF;

  IF p_table = 'posts' THEN
    UPDATE public.posts
      SET likes = GREATEST(0, COALESCE(likes, 0) + p_delta)
      WHERE id = p_id
      RETURNING likes INTO v_likes;
  ELSIF p_table = 'resources' THEN
    UPDATE public.resources
      SET likes = GREATEST(0, COALESCE(likes, 0) + p_delta)
      WHERE id = p_id
      RETURNING likes INTO v_likes;
  ELSE
    RAISE EXCEPTION 'Unsupported table for like toggle.' USING ERRCODE = '22023';
  END IF;

  RETURN COALESCE(v_likes, 0);
END;
$$;
GRANT EXECUTE ON FUNCTION public.toggle_like(TEXT, TEXT, INTEGER) TO authenticated;

-- Safe atomic FAQ helpful counter RPC (prevents public writes to FAQ question/answer text)
CREATE OR REPLACE FUNCTION public.increment_faq_helpful(p_id TEXT)
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_helpful INTEGER;
BEGIN
  UPDATE public.faqs
    SET helpful = COALESCE(helpful, 0) + 1
    WHERE id = p_id
    RETURNING helpful INTO v_helpful;
  RETURN COALESCE(v_helpful, 0);
END;
$$;
GRANT EXECUTE ON FUNCTION public.increment_faq_helpful(TEXT) TO anon, authenticated;

-- ── USERS ──
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Public profiles are viewable by everyone." ON public.users;
DROP POLICY IF EXISTS "Users can update their own profile." ON public.users;
DROP POLICY IF EXISTS "Users can insert their own profile." ON public.users;
DROP POLICY IF EXISTS "Admins can delete users." ON public.users;

CREATE POLICY "Public profiles are viewable by everyone."
  ON public.users FOR SELECT USING (true);

CREATE POLICY "Users can update their own profile."
  ON public.users FOR UPDATE
  USING (auth.uid()::text = id OR public.is_staff())
  WITH CHECK (
    public.is_staff()
    OR (
      auth.uid()::text = id
      AND COALESCE(role, 'user') = COALESCE(public.current_user_role(), 'user')
    )
  );

CREATE POLICY "Users can insert their own profile."
  ON public.users FOR INSERT
  WITH CHECK (
    public.is_staff()
    OR (auth.uid()::text = id AND COALESCE(role, 'user') = 'user')
  );

CREATE POLICY "Admins can delete users."
  ON public.users FOR DELETE
  USING (auth.uid()::text = id OR public.is_staff());

-- ── PROJECTS ──
ALTER TABLE public.projects ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Projects are viewable by everyone." ON public.projects;
DROP POLICY IF EXISTS "Authenticated users can create projects." ON public.projects;
DROP POLICY IF EXISTS "Project owners can update their projects." ON public.projects;
DROP POLICY IF EXISTS "Project owners or admins can delete projects." ON public.projects;

CREATE POLICY "Projects are viewable by everyone."
  ON public.projects FOR SELECT USING (true);

CREATE POLICY "Authenticated users can create projects."
  ON public.projects FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Project owners can update their projects."
  ON public.projects FOR UPDATE
  USING (auth.uid()::text = "ownerId" OR public.is_staff());

CREATE POLICY "Project owners or admins can delete projects."
  ON public.projects FOR DELETE
  USING (auth.uid()::text = "ownerId" OR public.is_staff());

-- ── PROJECT APPLICATIONS ──
ALTER TABLE public.project_applications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Applicants and project owners view applications." ON public.project_applications;
CREATE POLICY "Applicants and project owners view applications."
  ON public.project_applications FOR SELECT
  USING (
    auth.uid()::text = "applicantId"
    OR public.is_staff()
    OR EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = "projectId" AND p."ownerId" = auth.uid()::text
    )
  );
DROP POLICY IF EXISTS "Authenticated users can apply to projects." ON public.project_applications;
CREATE POLICY "Authenticated users can apply to projects."
  ON public.project_applications FOR INSERT
  WITH CHECK (auth.role() = 'authenticated' AND auth.uid()::text = "applicantId");
DROP POLICY IF EXISTS "Project owners or staff review applications." ON public.project_applications;
CREATE POLICY "Project owners or staff review applications."
  ON public.project_applications FOR UPDATE
  USING (
    public.is_staff()
    OR EXISTS (
      SELECT 1 FROM public.projects p
      WHERE p.id = "projectId" AND p."ownerId" = auth.uid()::text
    )
  );
DROP POLICY IF EXISTS "Applicants or staff delete applications." ON public.project_applications;
CREATE POLICY "Applicants or staff delete applications."
  ON public.project_applications FOR DELETE
  USING (auth.uid()::text = "applicantId" OR public.is_staff());

-- ── POSTS & POST REPLIES ──
ALTER TABLE public.posts ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Posts are viewable by everyone." ON public.posts;
CREATE POLICY "Posts are viewable by everyone." ON public.posts FOR SELECT USING (NOT COALESCE(flagged, false) OR auth.uid()::text = "authorId" OR public.is_staff());
DROP POLICY IF EXISTS "Authenticated users create posts." ON public.posts;
CREATE POLICY "Authenticated users create posts." ON public.posts FOR INSERT WITH CHECK (auth.role() = 'authenticated');
DROP POLICY IF EXISTS "Authors or staff update posts." ON public.posts;
CREATE POLICY "Authors or staff update posts." ON public.posts FOR UPDATE USING (auth.uid()::text = "authorId" OR public.is_staff());
DROP POLICY IF EXISTS "Authors or staff delete posts." ON public.posts;
CREATE POLICY "Authors or staff delete posts." ON public.posts FOR DELETE USING (auth.uid()::text = "authorId" OR public.is_staff());

ALTER TABLE public.post_replies ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Post replies are viewable by everyone." ON public.post_replies;
CREATE POLICY "Post replies are viewable by everyone." ON public.post_replies FOR SELECT USING (true);
DROP POLICY IF EXISTS "Authenticated users create post replies." ON public.post_replies;
CREATE POLICY "Authenticated users create post replies." ON public.post_replies FOR INSERT WITH CHECK (auth.role() = 'authenticated');
DROP POLICY IF EXISTS "Authors or staff delete post replies." ON public.post_replies;
CREATE POLICY "Authors or staff delete post replies." ON public.post_replies FOR DELETE USING (auth.uid()::text = "authorId" OR public.is_staff());

-- ── QNA & QNA REPLIES ──
ALTER TABLE public.qna ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "QnA is viewable by everyone." ON public.qna;
CREATE POLICY "QnA is viewable by everyone." ON public.qna FOR SELECT USING (true);
DROP POLICY IF EXISTS "Authenticated users ask QnA." ON public.qna;
CREATE POLICY "Authenticated users ask QnA." ON public.qna FOR INSERT WITH CHECK (auth.role() = 'authenticated');
DROP POLICY IF EXISTS "Authors or staff update QnA." ON public.qna;
CREATE POLICY "Authors or staff update QnA." ON public.qna FOR UPDATE USING (auth.uid()::text = "userId" OR public.is_staff());
DROP POLICY IF EXISTS "Authors or staff delete QnA." ON public.qna;
CREATE POLICY "Authors or staff delete QnA." ON public.qna FOR DELETE USING (auth.uid()::text = "userId" OR public.is_staff());

ALTER TABLE public.qna_replies ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "QnA replies are viewable by everyone." ON public.qna_replies;
CREATE POLICY "QnA replies are viewable by everyone." ON public.qna_replies FOR SELECT USING (true);
DROP POLICY IF EXISTS "Authenticated users reply to QnA." ON public.qna_replies;
CREATE POLICY "Authenticated users reply to QnA." ON public.qna_replies FOR INSERT WITH CHECK (auth.role() = 'authenticated');
DROP POLICY IF EXISTS "Authors or staff delete QnA replies." ON public.qna_replies;
CREATE POLICY "Authors or staff delete QnA replies." ON public.qna_replies FOR DELETE USING (auth.uid()::text = "authorId" OR public.is_staff());

-- ── RESOURCES (NOTES LIBRARY) ──
ALTER TABLE public.resources ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Approved resources are public." ON public.resources;
CREATE POLICY "Approved resources are public." ON public.resources FOR SELECT USING (status = 'approved' OR auth.uid()::text = "uploaderId" OR auth.uid()::text = "uploaderUid" OR public.is_staff());
DROP POLICY IF EXISTS "Authenticated users submit resources." ON public.resources;
CREATE POLICY "Authenticated users submit resources." ON public.resources FOR INSERT WITH CHECK (auth.role() = 'authenticated');
DROP POLICY IF EXISTS "Staff moderate resources." ON public.resources;
CREATE POLICY "Staff moderate resources." ON public.resources FOR UPDATE USING (public.is_staff());
DROP POLICY IF EXISTS "Staff delete resources." ON public.resources;
CREATE POLICY "Staff delete resources." ON public.resources FOR DELETE USING (public.is_staff());

-- ── EVENTS & EVENT PROPOSALS ──
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Events are public." ON public.events;
CREATE POLICY "Events are public." ON public.events FOR SELECT USING (true);
DROP POLICY IF EXISTS "Staff manage events." ON public.events;
CREATE POLICY "Staff manage events." ON public.events FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

ALTER TABLE public."event-proposals" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Proposers and staff view event proposals." ON public."event-proposals";
CREATE POLICY "Proposers and staff view event proposals." ON public."event-proposals" FOR SELECT USING (auth.uid()::text = "proposedById" OR public.is_staff());
DROP POLICY IF EXISTS "Authenticated users propose events." ON public."event-proposals";
CREATE POLICY "Authenticated users propose events." ON public."event-proposals" FOR INSERT WITH CHECK (auth.role() = 'authenticated');
DROP POLICY IF EXISTS "Staff manage event proposals." ON public."event-proposals";
CREATE POLICY "Staff manage event proposals." ON public."event-proposals" FOR UPDATE USING (public.is_staff());
DROP POLICY IF EXISTS "Staff delete event proposals." ON public."event-proposals";
CREATE POLICY "Staff delete event proposals." ON public."event-proposals" FOR DELETE USING (public.is_staff());

-- ── WALL OF FAME, PROPOSALS & TEAM GALLERY ──
ALTER TABLE public.walloffame ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Wall of Fame is public." ON public.walloffame;
CREATE POLICY "Wall of Fame is public." ON public.walloffame FOR SELECT USING (true);
DROP POLICY IF EXISTS "Staff manage Wall of Fame." ON public.walloffame;
CREATE POLICY "Staff manage Wall of Fame." ON public.walloffame FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

ALTER TABLE public."walloffame-proposals" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Proposers and staff view WoF proposals." ON public."walloffame-proposals";
CREATE POLICY "Proposers and staff view WoF proposals." ON public."walloffame-proposals" FOR SELECT USING (auth.uid()::text = "proposedById" OR public.is_staff());
DROP POLICY IF EXISTS "Authenticated users propose WoF." ON public."walloffame-proposals";
CREATE POLICY "Authenticated users propose WoF." ON public."walloffame-proposals" FOR INSERT WITH CHECK (auth.role() = 'authenticated');
DROP POLICY IF EXISTS "Staff manage WoF proposals." ON public."walloffame-proposals";
CREATE POLICY "Staff manage WoF proposals." ON public."walloffame-proposals" FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

ALTER TABLE public."teamGallery" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Team gallery is public." ON public."teamGallery";
CREATE POLICY "Team gallery is public." ON public."teamGallery" FOR SELECT USING (true);
DROP POLICY IF EXISTS "Staff manage team gallery." ON public."teamGallery";
CREATE POLICY "Staff manage team gallery." ON public."teamGallery" FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

-- ── FAQS & ANNOUNCEMENTS ──
ALTER TABLE public.faqs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "FAQs are public." ON public.faqs;
CREATE POLICY "FAQs are public." ON public.faqs FOR SELECT USING (true);
DROP POLICY IF EXISTS "Staff manage FAQs." ON public.faqs;
CREATE POLICY "Staff manage FAQs." ON public.faqs FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Active announcements are public." ON public.announcements;
CREATE POLICY "Active announcements are public." ON public.announcements FOR SELECT USING (active = true OR public.is_staff());
DROP POLICY IF EXISTS "Staff manage announcements." ON public.announcements;
CREATE POLICY "Staff manage announcements." ON public.announcements FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

-- ── AUDIT LOGS, QUERIES, INQUIRIES, CONTRIBUTIONS, NOTIFICATIONS, SCHEDULED, ANALYTICS ──
ALTER TABLE public."auditLogs" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Staff view audit logs." ON public."auditLogs";
CREATE POLICY "Staff view audit logs." ON public."auditLogs" FOR SELECT USING (public.is_staff());
DROP POLICY IF EXISTS "Staff write audit logs." ON public."auditLogs";
CREATE POLICY "Staff write audit logs." ON public."auditLogs" FOR INSERT WITH CHECK (public.is_staff());
DROP POLICY IF EXISTS "Admins delete audit logs." ON public."auditLogs";
CREATE POLICY "Admins delete audit logs." ON public."auditLogs" FOR DELETE USING (public.is_admin());

ALTER TABLE public."communityQueries" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users view own queries or staff view all." ON public."communityQueries";
CREATE POLICY "Users view own queries or staff view all." ON public."communityQueries" FOR SELECT USING (email = auth.jwt()->>'email' OR public.is_staff());
DROP POLICY IF EXISTS "Anyone can submit community queries." ON public."communityQueries";
CREATE POLICY "Anyone can submit community queries." ON public."communityQueries" FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Staff answer or delete community queries." ON public."communityQueries";
CREATE POLICY "Staff answer or delete community queries." ON public."communityQueries" FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

ALTER TABLE public.inquiries ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Staff view and manage inquiries." ON public.inquiries;
CREATE POLICY "Staff view and manage inquiries." ON public.inquiries FOR SELECT USING (public.is_staff());
DROP POLICY IF EXISTS "Anyone can submit contact inquiries." ON public.inquiries;
CREATE POLICY "Anyone can submit contact inquiries." ON public.inquiries FOR INSERT WITH CHECK (true);
DROP POLICY IF EXISTS "Staff update or delete inquiries." ON public.inquiries;
CREATE POLICY "Staff update or delete inquiries." ON public.inquiries FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

ALTER TABLE public.contributions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users view own contributions or staff view all." ON public.contributions;
CREATE POLICY "Users view own contributions or staff view all." ON public.contributions FOR SELECT USING (auth.uid()::text = "userId" OR public.is_staff());
DROP POLICY IF EXISTS "Authenticated users submit contributions." ON public.contributions;
CREATE POLICY "Authenticated users submit contributions." ON public.contributions FOR INSERT WITH CHECK (auth.role() = 'authenticated' AND auth.uid()::text = "userId");
DROP POLICY IF EXISTS "Staff manage contributions." ON public.contributions;
CREATE POLICY "Staff manage contributions." ON public.contributions FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users view own notifications." ON public.notifications;
CREATE POLICY "Users view own notifications." ON public.notifications FOR SELECT USING (auth.uid()::text = "to" OR public.is_staff());
DROP POLICY IF EXISTS "Authenticated users create notifications." ON public.notifications;
CREATE POLICY "Authenticated users create notifications." ON public.notifications FOR INSERT WITH CHECK (auth.role() = 'authenticated');
DROP POLICY IF EXISTS "Users mark own notifications read." ON public.notifications;
CREATE POLICY "Users mark own notifications read." ON public.notifications FOR UPDATE USING (auth.uid()::text = "to" OR public.is_staff());
DROP POLICY IF EXISTS "Users delete own notifications." ON public.notifications;
CREATE POLICY "Users delete own notifications." ON public.notifications FOR DELETE USING (auth.uid()::text = "to" OR public.is_staff());

ALTER TABLE public."scheduledPosts" ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Staff manage scheduled posts." ON public."scheduledPosts";
CREATE POLICY "Staff manage scheduled posts." ON public."scheduledPosts" FOR ALL USING (public.is_staff()) WITH CHECK (public.is_staff());

ALTER TABLE public.analytics ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Admins view analytics." ON public.analytics;
CREATE POLICY "Admins view analytics." ON public.analytics FOR SELECT USING (public.is_admin());
DROP POLICY IF EXISTS "Authenticated users log analytics." ON public.analytics;
DROP POLICY IF EXISTS "Anyone can log analytics." ON public.analytics;
CREATE POLICY "Anyone can log analytics." ON public.analytics FOR INSERT WITH CHECK (true);

-- ══════════════════════════════════════════════════
-- PERFORMANCE INDEXES (B-Tree & GIN)
-- Accelerates leaderboard, batched replies IN queries,
-- Notes Library filters, Project skills, and Admin queues
-- ══════════════════════════════════════════════════
CREATE INDEX IF NOT EXISTS idx_users_points_desc ON public.users (points DESC);
CREATE INDEX IF NOT EXISTS idx_users_role ON public.users (role);
CREATE INDEX IF NOT EXISTS idx_users_created_at_desc ON public.users ("createdAt" DESC);

CREATE INDEX IF NOT EXISTS idx_projects_status_created_desc ON public.projects (status, "createdAt" DESC);
CREATE INDEX IF NOT EXISTS idx_projects_owner_id ON public.projects ("ownerId");
CREATE INDEX IF NOT EXISTS idx_projects_required_skills_gin ON public.projects USING GIN ("requiredSkills");

CREATE INDEX IF NOT EXISTS idx_project_apps_project_applied ON public.project_applications ("projectId", "appliedAt" DESC);
CREATE INDEX IF NOT EXISTS idx_project_apps_applicant ON public.project_applications ("applicantId");
CREATE INDEX IF NOT EXISTS idx_project_apps_status ON public.project_applications (status);

CREATE INDEX IF NOT EXISTS idx_posts_flagged_created_desc ON public.posts (flagged, "createdAt" DESC);
CREATE INDEX IF NOT EXISTS idx_posts_author_id ON public.posts ("authorId");
CREATE INDEX IF NOT EXISTS idx_post_replies_post_created ON public.post_replies ("postId", "createdAt" ASC);

CREATE INDEX IF NOT EXISTS idx_qna_created_desc ON public.qna ("createdAt" DESC);
CREATE INDEX IF NOT EXISTS idx_qna_user_id ON public.qna ("userId");
CREATE INDEX IF NOT EXISTS idx_qna_replies_qna_created ON public.qna_replies ("qnaId", "createdAt" ASC);

CREATE INDEX IF NOT EXISTS idx_resources_status_featured_created ON public.resources (status, featured DESC, "createdAt" DESC);
CREATE INDEX IF NOT EXISTS idx_resources_year_subject ON public.resources (year, subject);
CREATE INDEX IF NOT EXISTS idx_resources_uploader_id ON public.resources ("uploaderId");

CREATE INDEX IF NOT EXISTS idx_events_start_date_desc ON public.events ("startDate" DESC);
CREATE INDEX IF NOT EXISTS idx_events_created_desc ON public.events ("createdAt" DESC);
CREATE INDEX IF NOT EXISTS idx_events_featured ON public.events (featured) WHERE featured = true;

CREATE INDEX IF NOT EXISTS idx_wof_category_created_desc ON public.walloffame (category, "createdAt" DESC);
CREATE INDEX IF NOT EXISTS idx_notifications_to_created_desc ON public.notifications ("to", "createdAt" DESC);
CREATE INDEX IF NOT EXISTS idx_community_queries_email_created ON public."communityQueries" (email, "createdAt" DESC);
CREATE INDEX IF NOT EXISTS idx_inquiries_status_created_desc ON public.inquiries (status, "createdAt" DESC);
CREATE INDEX IF NOT EXISTS idx_inquiries_type_created_desc ON public.inquiries (type, "createdAt" DESC);
CREATE INDEX IF NOT EXISTS idx_announcements_active_priority ON public.announcements (active, priority DESC, "createdAt" DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_timestamp_desc ON public."auditLogs" (timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_faqs_created_desc ON public.faqs ("createdAt" DESC);
CREATE INDEX IF NOT EXISTS idx_contributions_user_id ON public.contributions ("userId");
