-- ============================================================================
-- AdmitFlow — Online Admission Management System (REVA University, 2026–27)
-- 0003_seed.sql — programme catalogue + app settings
-- ============================================================================
-- Run AFTER 0001_schema.sql and 0002_auth_profile_trigger.sql.
-- Re-runnable: every insert uses ON CONFLICT ... DO UPDATE, so running the
-- file again refreshes the values instead of failing on duplicates.
--
-- OPEN VERIFICATION ITEM (2026-12-10):
-- The 8 programmes below have a combined intake of
--   240 + 120 + 180 + 120 + 160 + 36 + 120 + 120 = 1,096 seats,
-- while the old portal headline said 1,240. The seed uses the
-- per-programme numbers; confirm the intake with the university before
-- publishing any headline total.
--
-- DEMO ACCOUNTS — READ THIS BEFORE SETUP:
-- Demo accounts CANNOT be created by SQL alone. Supabase Auth users live in
-- auth.users with a password hash that only Auth can create, so create the
-- three demo accounts via the Supabase Dashboard (Authentication > Users >
-- Add user) or via the app's own sign-up page, then set their role in
-- public.profiles (the trigger in 0002 creates each profile as 'student'
-- by default — update the role afterwards):
--   * student@admitflow.demo  -> role 'student'
--   * officer@admitflow.demo  -> role 'officer'
--   * admin@admitflow.demo    -> role 'admin'
--   Example (run after the account exists, replacing <user-uuid>):
--     update public.profiles set role = 'officer'
--       where email = 'officer@admitflow.demo';
-- Passwords must be chosen by the person setting up the project and must
-- NEVER be written in this file, committed to git, or shared in chat.
-- For a local demo, any password the setup person chooses works; the
-- accounts above are .demo addresses and are not real mailboxes.
--
-- No secrets in this file. No caste-related content anywhere.
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 8 programmes — REVA University, Admissions 2026–27.
-- Fees are annual tuition in INR; seats_filled is the count at seed time.
-- ---------------------------------------------------------------------------
insert into public.admission_programs
  (code, name, level, duration, eligibility, min_percentage, seats, seats_filled, fees, deadline, description, active)
values
  (
    'BTECH-CSE',
    'B.Tech — Computer Science & Engineering',
    'UG', '4 years',
    'Class 12 with PCM, min 60%',
    60, 240, 218, 163500, '31 Jul 2026',
    'Core computer science — programming, data structures, operating systems, databases, networks and software engineering, with industry internships.',
    true
  ),
  (
    'BTECH-AIML',
    'B.Tech — AI & Machine Learning',
    'UG', '4 years',
    'Class 12 with PCM, min 60%',
    60, 120, 104, 163500, '31 Jul 2026',
    'Artificial intelligence and machine learning — Python, statistics, neural networks, NLP and computer vision, with hands-on labs and projects.',
    true
  ),
  (
    'BTECH-ECE',
    'B.Tech — Electronics & Communication',
    'UG', '4 years',
    'Class 12 with PCM, min 55%',
    55, 180, 121, 163500, '31 Jul 2026',
    'Electronics, embedded systems, communication networks and signal processing, with VLSI and IoT laboratory work.',
    true
  ),
  (
    'BTECH-MECH',
    'B.Tech — Mechanical Engineering',
    'UG', '4 years',
    'Class 12 with PCM, min 50%',
    50, 120, 64, 163500, '31 Jul 2026',
    'Design, manufacturing, thermal sciences and robotics, with workshop practice and CAD/CAM laboratories.',
    true
  ),
  (
    'BCA',
    'BCA — Computer Applications',
    'UG', '3 years',
    'Class 12, any stream, min 50%',
    50, 160, 98, 80000, '31 Jul 2026',
    'Computer applications — programming, web development, databases and mobile apps for students from any stream.',
    true
  ),
  (
    'MTECH-CS',
    'M.Tech — Computer Science',
    'PG', '2 years',
    'B.E./B.Tech, min 55% + GATE preferred',
    55, 36, 19, 106000, '31 Jul 2026',
    'Advanced computer science — algorithms, distributed systems, cloud computing and research, with GATE-qualified candidates preferred.',
    true
  ),
  (
    'MBA',
    'MBA — Business Administration',
    'PG', '2 years',
    'Any degree, min 50% + CAT/MAT',
    50, 120, 77, 205000, '31 Jul 2026',
    'Management — finance, marketing, HR and operations, with case studies, internships and industry mentoring.',
    true
  ),
  (
    'DIP-CS',
    'Diploma — Computer Science',
    'Diploma', '3 years',
    'Class 10, min 45%',
    45, 120, 52, 46500, '31 Jul 2026',
    'Diploma in computer science after Class 10 — programming fundamentals, hardware basics and practical lab work.',
    true
  )
on conflict (code) do update set
  name = excluded.name,
  level = excluded.level,
  duration = excluded.duration,
  eligibility = excluded.eligibility,
  min_percentage = excluded.min_percentage,
  seats = excluded.seats,
  seats_filled = excluded.seats_filled,
  fees = excluded.fees,
  deadline = excluded.deadline,
  description = excluded.description,
  active = excluded.active,
  updated_at = now();

-- ---------------------------------------------------------------------------
-- App settings.
-- application_fee is a flat ₹500 for all applicants; admissions_year uses
-- an en dash (2026–27) as shown across the portal.
-- ---------------------------------------------------------------------------
insert into public.app_settings (key, value)
values
  ('application_fee', '500'),
  ('admissions_year', '2026–27'),
  ('round1_deadline', '31 Jul 2026')
on conflict (key) do update set
  value = excluded.value,
  updated_at = now();

-- ============================================================================
-- End of 0003_seed.sql
-- ============================================================================
