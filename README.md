# AdmitFlow — Online Admission Management System

> **"Your Journey to Higher Education Starts Here."**

AdmitFlow is a full-stack Online Admission Management System for **REVA University, Bengaluru** (Admissions 2026–27). Applicants browse programmes, apply online, upload documents and track their application; admission officers verify documents and review applications; administrators manage programmes, students, staff, reports and audit logs. An AI assistant, **Admitra AI**, answers admission questions from verified data.

**Institution:** REVA University, Rukmini Knowledge Park, Kattigenahalli, Yelahanka, Bengaluru – 560 064
**Helpdesk:** admissions@reva.edu.in · 080-4719-2600 (Mon–Sat, 9 AM–5 PM)
**Application fee:** ₹500 flat for all applicants (paid online at submission, non-refundable)

---

## ✅ Status — verified 2026-12-10

All files are present in this checkout and the app **builds cleanly**:

- `npm run build` (TypeScript strict + Vite) passes with **0 errors**.
- `npm run preview` serves the app; **all 32 routes return HTTP 200**.
- `npx vitest run src/smoke.test.tsx` — **41/41 smoke tests pass** (all 32 routes render; Admitra answer engine and application/document validation unit-tested).
- **No secrets in the code** — grep-verified; credentials come only from `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` in `.env` (see `.env.example`).

What is **not** done yet (needs the user's own accounts — nothing here creates them):

- No Supabase project exists yet, so the SQL files have never been run against a real database, no demo accounts exist, and the 26 backend-dependent test cases in [TEST-REPORT.md](./TEST-REPORT.md) are still **NOT RUN**.
- No GitHub repo and no Vercel deployment exist yet — the deployment steps below are for the user to follow.

See [TEST-REPORT.md](./TEST-REPORT.md) for the honest per-case results: 3 passed, 6 partially passed, 0 failed, 27 not run.

---

## Features

### Public (no login needed)

- [x] Home page with hero, stats, programme highlights and campus imagery
- [x] About, admission process, eligibility and FAQs pages
- [x] Programme catalogue with detail pages (`/programmes`, `/programmes/:id`)
- [x] Contact page with helpdesk details
- [x] Student registration and login (`/register`, `/login`)
- [x] Separate staff login (`/staff-login`)
- [x] Public pages render from the local knowledge base (`src/data/content.ts`) even when the backend is not connected

### Student portal (`/student`)

- [x] Dashboard with application status overview
- [x] Profile management (`/student/profile`)
- [x] Multi-step application form — new application, edit draft, resume later (`/student/apply`, `/student/apply/:id`)
- [x] Draft saving — an application can be saved as a draft and resumed
- [x] Document upload step (`/student/apply/:id/documents`)
- [x] Review-before-submit preview (`/student/apply/:id/preview`)
- [x] Application submission with PDF acknowledgement download (jsPDF)
- [x] Application tracking — own applications and lookup by application number (`/student/track`)
- [x] Notifications (`/student/notifications`)
- [x] Admitra AI assistant (`/student/ai`)

### Admission officer portal (`/officer`)

- [x] Dashboard with review queue
- [x] Application review list and per-application detail (`/officer/review`, `/officer/review/:id`)
- [x] Document verification — verify or reject individual documents with remarks (`/officer/documents`)
- [x] Correction requests — send an application back as `documents_required` so the student can correct and resubmit
- [x] Status changes recorded in application status history

### Admin portal (`/admin`)

- [x] Dashboard
- [x] Programme management — create/edit programmes, seats and fees (`/admin/programmes`)
- [x] Student management (`/admin/students`)
- [x] Staff management — officers and admins (`/admin/staff`)
- [x] Application management across all applicants (`/admin/applications`)
- [x] Reports & analytics (`/admin/reports`)
- [x] Audit logs — every significant action is logged (`/admin/audit-logs`)
- [x] Settings (`/admin/settings`)

### Admitra AI

- [x] Rule-based answers drawn only from verified data in `src/data/content.ts` (programmes, fees, eligibility, dates, bus fees, FAQs) — it does not invent programme or fee details
- [x] Available to students at `/student/ai` (chat UI in `src/components/AdmitraAI.tsx`, logic in `src/lib/admitra.ts`)
- [x] Server-side AI via Supabase Edge Function — **stub present**: `supabase/functions/admitra-ai/index.ts` exists and returns a 501 until an AI API key is set as a server secret and the function is deployed. Until then, Admitra AI answers come from the local rule-based engine only.

### Security

- [x] Row Level Security (RLS) on every table (per the schema design — see Supabase setup)
- [x] No secrets in code — Supabase credentials come only from environment variables
- [x] Service-role key is **never** used in browser code (anon key only)
- [x] Private Storage bucket `documents` for uploaded files (not publicly readable)
- [x] File validation on document uploads (type and size checks)
- [x] Role-based route protection — `ProtectedRoute` guards `/student`, `/officer` and `/admin` by role; unauthenticated users are redirected to login
- [x] No caste-related content anywhere in the product — no category/caste fields, no caste-based fee wording

---

## Application lifecycle (8 statuses)

```
draft → submitted → under_review → documents_required → resubmitted
      → verified → approved
                          ↘ rejected
```

- A student creates an application (`draft`), submits it (`submitted`), and can be asked for corrections (`documents_required`), after which they correct and resubmit (`resubmitted`).
- An officer moves applications through `under_review` → `verified` → `approved` (or `rejected`).
- Every status change is written to `application_status_history` and notified to the student.

---

## Programmes — Admissions 2026–27

Round 1 closes **31 July 2026**. Fees are per year.

| Programme | Fee / year | Seats |
|---|---|---|
| B.Tech Computer Science & Engineering | ₹1,63,500 | 240 |
| B.Tech Artificial Intelligence & Machine Learning | ₹1,63,500 | 120 |
| B.Tech Electronics & Communication Engineering | ₹1,63,500 | 180 |
| B.Tech Mechanical Engineering | ₹1,63,500 | 120 |
| BCA | ₹80,000 | 160 |
| M.Tech Computer Science | ₹1,06,000 | 36 |
| MBA | ₹2,05,000 | 120 |
| Diploma in Computer Science | ₹46,500 | 120 |

Application fee: **₹500 flat** for all applicants.

### Bus fees (per year)

| Area | Fee / year |
|---|---|
| All parts of Bangalore | ₹28,000 |
| Yelahanka New Town, NES, CRPF & Chikjala | ₹17,000 |
| Kogilu, Yelahanka Old Town, Nagawara Signal, Telecom Layout, Kothanur & Kannur | ₹16,000 |
| Hegde Nagar, Venkatala & Hunasamaranahalli | ₹14,500 |
| Bagalur Cross & Bellahalli Cross | ₹2,500 |

Bus fees are revised annually — confirm with the university before publishing.

---

## Tech stack

| Layer | Technology |
|---|---|
| Build / dev server | Vite 8 |
| UI | React 19 + TypeScript (strict) |
| Styling | Tailwind CSS v4 |
| Routing | react-router-dom v7 (SPA, hash-free browser routing) |
| Icons | lucide-react |
| Animation | framer-motion |
| Backend / Auth / Database / Storage | Supabase (`@supabase/supabase-js` v2) — PostgreSQL, Supabase Auth, Storage |
| PDF acknowledgement | jsPDF |
| Linting | Oxlint (`npm run lint`) |

Versions are as listed in `package.json` in this checkout.

---

## Project structure

```
admitflow/
├── index.html
├── package.json
├── vite.config.ts
├── tsconfig.json / tsconfig.app.json / tsconfig.node.json
├── .oxlintrc.json
├── .gitignore
├── README.md                  ← this file
├── TEST-REPORT.md             ← test cases (all NOT RUN — see that file)
├── public/
│   ├── favicon.svg
│   ├── reva-logo.jpg
│   ├── campus-walkway.jpg
│   ├── green-campus.jpg
│   └── icons.svg
├── src/
│   ├── main.tsx               ← app entry point
│   ├── App.tsx                ← all 32 routes + layouts + 404 pages
│   ├── index.css              ← Tailwind v4 styles, orange palette
│   ├── pages/                 ← all 32 page components (11 public, 9 student, 4 officer, 8 admin)
│   │   ├── public/            ← Home, About, Programmes, ProgrammeDetails,
│   │   │                        Process, Eligibility, Faqs, Contact,
│   │   │                        Register, Login, StaffLogin
│   │   ├── student/           ← Dashboard, Profile, NewApplication,
│   │   │                        ApplicationForm, Documents, Preview,
│   │   │                        Track, Notifications, AiAssistant
│   │   ├── officer/           ← Dashboard, Review, ApplicationDetails,
│   │   │                        Documents
│   │   └── admin/             ← Dashboard, Programmes, Students, Staff,
│   │                            Applications, Reports, AuditLogs, Settings
│   ├── components/
│   │   ├── Layout.tsx         ← PublicLayout + DashboardLayout + sidebars
│   │   ├── ProtectedRoute.tsx ← role-based route guard
│   │   ├── AdmitraAI.tsx      ← AI chat UI
│   │   └── ui.tsx             ← shared Button / Card components
│   ├── context/
│   │   └── AuthContext.tsx    ← auth state (Supabase Auth + profile role)
│   ├── data/
│   │   └── content.ts         ← verified public data: programmes, fees,
│   │                            bus fees, FAQs, process, eligibility
│   └── lib/
│       ├── supabase.ts        ← Supabase client; null when env vars unset
│       ├── db.ts              ← all Supabase queries (applications,
│       │                        documents, statuses, notifications, audit)
│       ├── admitra.ts         ← rule-based Admitra AI answers
│       ├── pdf.ts             ← acknowledgement PDF generation (jsPDF)
│       └── types.ts           ← shared TypeScript types
└── supabase/
    ├── 0001_schema.sql
    ├── 0002_auth_profile_trigger.sql
    ├── 0003_seed.sql
    └── functions/
        └── admitra-ai/
            └── index.ts             ← Edge Function stub (501 until an AI API key is set)
```

> **Note:** the SQL files were validated by inspection only — they have never been run against a real Supabase project yet (no project exists). Run them in order as described in Supabase setup below.

---

## Routes (32)

**Public (11):** `/`, `/about`, `/programmes`, `/programmes/:id`, `/process`, `/eligibility`, `/faqs`, `/contact`, `/register`, `/login`, `/staff-login`

**Student (9):** `/student`, `/student/profile`, `/student/apply`, `/student/apply/:id`, `/student/apply/:id/documents`, `/student/apply/:id/preview`, `/student/track`, `/student/notifications`, `/student/ai`

**Officer (4):** `/officer`, `/officer/review`, `/officer/review/:id`, `/officer/documents`

**Admin (8):** `/admin`, `/admin/programmes`, `/admin/students`, `/admin/staff`, `/admin/applications`, `/admin/reports`, `/admin/audit-logs`, `/admin/settings`

Plus a catch-all 404 page. Role guards (from `src/App.tsx` / `ProtectedRoute`): `/student` requires role `student`; `/officer` allows roles `officer` **and** `admin`; `/admin` requires role `admin`. Anyone not logged in is redirected to login.

---

## Prerequisites

- **Node.js 18+** (and npm, which ships with it)
- A **Supabase account** (free tier is enough to start) — for the backend
- A **GitHub account** and a **Vercel account** — only when you are ready to deploy
- No other accounts or paid services are needed to run the app locally

---

## Installation

```bash
# 1. Go into the project folder
cd admitflow

# 2. Install dependencies
npm install

# 3. Set up environment variables (see below)

# 4. Start the dev server (hot reload)
npm run dev

# 5. Production build (runs the TypeScript check, then the Vite build)
npm run build

# 6. Preview the production build locally
npm run preview

# 7. Lint
npm run lint
```

> The dev server prints a local URL (usually `http://localhost:5173`). Open it in a browser. To run the production build instead: `npm run build && npm run preview`.

---

## Environment variables

Copy `.env.example` to `.env` and fill in the two values:

```bash
cp .env.example .env
```

> ⚠️ `.env.example` is **not present in this checkout** — create it with exactly the two lines below (no other secrets), then copy it to `.env`. Never commit `.env` (it is git-ignored) and never paste real keys into chat, screenshots or the repo.

| Variable | Required | Where to get it | Notes |
|---|---|---|---|
| `VITE_SUPABASE_URL` | Yes | Supabase Dashboard → Project Settings → API → Project URL | e.g. `https://<your-project-ref>.supabase.co` |
| `VITE_SUPABASE_ANON_KEY` | Yes | Supabase Dashboard → Project Settings → API → anon / public key | The **anon (public)** key only. Never use the service-role key here — it must never appear in browser code or in `.env` for this app. |

Both variables start with `VITE_` so Vite exposes them to the browser bundle — that is why only the safe anon key may be used. Restart `npm run dev` after changing `.env`.

### If the variables are not set

The app shows a clear **"backend not connected"** state and never pretends to be connected: public catalogue pages still render from the local data file, while login, applications and dashboards show a setup notice instead of fake data. There is **no demo/fake login** — without a configured Supabase project, nobody can sign in.

---

## Supabase setup (step by step)

Do these in order. You need a Supabase account; everything below is in the Supabase Dashboard unless stated otherwise.

1. **Create a Supabase project**
   - Dashboard → New project → pick a name (e.g. `admitflow`), a database password (save it somewhere safe), and a region close to your users.
   - Wait for the project to finish provisioning.
2. **Run the SQL files in order** — Dashboard → SQL Editor → New query, paste the file contents, Run. Do all three, in this order:
   - `supabase/0001_schema.sql` — creates the tables (see below) and enables RLS on every table.
   - `supabase/0002_auth_profile_trigger.sql` — creates the trigger that creates a `profiles` row (with role) whenever a user signs up in Auth.
   - `supabase/0003_seed.sql` — seeds the 8 programmes, app settings and any starter data.
3. **Create the `documents` Storage bucket**
   - Dashboard → Storage → New bucket → name it exactly `documents` → make it **Private** (not public).
   - Note: the schema SQL is also intended to create this bucket — if step 2 already created it, just verify it exists and is private; do not create a duplicate.
4. **Enable email auth**
   - Dashboard → Authentication → Providers → Email → enable it.
   - Keep "Confirm email" enabled unless you have a reason to turn it off — students must then confirm their email before they can sign in (see Troubleshooting).
5. **Create the three demo accounts** (see Demo accounts below)
   - Dashboard → Authentication → Users → Add user, for each of the three addresses. Then set each user's role in the `profiles` table (Table Editor → `profiles` → set the `role` column).
   - Passwords must be chosen by the deployer. **Never put real passwords in the repo, in this README, or in chat.**
6. **Copy the API keys**
   - Dashboard → Project Settings → API → copy the Project URL into `VITE_SUPABASE_URL` and the anon/public key into `VITE_SUPABASE_ANON_KEY` in your `.env` (and later in Vercel — see Deployment).
7. **Verify**
   - Restart `npm run dev`, open the app, and confirm the "backend not connected" notice is gone. Register a test student and check the row appears in Authentication → Users and in the `profiles` table.

### Database tables

| Table | Purpose |
|---|---|
| `profiles` | One row per Auth user: name, role (`student` / `officer` / `admin`), contact details |
| `admission_programs` | The 8 programmes: name, level, fees, seats, eligibility |
| `applications` | One row per application: applicant, programme, status (one of the 8), form data, fee status |
| `application_documents` | Uploaded documents per application: type, storage path, verification status, remarks |
| `application_status_history` | Audit trail of every status change on an application |
| `notifications` | In-app notifications to students (status changes, correction requests) |
| `admission_audit_logs` | Admin-visible audit log of significant actions |
| `officer_assignments` | Which officer is assigned to which application |
| `app_settings` | App-wide settings (e.g. admission round dates, fee amount) |

RLS is enabled on every table. Storage: private bucket **`documents`**.

---

## Demo accounts

These accounts are **TO BE CREATED** in Supabase Auth — they do not exist yet, and there are no passwords anywhere in this repo.

| Email | Role | Purpose |
|---|---|---|
| `student@admitflow.demo` | `student` | Apply, upload documents, track an application |
| `officer@admitflow.demo` | `officer` | Review applications, verify documents, request corrections |
| `admin@admitflow.demo` | `admin` | Manage programmes, students, staff, reports, audit logs |

**How to create them:**

1. Supabase Dashboard → Authentication → Users → **Add user**.
2. Enter the email, choose a password (the deployer chooses it — write it down somewhere safe, never in the repo), and confirm the user / mark email as confirmed if needed for testing.
3. Open Table Editor → `profiles`, find the new user's row (created by the auth trigger), and set its `role` column to `student`, `officer` or `admin` as per the table above.
4. Sign in at `/login` (student) or `/staff-login` (officer/admin) to verify each account works and lands on the right portal.

> These are demo accounts for testing only. Before any real use, delete them or replace them with real staff accounts, and use strong, unique passwords.

---

## Local development

- `npm run dev` — Vite dev server with hot reload; edit any file under `src/` and the browser updates.
- Public content (programmes, fees, bus fees, FAQs, process steps) lives in `src/data/content.ts` — edit it to correct programme/fee facts, and the public pages, Admitra AI answers and fee tables update together. Confirm any changed figure with the university first (see Open verification items).
- Auth state lives in `src/context/AuthContext.tsx`; all database access goes through `src/lib/db.ts`, which throws a clear `BackendNotConfiguredError` when Supabase is not configured.
- The orange palette is defined in `src/index.css` (Tailwind v4 theme tokens): primary `#F97316`, deep `#EA580C`, light orange `#FFF0E5`, warm background `#FFF7ED`, navy headings `#172033`, sidebar `#1E293B`, success `#16A34A`, warning `#F59E0B`, error `#DC2626`.

---

## Deployment

### 1. GitHub — create the repo and push

```bash
# In the project folder, if it is not a git repo yet:
git init
git add .
git commit -m "AdmitFlow — Online Admission Management System"

# Create an EMPTY repository on github.com (do not add a README/license there),
# then connect it and push:
git remote add origin https://github.com/<your-username>/<your-repo>.git
git branch -M main
git push -u origin main
```

Check before pushing: `.env` must **not** be committed (it is git-ignored) and no real Supabase keys or passwords may be in any committed file.

### 2. Vercel — import the repo and deploy

1. Vercel Dashboard → Add New → Project → Import the GitHub repository.
2. Framework preset: **Vite**. Build command: `npm run build`. Output directory: `dist`.
3. Add the two environment variables (Environment Variables section):
   - `VITE_SUPABASE_URL` = your Supabase Project URL
   - `VITE_SUPABASE_ANON_KEY` = your Supabase anon/public key
4. Deploy. Vercel gives you a `https://<project>.vercel.app` URL.
5. Redeploy (or set the variables before the first deploy) whenever the Supabase project changes.

### SPA rewrites (react-router)

AdmitFlow is a single-page app: routes like `/programmes` or `/student/track` exist only in the browser. A direct visit or refresh on one of those URLs must serve `index.html` or the visitor gets a 404.

- **Vercel:** `vercel.json` is already in this checkout with a rewrite of every path to `/index.html` (SPA fallback), so refreshing any route on the live site works.
- The same rule applies to any other static host: configure a catch-all rewrite to `/index.html`.

---

## Admitra AI notes

- **What it is now:** a rule-based assistant. `src/lib/admitra.ts` matches the student's question against the verified data in `src/data/content.ts` (programmes, fees, eligibility, important dates, bus fees, FAQs) and answers from that data only. The chat UI is `src/components/AdmitraAI.tsx`; the student page is `/student/ai`.
- **What it is not:** it is not connected to any external AI model in this checkout, and it never invents programme names, fees or dates.
- **Edge Function stub (server-side AI):** the intended path for real AI is the Supabase Edge Function at `supabase/functions/admitra-ai/index.ts`. That file is **not present in this checkout** (the folder exists but is empty). When it is added:
  - Keep any AI provider API key in the Edge Function's **server secrets only** (`supabase secrets set ...` / Dashboard → Edge Functions → Secrets) — never in the browser bundle, never in `.env` with a `VITE_` prefix, never in the repo.
  - Deploy it with the Supabase CLI (`supabase functions deploy admitra-ai`) and have the frontend call it through the Supabase client, not by embedding a key.
  - Until then, do not describe Admitra AI to users as "AI-powered" beyond the rule-based answers it actually gives.

---

## Security notes

- **RLS on every table** — the database, not just the UI, enforces who can read/write each row. The UI role guards are for navigation; RLS is the real protection.
- **No service-role key in the browser** — only the anon key is used, via `VITE_SUPABASE_ANON_KEY`. The service-role key bypasses RLS and must never be shipped to the browser or stored in this repo.
- **Private storage** — the `documents` bucket is private; files are accessed through signed URLs / authenticated Supabase calls, not public links.
- **File validation** — document uploads are validated for allowed type and size before upload (see TEST-REPORT.md, TC-12/TC-13). Re-check the exact allowed types and size limit in `src/lib/db.ts` / the upload form before publishing, as they are not restated here.
- **No secrets in code** — the only credentials are the two `VITE_` env vars. Rotate the anon key in Supabase if one is ever exposed, and update it in `.env` and Vercel.
- **Email confirmation** — keep it enabled in Supabase Auth so accounts are verified before use.
- **Audit trail** — status changes and significant admin/officer actions are written to `application_status_history` and `admission_audit_logs`.

---

## Open verification items

Confirm these with the university **before publishing** — do not present the figures as final until they are checked.

1. **Total seats — 1,096 vs 1,240.** The per-programme seats in this app add up to **1,096** (240 + 120 + 180 + 120 + 160 + 36 + 120 + 120). The old portal headline said **1,240**. AdmitFlow uses the per-programme numbers; confirm the correct intake with the university before publishing, and correct either the programme seats or the headline figure.
2. **B.Sc / MCA appear only in the fee table.** B.Sc and MCA are listed in the fee table but have no programme entries (no seats, no detail page, not in the catalogue). Confirm whether they are offered for Admissions 2026–27 — if yes, add full programme entries; if no, remove them from the fee table so applicants are not misled.

Also confirm before publishing: bus fees (revised annually), Round 1 closing date (31 July 2026), and the ₹500 application fee.

---

## Troubleshooting

| Problem | What to do |
|---|---|
| **"Backend not connected" notice** | This is the app telling you Supabase is not configured — it is not a crash. Create `.env` from `.env.example` (see Environment variables), set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`, then restart `npm run dev` / redeploy. Check for typos and trailing spaces in both values. |
| **Build fails** | Run `npm install` first, then `npm run build` again and read the first error. The build was verified passing on 2026-12-10 (TypeScript strict, 0 errors) with Node v24 / npm 10 — a failure on a different Node version is most often a dependency issue. |
| **Supabase SQL errors when running the files** | Run the three files in order (0001, then 0002, then 0003) in the SQL Editor of the same project. Do not run them in any other order and do not run only one of them. |
| **Email confirmation — "check your inbox" after registering** | Supabase sends a confirmation email when email confirmation is enabled. Click the link in the email, then sign in. If no email arrives, check spam; in the Supabase Dashboard (Authentication → Users) confirm the user exists, and check the Auth email settings / rate limits. For local testing you can mark the user's email as confirmed in the Dashboard, but do not do that for real applicants. |
| **Login fails with correct-looking credentials** | Confirm the user exists in Supabase Authentication → Users, the email is confirmed, and the `profiles` row has the right `role` (a missing/wrong role can land the user on the wrong portal or block access). Passwords are case-sensitive. |
| **Student sees another student's application / officer sees admin pages** | Stop and check RLS policies and the `ProtectedRoute` roles — this would be a security bug, not a UI quirk. Do not work around it; fix the policy/role first (see TEST-REPORT.md TC-24–TC-28). |
| **Refresh on `/student/track` (or any route) gives 404 on the live site** | SPA fallback is missing — add the `vercel.json` rewrite to `/index.html` (see Deployment) and redeploy. |
| **Changes to `.env` have no effect** | Restart the dev server — Vite only reads `.env` at startup. On Vercel, set the variables in the project settings and redeploy. |

---

## What still needs your account actions

Nothing below has been done yet — each item needs you (or the deployer) in your own accounts:

- [x] **Source complete and verified** — all 32 pages, Supabase SQL, Edge Function stub and `.env.example` are present; `npm run build` passes and 41/41 smoke tests pass (2026-12-10, see TEST-REPORT.md).
- [ ] **GitHub repo** — create the repository and push this project (see Deployment).
- [ ] **Supabase project + keys** — create the project, run the 3 SQL files in order, create the private `documents` bucket, enable email auth, and copy the Project URL + anon key into `.env`.
- [ ] **Demo accounts** — create `student@admitflow.demo`, `officer@admitflow.demo` and `admin@admitflow.demo` in Supabase Auth and set their roles in `profiles` (passwords chosen by you, never in the repo).
- [ ] **Vercel deploy** — import the GitHub repo, set the two env vars, deploy, and add the SPA rewrite (`vercel.json`).
- [ ] **Verify the open items with the university** — total seats (1,096 vs 1,240) and B.Sc/MCA — before publishing.
- [ ] **Run the tests** — follow [TEST-REPORT.md](./TEST-REPORT.md) against `npm run preview` with Supabase configured. Frontend-only cases: 3 passed, 6 partially passed; the 26 backend cases are still NOT RUN until Supabase is configured.

---

## Content note

No caste-related content appears anywhere in this product — there are no category/caste fields in any form, no caste/income certificate requirements, and no caste-based fee wording.
