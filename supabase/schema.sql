-- Supabase Database Schema for Aurralis
-- This script creates the tables required by the application

-- 1. users
CREATE TABLE IF NOT EXISTS public.users (
    id UUID PRIMARY KEY,
    email TEXT,
    phone TEXT,
    display_name TEXT,
    role TEXT CHECK (role IN ('superadmin', 'admin', 'teacher', 'parent')),
    student_ids TEXT[] DEFAULT '{}',
    batch_id TEXT,
    permissions JSONB DEFAULT '{}'::jsonb,
    expo_push_token TEXT,
    web_fcm_token TEXT,
    photo_url TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 2. students
CREATE TABLE IF NOT EXISTS public.students (
    id TEXT PRIMARY KEY,
    first_name TEXT NOT NULL,
    last_name TEXT NOT NULL,
    date_of_birth TEXT,
    blood_group TEXT,
    medical_info TEXT,
    pickup_authorization TEXT,
    parents JSONB DEFAULT '[]'::jsonb,
    photo_url TEXT,
    status TEXT DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'graduated')),
    batch_id TEXT,
    batch_name TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 3. announcements
CREATE TABLE IF NOT EXISTS public.announcements (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    body TEXT NOT NULL,
    type TEXT,
    pinned BOOLEAN DEFAULT false,
    attachment_url TEXT,
    posted_by TEXT,
    posted_by_name TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 4. events
CREATE TABLE IF NOT EXISTS public.events (
    id TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT,
    date TEXT NOT NULL,
    end_date TEXT,
    time TEXT,
    type TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 5. invoices
CREATE TABLE IF NOT EXISTS public.invoices (
    id TEXT PRIMARY KEY,
    student_id TEXT REFERENCES public.students(id) ON DELETE CASCADE,
    student_name TEXT,
    amount NUMERIC NOT NULL,
    month TEXT,
    fee_month TEXT,
    due_date TEXT NOT NULL,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'overdue', 'waived')),
    paid_at TEXT,
    razorpay_order_id TEXT,
    razorpay_payment_id TEXT,
    payment_link TEXT,
    waiver_status TEXT,
    waived_amount NUMERIC,
    waiver_request_id TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 6. attendance
CREATE TABLE IF NOT EXISTS public.attendance (
    id TEXT PRIMARY KEY,
    student_id TEXT REFERENCES public.students(id) ON DELETE CASCADE,
    student_name TEXT,
    batch_id TEXT,
    date TEXT NOT NULL,
    status TEXT CHECK (status IN ('present', 'absent', 'late', 'half-day', 'holiday')),
    note TEXT,
    marked_by TEXT,
    marked_by_name TEXT,
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 7. activity_posts
CREATE TABLE IF NOT EXISTS public.activity_posts (
    id TEXT PRIMARY KEY,
    student_id TEXT REFERENCES public.students(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    type TEXT CHECK (type IN ('photo', 'video', 'meal', 'nap', 'activity', 'note')),
    media_url TEXT,
    thumbnail_url TEXT,
    caption TEXT,
    meal_details TEXT,
    nap_details TEXT,
    activity_details TEXT,
    posted_by TEXT,
    posted_by_name TEXT,
    approval_status TEXT DEFAULT 'approved',
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 8. chat_messages
CREATE TABLE IF NOT EXISTS public.chat_messages (
    id TEXT PRIMARY KEY,
    student_id TEXT REFERENCES public.students(id) ON DELETE CASCADE,
    text TEXT NOT NULL,
    sender_id TEXT NOT NULL,
    sender_name TEXT,
    sender_role TEXT CHECK (sender_role IN ('teacher', 'parent', 'admin')),
    read_by JSONB DEFAULT '[]'::jsonb,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 9. batches
CREATE TABLE IF NOT EXISTS public.batches (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    age_group TEXT,
    class_teacher_id TEXT,
    class_teacher_name TEXT,
    academic_year TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 10. approvals
CREATE TABLE IF NOT EXISTS public.approvals (
    id TEXT PRIMARY KEY,
    type TEXT,
    content_type TEXT,
    content_id TEXT,
    student_id TEXT,
    requester_id TEXT,
    requester_name TEXT,
    request_note TEXT,
    status TEXT DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
    reviewer_id TEXT,
    reviewer_name TEXT,
    review_note TEXT,
    reviewed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 11. fee_templates
CREATE TABLE IF NOT EXISTS public.fee_templates (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    amount NUMERIC NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 12. school_profile
CREATE TABLE IF NOT EXISTS public.school_profile (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    tagline TEXT,
    logo_url TEXT,
    address TEXT,
    phone TEXT,
    email TEXT,
    academic_year_start TEXT,
    academic_year_end TEXT,
    timezone TEXT,
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 13. leads
CREATE TABLE IF NOT EXISTS public.leads (
    id TEXT PRIMARY KEY,
    child_name TEXT NOT NULL,
    child_dob TEXT,
    parent_name TEXT,
    parent_phone TEXT,
    parent_email TEXT,
    source TEXT,
    status TEXT DEFAULT 'new',
    notes TEXT,
    assigned_to TEXT,
    created_at TIMESTAMPTZ DEFAULT now()
);

-- 14. skills
CREATE TABLE IF NOT EXISTS public.skills (
    id TEXT PRIMARY KEY,
    category TEXT NOT NULL,
    name TEXT NOT NULL,
    description TEXT
);

-- 15. skill_progress
CREATE TABLE IF NOT EXISTS public.skill_progress (
    id TEXT PRIMARY KEY,
    student_id TEXT REFERENCES public.students(id) ON DELETE CASCADE,
    skill_id TEXT REFERENCES public.skills(id) ON DELETE CASCADE,
    level TEXT CHECK (level IN ('introduced', 'practicing', 'mastered')),
    teacher_note TEXT,
    updated_at TIMESTAMPTZ DEFAULT now()
);

-- 16. class_notes
CREATE TABLE IF NOT EXISTS public.class_notes (
    id TEXT PRIMARY KEY,
    type TEXT CHECK (type IN ('homework', 'report')),
    title TEXT NOT NULL,
    content TEXT,
    due_date TEXT,
    attachment_url TEXT,
    attachment_name TEXT,
    posted_by TEXT,
    posted_by_name TEXT,
    approval_status TEXT DEFAULT 'approved',
    created_at TIMESTAMPTZ DEFAULT now()
);

-- Turn on Row Level Security (RLS) for all tables but allow all access for this initial phase
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.students ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.announcements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.activity_posts ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.chat_messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.batches ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.approvals ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.fee_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.school_profile ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skills ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.skill_progress ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.class_notes ENABLE ROW LEVEL SECURITY;

-- Create policies to allow all operations (for demo/dev purposes)
-- NOTE: You should tighten these in production!
CREATE POLICY "Allow all actions" ON public.users FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all actions" ON public.students FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all actions" ON public.announcements FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all actions" ON public.events FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all actions" ON public.invoices FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all actions" ON public.attendance FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all actions" ON public.activity_posts FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all actions" ON public.chat_messages FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all actions" ON public.batches FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all actions" ON public.approvals FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all actions" ON public.fee_templates FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all actions" ON public.school_profile FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all actions" ON public.leads FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all actions" ON public.skills FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all actions" ON public.skill_progress FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY "Allow all actions" ON public.class_notes FOR ALL USING (true) WITH CHECK (true);

-- Enable Replication (Realtime) for all tables
-- This is necessary for Supabase Realtime to work
ALTER PUBLICATION supabase_realtime ADD TABLE 
    public.users,
    public.students,
    public.announcements,
    public.events,
    public.invoices,
    public.attendance,
    public.activity_posts,
    public.chat_messages,
    public.batches,
    public.approvals,
    public.fee_templates,
    public.school_profile,
    public.leads,
    public.skills,
    public.skill_progress,
    public.class_notes;

-- ==========================================
-- STORAGE SETUP (Photos Bucket)
-- ==========================================
-- Create the 'photos' storage bucket for profile pictures and post media
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) 
VALUES (
  'photos', 
  'photos', 
  true, 
  10485760, 
  ARRAY['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'video/mp4']::text[]
)
ON CONFLICT (id) DO NOTHING;

-- Storage policies for the 'photos' bucket
-- These rules allow anyone to view media, but only anyone (for demo) to upload/edit media.
-- In production, you would restrict INSERT/UPDATE/DELETE to authenticated users:
-- auth.role() = 'authenticated'

CREATE POLICY "Allow public read access to photos"
    ON storage.objects FOR SELECT
    USING ( bucket_id = 'photos' );

CREATE POLICY "Allow public uploads to photos"
    ON storage.objects FOR INSERT
    WITH CHECK ( bucket_id = 'photos' );

CREATE POLICY "Allow public updates to photos"
    ON storage.objects FOR UPDATE
    WITH CHECK ( bucket_id = 'photos' );

CREATE POLICY "Allow public deletions from photos"
    ON storage.objects FOR DELETE
    USING ( bucket_id = 'photos' );
