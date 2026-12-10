-- ============================================================================
-- AdmitFlow — Online Admission Management System (REVA University, 2026–27)
-- 0001_schema.sql — core schema: tables, indexes, RLS, storage, public RPC
-- ============================================================================
-- HOW TO APPLY
--   Run the files in order in the Supabase SQL Editor (or `supabase db push`):
--     1. supabase/0001_schema.sql        (this file)
--     2. supabase/0002_auth_profile_trigger.sql
--     3. supabase/0003_seed.sql
--   The scripts are idempotent where possible (IF NOT EXISTS / ON CONFLICT /
--   DROP POLICY IF EXISTS), so re-running them is safe.
--
-- NOTES
--   * No secrets in this file. The only credentials the app needs are the
--     public Supabase project URL and anon key, supplied to the frontend
--     through .env (see .env.example). Never commit a service-role key.
--   * gen_random_uuid() is built into PostgreSQL 13+ (Supabase runs a
--     modern PostgreSQL), so no extension is required. The pgcrypto
--     extension is still created below as a harmless fallback for older
--     self-hosted databases.
--   * No caste-related content anywhere in this schema.
-- ============================================================================

create extension if not exists "pgcrypto";

-- NOTE: the is_admin() helper is defined AFTER the tables (just before the
-- ROW LEVEL SECURITY section below). It reads public.profiles, so defining
-- it before the profiles table exists fails with "relation public.profiles
-- does not exist" (ERROR 42P01) when the file is run top to bottom.

-- ---------------------------------------------------------------------------
-- Helper: keep updated_at fresh on UPDATE.
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ============================================================================
-- TABLES
-- ============================================================================

-- ---------------------------------------------------------------------------
-- profiles — one row per authenticated user; id is the Supabase Auth user id.
-- Created by the trigger in 0002_auth_profile_trigger.sql on signup; the
-- frontend also upserts the profile as a fallback (see 0002).
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text unique not null,
  full_name text not null,
  role text not null check (role in ('student', 'officer', 'admin')) default 'student',
  phone text default '',
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- admission_programs — the public programme catalogue.
-- ---------------------------------------------------------------------------
create table if not exists public.admission_programs (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  name text not null,
  level text check (level in ('UG', 'PG', 'Diploma')),
  duration text,
  eligibility text,
  min_percentage int,
  seats int,
  seats_filled int default 0,
  fees int,
  deadline text,
  description text,
  active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- applications — one row per student application.
-- ---------------------------------------------------------------------------
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  application_number text unique not null,
  student_id uuid references profiles (id),
  student_name text,
  student_email text,
  program_id uuid references admission_programs (id),
  program_name text default '',
  status text check (status in ('draft', 'submitted', 'under_review', 'documents_required', 'resubmitted', 'verified', 'approved', 'rejected')) default 'draft',
  personal jsonb default '{}',
  academic jsonb default '{}',
  fee_paid boolean default false,
  submitted_at timestamptz,
  remarks text default '',
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- application_documents — one row per uploaded document.
-- The file itself lives in the private "documents" storage bucket;
-- storage_path is the object path inside that bucket.
-- ---------------------------------------------------------------------------
create table if not exists public.application_documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid references applications (id) on delete cascade,
  type text check (type in ('photo', 'signature', 'id_proof', 'marks_card', 'transfer_certificate', 'other')),
  file_name text,
  storage_path text,
  status text check (status in ('pending', 'verified', 'rejected')) default 'pending',
  remarks text default '',
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- application_status_history — audit trail of every status change.
-- ---------------------------------------------------------------------------
create table if not exists public.application_status_history (
  id uuid primary key default gen_random_uuid(),
  application_id uuid references applications (id) on delete cascade,
  from_status text,
  to_status text not null,
  changed_by uuid references profiles (id),
  changed_by_name text default '',
  note text default '',
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- notifications — in-app notifications for a user.
-- ---------------------------------------------------------------------------
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles (id),
  title text,
  body text,
  link text default '',
  read boolean default false,
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- admission_audit_logs — admin-visible audit log of staff/student actions.
-- ---------------------------------------------------------------------------
create table if not exists public.admission_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles (id),
  actor_name text default '',
  action text,
  entity text,
  entity_id uuid,
  details jsonb default '{}',
  created_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- officer_assignments — which officer owns which application.
-- ---------------------------------------------------------------------------
create table if not exists public.officer_assignments (
  id uuid primary key default gen_random_uuid(),
  officer_id uuid references profiles (id),
  officer_name text default '',
  application_id uuid references applications (id) on delete cascade,
  application_number text,
  assigned_at timestamptz default now()
);

-- ---------------------------------------------------------------------------
-- app_settings — small key/value settings (application fee, intake year, ...).
-- ---------------------------------------------------------------------------
create table if not exists public.app_settings (
  key text primary key,
  value text,
  updated_at timestamptz default now()
);

-- ============================================================================
-- UPDATED_AT TRIGGERS
-- ============================================================================
drop trigger if exists trg_admission_programs_updated_at on public.admission_programs;
create trigger trg_admission_programs_updated_at
  before update on public.admission_programs
  for each row execute function public.set_updated_at();

drop trigger if exists trg_applications_updated_at on public.applications;
create trigger trg_applications_updated_at
  before update on public.applications
  for each row execute function public.set_updated_at();

drop trigger if exists trg_app_settings_updated_at on public.app_settings;
create trigger trg_app_settings_updated_at
  before update on public.app_settings
  for each row execute function public.set_updated_at();

-- ============================================================================
-- INDEXES
-- ============================================================================
create index if not exists idx_applications_student_id
  on public.applications (student_id);
create index if not exists idx_applications_status
  on public.applications (status);
create index if not exists idx_applications_application_number
  on public.applications (application_number);
create index if not exists idx_application_documents_application_id
  on public.application_documents (application_id);
create index if not exists idx_application_status_history_application_id
  on public.application_status_history (application_id);
create index if not exists idx_notifications_user_id_read
  on public.notifications (user_id, read);
create index if not exists idx_admission_audit_logs_created_at
  on public.admission_audit_logs (created_at);
create index if not exists idx_officer_assignments_officer_id
  on public.officer_assignments (officer_id);
create index if not exists idx_officer_assignments_application_id
  on public.officer_assignments (application_id);

-- ---------------------------------------------------------------------------
-- Helper: is the current user an admin?
-- SECURITY DEFINER so it bypasses RLS on profiles (otherwise checking the
-- role would recurse through the profiles policies themselves). The function
-- only answers a yes/no question about the caller's own row; it never
-- returns profile data.
-- Defined here (after the tables) because it reads public.profiles.
-- ---------------------------------------------------------------------------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.profiles
    where id = auth.uid()
      and role = 'admin'
  );
$$;

-- ============================================================================
-- ROW LEVEL SECURITY — enabled on EVERY table.
-- The frontend (src/lib/db.ts) calls Supabase with the signed-in user's JWT,
-- so RLS is the real access control; the anon key alone grants nothing
-- beyond what these policies allow.
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.admission_programs enable row level security;
alter table public.applications enable row level security;
alter table public.application_documents enable row level security;
alter table public.application_status_history enable row level security;
alter table public.notifications enable row level security;
alter table public.admission_audit_logs enable row level security;
alter table public.officer_assignments enable row level security;
alter table public.app_settings enable row level security;

-- ---------------------------------------------------------------------------
-- profiles
-- ---------------------------------------------------------------------------
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (auth.uid() = id);

drop policy if exists "profiles_select_admin" on public.profiles;
create policy "profiles_select_admin" on public.profiles
  for select to authenticated
  using (public.is_admin());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Anyone can insert their own row on signup (the 0002 trigger normally does
-- this; the policy also allows the frontend upsert fallback).
drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check (auth.uid() = id);

-- ---------------------------------------------------------------------------
-- admission_programs — public catalogue; writes are admin-only.
-- ---------------------------------------------------------------------------
drop policy if exists "programs_select_active_public" on public.admission_programs;
create policy "programs_select_active_public" on public.admission_programs
  for select to anon, authenticated
  using (active = true);

drop policy if exists "programs_select_admin" on public.admission_programs;
create policy "programs_select_admin" on public.admission_programs
  for select to authenticated
  using (public.is_admin());

drop policy if exists "programs_insert_admin" on public.admission_programs;
create policy "programs_insert_admin" on public.admission_programs
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists "programs_update_admin" on public.admission_programs;
create policy "programs_update_admin" on public.admission_programs
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

drop policy if exists "programs_delete_admin" on public.admission_programs;
create policy "programs_delete_admin" on public.admission_programs
  for delete to authenticated
  using (public.is_admin());

-- ---------------------------------------------------------------------------
-- applications
-- ---------------------------------------------------------------------------
drop policy if exists "applications_select_own" on public.applications;
create policy "applications_select_own" on public.applications
  for select to authenticated
  using (student_id = auth.uid());

drop policy if exists "applications_select_assigned_officer" on public.applications;
create policy "applications_select_assigned_officer" on public.applications
  for select to authenticated
  using (
    exists (
      select 1 from public.officer_assignments oa
      where oa.officer_id = auth.uid()
        and oa.application_id = applications.id
    )
  );

drop policy if exists "applications_select_admin" on public.applications;
create policy "applications_select_admin" on public.applications
  for select to authenticated
  using (public.is_admin());

drop policy if exists "applications_insert_own" on public.applications;
create policy "applications_insert_own" on public.applications
  for insert to authenticated
  with check (student_id = auth.uid());

drop policy if exists "applications_update_own" on public.applications;
create policy "applications_update_own" on public.applications
  for update to authenticated
  using (student_id = auth.uid())
  with check (student_id = auth.uid());

-- Officers may update status / remarks on applications assigned to them.
-- (Postgres RLS cannot restrict this policy to specific columns; the app
-- only ever sends status/remarks in officer updates — see src/lib/db.ts
-- changeApplicationStatus — and every change is written to
-- application_status_history and admission_audit_logs.)
drop policy if exists "applications_update_assigned_officer" on public.applications;
create policy "applications_update_assigned_officer" on public.applications
  for update to authenticated
  using (
    exists (
      select 1 from public.officer_assignments oa
      where oa.officer_id = auth.uid()
        and oa.application_id = applications.id
    )
  )
  with check (
    exists (
      select 1 from public.officer_assignments oa
      where oa.officer_id = auth.uid()
        and oa.application_id = applications.id
    )
  );

drop policy if exists "applications_all_admin" on public.applications;
create policy "applications_all_admin" on public.applications
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- application_documents
-- A student reaches a document through the application it belongs to;
-- an officer through an application assigned to them.
-- ---------------------------------------------------------------------------
drop policy if exists "documents_select_own_application" on public.application_documents;
create policy "documents_select_own_application" on public.application_documents
  for select to authenticated
  using (
    exists (
      select 1 from public.applications a
      where a.id = application_documents.application_id
        and a.student_id = auth.uid()
    )
  );

drop policy if exists "documents_select_assigned_officer" on public.application_documents;
create policy "documents_select_assigned_officer" on public.application_documents
  for select to authenticated
  using (
    exists (
      select 1
      from public.applications a
      join public.officer_assignments oa on oa.application_id = a.id
      where a.id = application_documents.application_id
        and oa.officer_id = auth.uid()
    )
  );

drop policy if exists "documents_select_admin" on public.application_documents;
create policy "documents_select_admin" on public.application_documents
  for select to authenticated
  using (public.is_admin());

drop policy if exists "documents_insert_own_application" on public.application_documents;
create policy "documents_insert_own_application" on public.application_documents
  for insert to authenticated
  with check (
    exists (
      select 1 from public.applications a
      where a.id = application_documents.application_id
        and a.student_id = auth.uid()
    )
  );

drop policy if exists "documents_update_assigned_officer" on public.application_documents;
create policy "documents_update_assigned_officer" on public.application_documents
  for update to authenticated
  using (
    exists (
      select 1
      from public.applications a
      join public.officer_assignments oa on oa.application_id = a.id
      where a.id = application_documents.application_id
        and oa.officer_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1
      from public.applications a
      join public.officer_assignments oa on oa.application_id = a.id
      where a.id = application_documents.application_id
        and oa.officer_id = auth.uid()
    )
  );

drop policy if exists "documents_all_admin" on public.application_documents;
create policy "documents_all_admin" on public.application_documents
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- application_status_history
-- Students read history of their own applications; officers of applications
-- assigned to them; admins read all. Rows are inserted by the app whenever
-- a status changes (src/lib/db.ts), always with changed_by = the acting user.
-- ---------------------------------------------------------------------------
drop policy if exists "history_select_own_application" on public.application_status_history;
create policy "history_select_own_application" on public.application_status_history
  for select to authenticated
  using (
    exists (
      select 1 from public.applications a
      where a.id = application_status_history.application_id
        and a.student_id = auth.uid()
    )
  );

drop policy if exists "history_select_assigned_officer" on public.application_status_history;
create policy "history_select_assigned_officer" on public.application_status_history
  for select to authenticated
  using (
    exists (
      select 1
      from public.applications a
      join public.officer_assignments oa on oa.application_id = a.id
      where a.id = application_status_history.application_id
        and oa.officer_id = auth.uid()
    )
  );

drop policy if exists "history_select_admin" on public.application_status_history;
create policy "history_select_admin" on public.application_status_history
  for select to authenticated
  using (public.is_admin());

drop policy if exists "history_insert_involved" on public.application_status_history;
create policy "history_insert_involved" on public.application_status_history
  for insert to authenticated
  with check (changed_by = auth.uid() or public.is_admin());

-- ---------------------------------------------------------------------------
-- notifications
-- Students read their own notifications. Rows are inserted by the app on
-- submit / status change / document verification, addressed to the student
-- (user_id = the recipient, not the actor), so INSERT is allowed for any
-- authenticated caller; the app is the only writer in practice.
-- ---------------------------------------------------------------------------
drop policy if exists "notifications_select_own" on public.notifications;
create policy "notifications_select_own" on public.notifications
  for select to authenticated
  using (user_id = auth.uid());

drop policy if exists "notifications_select_admin" on public.notifications;
create policy "notifications_select_admin" on public.notifications
  for select to authenticated
  using (public.is_admin());

drop policy if exists "notifications_insert_authenticated" on public.notifications;
create policy "notifications_insert_authenticated" on public.notifications
  for insert to authenticated
  with check (auth.uid() is not null);

drop policy if exists "notifications_update_own" on public.notifications;
create policy "notifications_update_own" on public.notifications
  for update to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- admission_audit_logs — admins read all; authenticated users may insert
-- their own actions (actor_id must be themselves).
-- ---------------------------------------------------------------------------
drop policy if exists "audit_select_admin" on public.admission_audit_logs;
create policy "audit_select_admin" on public.admission_audit_logs
  for select to authenticated
  using (public.is_admin());

drop policy if exists "audit_insert_own_action" on public.admission_audit_logs;
create policy "audit_insert_own_action" on public.admission_audit_logs
  for insert to authenticated
  with check (actor_id = auth.uid());

-- ---------------------------------------------------------------------------
-- officer_assignments — officers read their own; admins have full access.
-- ---------------------------------------------------------------------------
drop policy if exists "assignments_select_own" on public.officer_assignments;
create policy "assignments_select_own" on public.officer_assignments
  for select to authenticated
  using (officer_id = auth.uid());

drop policy if exists "assignments_all_admin" on public.officer_assignments;
create policy "assignments_all_admin" on public.officer_assignments
  for all to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ---------------------------------------------------------------------------
-- app_settings — any signed-in user may read; only admins may write.
-- ---------------------------------------------------------------------------
drop policy if exists "settings_select_authenticated" on public.app_settings;
create policy "settings_select_authenticated" on public.app_settings
  for select to authenticated
  using (true);

drop policy if exists "settings_insert_admin" on public.app_settings;
create policy "settings_insert_admin" on public.app_settings
  for insert to authenticated
  with check (public.is_admin());

drop policy if exists "settings_update_admin" on public.app_settings;
create policy "settings_update_admin" on public.app_settings
  for update to authenticated
  using (public.is_admin())
  with check (public.is_admin());

-- ============================================================================
-- PRIVATE STORAGE BUCKET "documents"
-- ============================================================================
-- Storage policies can ONLY check auth.uid() against the object path — they
-- cannot join the applications table. So the bucket enforces a path rule:
-- every object must live under the owning student's own folder,
--   <student-uuid>/...
-- and the first path segment must equal the caller's auth.uid().
--
-- *** PATH RULE THE FRONTEND MUST FOLLOW ***
-- Uploads must use the path "<student-uuid>/<application-id>/<type>-<ts>-<file>".
-- Verified 2026-12-10: src/lib/db.ts uploadDocumentFile already follows
-- this rule — both callers pass the signed-in user's id (auth.uid()) as
-- the first path segment, so uploads pass the policy below.
--
-- Officers/admins and document review:
-- storage RLS cannot check "is this officer assigned to this application",
-- so officers do NOT get direct storage SELECT here. Instead the app
-- generates time-limited signed URLs server-side (or via an admin/service
-- context) for the officer reviewing an assigned application. Admins get
-- full access through the policies below.
-- ============================================================================
insert into storage.buckets (id, name, public)
values ('documents', 'documents', false)
on conflict (id) do nothing;

-- SELECT: the owner (first path segment = own uid) or an admin.
drop policy if exists "documents_storage_select_owner_or_admin" on storage.objects;
create policy "documents_storage_select_owner_or_admin" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'documents'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

-- INSERT: only into your own uid folder.
drop policy if exists "documents_storage_insert_owner" on storage.objects;
create policy "documents_storage_insert_owner" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'documents'
    and (storage.foldername(name))[1] = auth.uid()::text
  );

-- UPDATE: owner or admin.
drop policy if exists "documents_storage_update_owner_or_admin" on storage.objects;
create policy "documents_storage_update_owner_or_admin" on storage.objects
  for update to authenticated
  using (
    bucket_id = 'documents'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  )
  with check (
    bucket_id = 'documents'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

-- DELETE: owner or admin.
drop policy if exists "documents_storage_delete_owner_or_admin" on storage.objects;
create policy "documents_storage_delete_owner_or_admin" on storage.objects
  for delete to authenticated
  using (
    bucket_id = 'documents'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );

-- ============================================================================
-- RPC: get_application_status(p_number text)
-- Public status lookup by application number. SECURITY DEFINER so it can run
-- for anonymous visitors, but it returns ONLY these four columns — no name,
-- email, personal or academic data ever leaves the database through it.
-- The frontend (src/lib/db.ts lookupApplicationByNumber) calls it with the
-- number already trimmed and upper-cased; the function normalises again so
-- direct callers get the same behaviour.
-- ============================================================================
create or replace function public.get_application_status(p_number text)
returns table (
  application_number text,
  program_name text,
  status text,
  updated_at timestamptz
)
language sql
stable
security definer
set search_path = public
as $$
  select a.application_number, a.program_name, a.status, a.updated_at
  from public.applications a
  where a.application_number = upper(trim(p_number));
$$;

-- Anonymous + signed-in users may call the lookup; the function itself
-- decides what is returned (four columns only, see above).
grant execute on function public.get_application_status(text) to anon, authenticated;

-- ============================================================================
-- TABLE PRIVILEGES (GRANTS) — REQUIRED, DO NOT SKIP
-- ============================================================================
-- RLS policies alone do NOT grant access: PostgreSQL checks the base table
-- privilege FIRST, and only then evaluates the RLS policies. Without the
-- grants below, every query fails with "42501: permission denied for table
-- ..." and the app cannot read its own tables — even the signed-in user's
-- own profile row (this was found live on 2026-12-10: demo logins worked
-- but every dashboard showed role "unknown" because the profile query was
-- denied at the privilege level, before RLS was even consulted).
--
-- The RLS policies above remain the real access control: the grants only
-- let a role reach the table, and each policy then decides which rows that
-- role may see or change. Signed-in users get full table privileges and
-- the policies narrow them down (own rows only, admin-only writes, etc.).
-- Anonymous visitors get read-only access to the public catalogue and
-- public settings only; everything else requires signing in.
-- ============================================================================
grant usage on schema public to anon, authenticated;

grant select, insert, update, delete
  on all tables in schema public
  to authenticated;

grant select on public.admission_programs to anon;
grant select on public.app_settings to anon;

-- ============================================================================
-- End of 0001_schema.sql — next: 0002_auth_profile_trigger.sql
-- ============================================================================
