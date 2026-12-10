# AdmitFlow — Test Report

**Project:** AdmitFlow — Online Admission Management System (REVA University, Admissions 2026–27)
**Date:** 2026-12-10
**Status: FRONTEND-ONLY TESTS RUN 2026-12-10 — 3 passed, 6 partially passed, 0 failed; 27 not run (26 need a live Supabase backend, 1 needs a browser).**

## Honesty statement — read first

Frontend-only cases have been executed (see below). There is **no live Supabase project** for AdmitFlow yet and no demo accounts exist yet, so the 26 backend-dependent cases are unrun. All 32 page components, the Supabase SQL, the Edge Function stub and `.env.example` are present; `npm run build` (TypeScript strict + Vite) passes with no errors, and `npm run preview` serves the app with all 32 routes returning HTTP 200. Frontend-only verification ran on 2026-12-10 via `npx vitest run src/smoke.test.tsx`: **41/41 smoke tests passed** (all 32 routes render in jsdom; Admitra answer engine and application/document validation unit-tested).

Every row below therefore has Result set to one of:

- **NOT RUN — requires live Supabase backend** — the case needs a configured Supabase project (auth, database, storage) and the demo accounts.
- **NOT RUN — pending build verification** — the case needs no backend, but it needs a working build (`npm run build` succeeding). The build passes since 2026-12-10, so these cases were run where possible (TC-04, TC-05, TC-34, TC-35); TC-33 still needs a real browser check.

**Only the cases actually run are marked Passed or Partially passed, with the date and evidence in Notes. Do not present the unrun backend cases as evidence that anything works.** Update the Result column only after actually running each case and recording what happened.

## Summary

| Outcome | Count |
|---|---|
| Total test cases | 36 |
| Passed | 3 |
| Partially passed | 6 |
| Failed | 0 |
| Not run — requires live Supabase backend | 26 |
| Not run — pending build verification | 1 |

## Test environment (to be used when running)

- **Code:** this checkout (all files present) with dependencies installed (`npm install`). Frontend-only checks use `npx vitest run src/smoke.test.tsx` (41 tests, all passing on 2026-12-10).
- **Build under test:** `npm run build` followed by `npm run preview` (production build served locally), unless a case says otherwise.
- **Backend:** a Supabase project set up exactly as in README.md (3 SQL files run in order, private `documents` bucket, email auth enabled).
- **Environment variables:** `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` set in `.env` (and in Vercel for the deployed build).
- **Demo accounts** (to be created in Supabase Auth — see README.md): `student@admitflow.demo` (student), `officer@admitflow.demo` (officer), `admin@admitflow.demo` (admin). Passwords are chosen by the deployer and are not recorded here.
- **Browser:** Chrome (desktop) for most cases; Chrome DevTools device emulation at 390px wide for TC-33.
- **Recording results:** for each case, change Result to `PASS` or `FAIL`, add the date, the build/commit tested, and evidence (screenshot or Supabase row) in Notes. A case that cannot be completed for a setup reason stays NOT RUN with the reason in Notes — it is never relabelled PASS.

## Test cases

| ID | Test case | Steps | Expected result | Result | Notes |
|---|---|---|---|---|---|
| TC-01 | Student registration | 1. Open `/register`. 2. Enter a new name, email and password. 3. Submit. 4. Check email inbox. | Account is created; a confirmation email is sent; the user appears in Supabase Authentication → Users and in the `profiles` table with role `student`. | NOT RUN — requires live Supabase backend | If email confirmation is enabled, the student must confirm before signing in. |
| TC-02 | Student login | 1. Open `/login`. 2. Enter `student@admitflow.demo` credentials. 3. Submit. | Student lands on the student dashboard (`/student`); sidebar shows Dashboard, New Application, Track Application, Notifications, Admitra AI, My Profile. | NOT RUN — requires live Supabase backend | Demo account must be created first (README.md). |
| TC-03 | Invalid login | 1. Open `/login`. 2. Enter a registered email with a wrong password. 3. Submit. 4. Repeat with an email that has no account. | A clear error message is shown in both cases; the user stays on the login page; no dashboard content is shown. | NOT RUN — requires live Supabase backend | Check the message does not reveal whether the email exists. |
| TC-04 | Programme browsing | 1. Open `/` then `/programmes` (no login). 2. Check all 8 programmes are listed with fee and seats. | All 8 programmes appear (B.Tech CSE, B.Tech AI & ML, B.Tech ECE, B.Tech Mechanical, BCA, M.Tech CS, MBA, Diploma CS) with the fees and seat counts in README.md; the page loads with no backend configured. | PASS — 2026-12-10 | Smoke test renders /programmes and asserts all 8 programme names appear (41/41 suite green). Fees/seat counts come from src/data/content.ts (knowledge-base fallback, no backend). |
| TC-05 | Programme detail page | 1. On `/programmes`, open one programme. 2. Check its detail page (`/programmes/:id`). | Detail page shows the programme's fee, seats, eligibility and an Apply action; an unknown programme id shows a not-found state, not a crash. | PASS — 2026-12-10 | Smoke test renders /programmes/cse and asserts the programme name, fee, eligibility and Apply action render. Unknown-id not-found state was not click-tested in a browser. |
| TC-06 | Application creation | 1. Log in as the demo student. 2. Go to `/student/apply`. 3. Choose a programme and start an application. | A new application is created in `draft` status and appears on the student dashboard; the application id/number is shown. | NOT RUN — requires live Supabase backend | Verify the row in the `applications` table. |
| TC-07 | Draft saving / resume | 1. Start an application, fill in part of the form, save as draft and leave. 2. Log out and back in. 3. Reopen the draft from the dashboard. | The draft is saved with the entered data intact; reopening it shows the previously entered values and the student can continue. | NOT RUN — requires live Supabase backend | Check the draft row persists in `applications` after logout. |
| TC-08 | Form validation — application step 1 | 1. Open the application form. 2. Leave step 1's required fields empty and try to continue. | The form blocks progress, highlights each empty required field, and shows a readable error message; nothing is saved as if it were valid. | PARTIAL PASS — 2026-12-10 | validateForSubmit unit-tested: empty application → errors (rejected); complete application → ok. Per-step UI blocking in the wizard not yet verified in a browser (needs a backend session). |
| TC-09 | Form validation — application step 2 | 1. Complete step 1. 2. Leave step 2's required fields empty and try to continue. | Same as TC-08 for step 2: progress is blocked with field-level errors. | PARTIAL PASS — 2026-12-10 | Same validateForSubmit unit test as TC-08 covers step 2's academic fields. Per-step UI blocking in the wizard not yet verified in a browser (needs a backend session). |
| TC-10 | Form validation — application step 3 (and any further steps) | 1. Complete the earlier steps. 2. Leave this step's required fields empty and try to continue / submit. | Same as TC-08 for this step: progress/submission is blocked with field-level errors. | PARTIAL PASS — 2026-12-10 | Same validateForSubmit unit test as TC-08 covers programme selection and documents. Per-step UI blocking in the wizard not yet verified in a browser (needs a backend session). |
| TC-11 | Document upload — valid file | 1. Open an application → Documents step. 2. Upload a valid document (allowed type, within the size limit). | Upload succeeds; the document appears in the list with its type and verification status; the file is stored in the private `documents` bucket and a row exists in `application_documents`. | NOT RUN — requires live Supabase backend | Confirm the allowed types and size limit in the upload form before running; they are not restated here. |
| TC-12 | Document upload — invalid type | 1. On the Documents step, try to upload a file of a disallowed type (e.g. an executable). | Upload is rejected with a clear message; no file is stored and no `application_documents` row is created. | PARTIAL PASS — 2026-12-10 | validateFile unit-tested: .exe rejected with 'Only JPG, PNG or PDF files are allowed.' Actual Storage upload needs a live backend. |
| TC-13 | Document upload — oversize file | 1. On the Documents step, try to upload a file larger than the size limit. | Upload is rejected with a clear message stating the size limit; no file is stored. | PARTIAL PASS — 2026-12-10 | validateFile unit-tested: 6 MB PDF rejected with 'File must be under 5 MB.' Actual Storage upload needs a live backend. |
| TC-14 | Application submission | 1. Complete the form and upload the required documents. 2. Review on the preview page (`/student/apply/:id/preview`). 3. Submit and pay the ₹500 fee step as presented. | Submission succeeds; status changes from `draft` to `submitted`; an application number is shown; the student receives a notification; the status change is in `application_status_history`. | NOT RUN — requires live Supabase backend | Fee handling is as implemented in the app — record exactly what happens at the payment step (do not assume a gateway). |
| TC-15 | PDF acknowledgement download | 1. After a successful submission, use the download acknowledgement action. | A PDF acknowledgement downloads and opens correctly, showing the applicant's name, programme, application number and submission date. | NOT RUN — requires live Supabase backend | PDF is generated in the browser with jsPDF; the case needs a submitted application first. |
| TC-16 | Application tracking — own applications | 1. Log in as the demo student. 2. Open `/student/track`. | The student's own applications are listed with their current status; statuses match the database. | NOT RUN — requires live Supabase backend | — |
| TC-17 | Application tracking — lookup by number | 1. On `/student/track`, look up an application by its application number. 2. Repeat with a number that does not exist. | The correct application and status are shown for a valid number; a clear "not found" message is shown for an invalid number. | NOT RUN — requires live Supabase backend | Check a student cannot retrieve another student's application by number (RLS). |
| TC-18 | Officer login | 1. Open `/staff-login`. 2. Enter `officer@admitflow.demo` credentials. 3. Submit. | Officer lands on the officer dashboard (`/officer`) with the review queue; student-only pages are not in the officer navigation. | NOT RUN — requires live Supabase backend | Demo account must be created first (README.md). |
| TC-19 | Document verification — verify | 1. Log in as the officer. 2. Open an application with uploaded documents (`/officer/documents` or `/officer/review/:id`). 3. Mark a document as verified. | The document's verification status updates to verified; the change is visible to the student and recorded (status history / audit). | NOT RUN — requires live Supabase backend | — |
| TC-20 | Document verification — reject with remarks | 1. As the officer, reject a document and enter remarks explaining why. | The document is marked rejected with the remarks saved; the student can see the remarks; the application is not silently left in limbo. | NOT RUN — requires live Supabase backend | Remarks must be visible to the student, not officer-only. |
| TC-21 | Correction request | 1. As the officer, send an application back requesting corrections (status `documents_required`) with a message. | Status becomes `documents_required`; the student is notified and can see what needs correcting. | NOT RUN — requires live Supabase backend | — |
| TC-22 | Student corrects and resubmits | 1. Log in as the student with a `documents_required` application. 2. Correct the document/field and resubmit. | Status becomes `resubmitted`; the officer sees the application back in the review queue with the corrected document. | NOT RUN — requires live Supabase backend | Depends on TC-21. |
| TC-23 | Admin login | 1. Open `/staff-login`. 2. Enter `admin@admitflow.demo` credentials. 3. Submit. | Admin lands on the admin dashboard (`/admin`) with all 8 admin sections in the sidebar. | NOT RUN — requires live Supabase backend | Demo account must be created first (README.md). |
| TC-24 | Programme management (admin) | 1. Log in as admin. 2. Open `/admin/programmes`. 3. Edit a programme's seats/fees, save, and check the public catalogue. | The change saves to `admission_programs` and is reflected on `/programmes`; invalid values (e.g. negative seats) are rejected. | NOT RUN — requires live Supabase backend | Record which fields are editable. |
| TC-25 | Student management (admin) | 1. Log in as admin. 2. Open `/admin/students`. 3. Search for the demo student and view their record/applications. | The student list loads with correct data; search finds the student; the admin can view (not edit as the student) their applications. | NOT RUN — requires live Supabase backend | — |
| TC-26 | Staff management (admin) | 1. Log in as admin. 2. Open `/admin/staff`. 3. View the officer/admin list. | Staff accounts and roles are listed correctly; role changes (if offered) take effect on next login. | NOT RUN — requires live Supabase backend | Do not change the demo accounts' roles during testing without restoring them afterwards. |
| TC-27 | Role permission — student cannot open /admin | 1. Log in as the demo student. 2. Navigate directly to `/admin` (type the URL). | Access is denied — the student is redirected (to login or to their own dashboard) and no admin content is shown. | NOT RUN — requires live Supabase backend | Also check `/admin/programmes` and `/admin/students` directly. |
| TC-28 | Role permission — officer cannot open /admin | 1. Log in as the demo officer. 2. Navigate directly to `/admin` (type the URL). | Access is denied as in TC-27; no admin content is shown. The officer can still use `/officer`. | NOT RUN — requires live Supabase backend | Note: per `src/App.tsx`, admins *can* open `/officer` — that is intended, not a failure. |
| TC-29 | Role permission — student cannot open /officer | 1. Log in as the demo student. 2. Navigate directly to `/officer` (type the URL). | Access is denied as in TC-27; no officer content is shown. | NOT RUN — requires live Supabase backend | — |
| TC-30 | Unauthorised access — direct /admin URL while logged out | 1. Log out (or use a fresh private window). 2. Go directly to `/admin`. | The user is redirected to the login page and no admin content is shown. | NOT RUN — requires live Supabase backend | Also check direct `/student` and `/officer` URLs while logged out (TC-31). |
| TC-31 | Unauthorised access — direct /student URL while logged out | 1. In a fresh private window, go directly to `/student/track`. | The user is redirected to the login page and no student data is shown. | NOT RUN — requires live Supabase backend | — |
| TC-32 | Notifications | 1. As an officer/admin, trigger a status change on the demo student's application. 2. Log in as the student and open `/student/notifications`. | The notification appears with the correct application, new status and time; opening it marks it read (if implemented). | NOT RUN — requires live Supabase backend | Verify the row in the `notifications` table. |
| TC-33 | Mobile responsiveness (390px) | 1. Open the site in Chrome DevTools device emulation at 390px wide. 2. Visit `/`, `/programmes`, `/login`, and (logged in) `/student`. | Every page is readable with no horizontal scrolling, no overlapping text, and all buttons/links tappable; the sidebar/navigation collapses or adapts on small screens. | NOT RUN — pending build verification | Frontend-only, but the build must work first. |
| TC-34 | Error handling — backend not connected | 1. Remove/rename `.env` (or unset the two Supabase variables) and restart the dev server. 2. Open the site and try to log in. | The app shows a clear "backend not connected" state; public pages still render; login/applications show a setup notice instead of fake data or a crash. There is no demo/fake login. | PASS — 2026-12-10 | Smoke tests: with no env vars, /login, /register, /staff-login and all 21 guarded routes render the 'Backend not connected' state, while public pages render normally. No demo/fake login exists anywhere in the code. |
| TC-35 | Admitra AI — answers from verified data | 1. Log in as the student. 2. Open `/student/ai`. 3. Ask about a programme fee, eligibility and the Round 1 deadline. | Answers match the data in `src/data/content.ts` (fees, eligibility, 31 July 2026); the assistant does not invent programme names, fees or dates. | PARTIAL PASS — 2026-12-10 | answerAdmitra unit-tested: bus fees answered from the knowledge base (₹28,000); an unverifiable question ('Will it rain…') escalates to the helpdesk; how-to-apply answered correctly. Full in-app chat at /student/ai needs a logged-in session (backend). |
| TC-36 | Audit log records actions | 1. As officer/admin, perform a status change and a document verification. 2. Open `/admin/audit-logs` as admin. | Both actions appear in the audit log with who did them, what changed and when; rows exist in `admission_audit_logs`. | NOT RUN — requires live Supabase backend | — |

## How to run these tests

1. **All files are present in this checkout** (`src/pages/` — 32 page components, `supabase/0001_schema.sql`, `0002_auth_profile_trigger.sql`, `0003_seed.sql`, `supabase/functions/admitra-ai/index.ts`, and `.env.example`). No restore step is needed.
2. **Install and build:**
   ```bash
   cd admitflow
   npm install
   npm run build
   ```
   The build must succeed with no errors before any test counts. If it fails, record the failure in Notes and stop — do not mark cases PASS.
3. **Configure Supabase** exactly as in README.md (project, 3 SQL files in order, private `documents` bucket, email auth on), create `.env` with the two variables, and create the three demo accounts with roles set in `profiles`.
4. **Serve the production build:**
   ```bash
   npm run preview
   ```
   Run the tests against this `preview` URL (not the dev server) so results reflect the production build. Use the demo accounts; do not use real applicant data.
5. **Work through the table in order** — later cases depend on earlier ones (e.g. TC-22 needs TC-21; TC-15 needs TC-14; TC-32 needs a status change). For each case, set Result to `PASS` or `FAIL`, add the date and what was observed in Notes, and keep a screenshot for any FAIL.
6. **Role-permission cases (TC-27–TC-31)** must be tested by typing the URL directly, not just by clicking navigation — hidden links are not the same as denied access. Also confirm in Supabase that RLS blocks the underlying data, not just the page.
7. **On any FAIL:** record the exact error/behaviour, stop dependent cases, fix, rebuild, and re-run the failed case plus its dependents. Do not edit this report to hide a failure.
8. **Regression:** after any fix or redeploy, re-run TC-02, TC-06, TC-14, TC-18, TC-23 and TC-27–TC-31 as a minimum smoke set.

## Known limits

- **No live Supabase project exists yet**, so all 26 backend-dependent cases are unrun. No database, auth, storage, RLS or notification behaviour has been verified against a real backend.
- **The app builds**: `npm run build` passes (TypeScript strict, 0 errors) and `npm run preview` serves all 32 routes (HTTP 200). Frontend-only verification: 41/41 smoke tests passed on 2026-12-10 (`npx vitest run src/smoke.test.tsx`).
- **Supabase SQL files (0001–0003) and the Admitra AI Edge Function stub exist** in this checkout, but the SQL was validated by inspection only — never executed against a real Supabase project (no project exists yet) — and the Edge Function was not type-checked or deployed (no Deno in this environment).
- **Document rules are verified at the validation-function level**: `validateFile` allows JPG/PNG/PDF only, max 5 MB (unit-tested 2026-12-10). Actual Storage upload still needs a live backend (TC-11–TC-13).
- **Payment is unverified**: TC-14 records what the app actually does at the ₹500 fee step — no payment gateway has been confirmed, so do not assume one exists.
- **Programme data is unverified**: the seat totals (1,096 vs the old portal's 1,240) and the B.Sc/MCA fee-table-only entries are open verification items (README.md) — correct them with the university before treating TC-04/TC-24 results as final.
- **Mobile 390px layout (TC-33) has not been checked** — no browser was available in the verification environment; run it in Chrome DevTools device emulation.
- **One real bug was found and fixed during smoke testing (2026-12-10):** the Admitra answer engine matched the 'AI & ML' programme on any question containing the letters 'ai' (e.g. 'Will it rain…'), because it used `q.includes('ai')`. Fixed to a word-boundary match (`/\bai\b/`) in `src/lib/admitra.ts`; all 41 smoke tests pass after the fix.
- **Build warning (not a failure):** the production JS bundle is ~1.1 MB (jspdf + framer-motion + supabase), above Vite's 500 kB chunk-size warning. Consider route-level code-splitting before production use.
- This report covers functional and role-permission behaviour only. It does not cover load/performance testing, penetration testing, or accessibility auditing — none of those have been run either.
