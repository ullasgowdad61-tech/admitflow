-- ============================================================================
-- AdmitFlow — Online Admission Management System (REVA University, 2026–27)
-- 0002_auth_profile_trigger.sql — create a profiles row on every signup
-- ============================================================================
-- Run AFTER 0001_schema.sql (it references public.profiles).
--
-- On every new row in auth.users, this trigger inserts the matching row in
-- public.profiles so the rest of the app (RLS policies, application
-- ownership, role checks) can rely on the profile existing.
--
-- The trigger function is SECURITY DEFINER: it runs with the privileges of
-- its owner (postgres in the Supabase SQL Editor), not the signing-up user,
-- because a brand-new user cannot yet satisfy RLS on public.profiles.
-- New users always start as role 'student'; an admin later promotes a
-- profile to 'officer' or 'admin' (see src/lib/db.ts updateProfileRole).
--
-- FALLBACK: the frontend also upserts the profile after sign-up / sign-in
-- (the profiles_insert_own policy in 0001 allows a user to insert their own
-- row), so if this trigger is ever disabled, profiles are still created.
-- ON CONFLICT (id) DO NOTHING keeps the trigger safe if both paths run.
--
-- No secrets in this file. No demo accounts are created here — demo
-- accounts are created via Supabase Auth (dashboard or sign-up); see the
-- comment block in 0003_seed.sql.
-- ============================================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, full_name, role, phone)
  values (
    new.id,
    new.email,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    'student',
    coalesce(new.raw_user_meta_data ->> 'phone', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ============================================================================
-- End of 0002_auth_profile_trigger.sql — next: 0003_seed.sql
-- ============================================================================
