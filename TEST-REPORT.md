# AdmitFlow — Test Report

**Project:** AdmitFlow — Online Admission Management System (REVA University, Admissions 2026–27)
**Date:** 2026-12-10
**Build under test:** Live site https://admitflow-gamma.vercel.app (production Vercel deployment, real Supabase backend — project "admitflow", Mumbai ap-south-1)
**Status: LIVE E2E TESTS RUN 2026-12-10 — TC01–TC15: 14 passed, 0 failed, 1 blocked (TC02 re-tested PASS after its fix the same day; TC01 still blocked by Supabase's email rate limit). Extra new-feature checks: 7 passed, 0 failed.**

## Summary

| Outcome | TC01–TC15 | Extra checks | Total |
|---|---|---|---|
| Passed | 14 | 7 | 21 |
| Failed | 0 | 0 | 0 |
| Blocked | 1 | 0 | 1 |
| **Total executed** | **15** | **7** | **22** |

The stale claims from the previous version of this report ("no live Supabase project exists yet", "26 backend-dependent cases not run") no longer apply: the Supabase project exists, the three demo accounts exist, and the cases below were executed against the live site in a real browser (Google Chrome via Playwright, 1440px desktop, plus 390px phone checks). Every verdict below is based on what was actually observed on 2026-12-10. Nothing is marked PASS unless it executed and passed.

## How the tests were run

- **Browser:** system Google Chrome (`/usr/bin/google-chrome`), driven by Playwright (`playwright-core`), viewport 1440×900 for the main run and 390×844 for the mobile checks.
- **Accounts:** the three demo accounts (student / officer / admin). Passwords are not recorded in this report.
- **Test data created during the run:** two draft applications for the demo student (ADM2026-7072, still a draft; ADM2026-3478, submitted and then marked Verified by the demo officer — see TC13/TC15). One fresh registration attempt per round used a unique test address (`e2e-<timestamp>@admitflowtest.com`).
- **Scripts (re-runnable):** `mobile-check/e2e-tc01-tc15.mjs` (round 1), `mobile-check/e2e-round2.mjs`, `mobile-check/e2e-round3.mjs`, `mobile-check/e2e-round4.mjs` (TC15 via the admin-assignment workflow), `mobile-check/overflow-extra.mjs` (390px checks on the changed pages). Raw per-round results: `mobile-check/e2e-results-round2.json`, `e2e-results-round3.json`, `e2e-results-round4.json`. The existing `mobile-check/check.mjs` was re-run once for the overflow checks.
- **Note on the test IDs:** this report uses the spec numbering TC01–TC15 from the test plan (registration → officer status change). The previous version of this report used a different 36-case numbering (TC-01–TC-36); that numbering is retired here so the report matches the executed plan one-to-one.

## Headline findings (read first)

1. **Registration upsert bug (TC02) — FIXED and re-tested PASS on 2026-12-10.** A duplicate registration was rejected with the raw database error **"permission denied for table profiles"** instead of a duplicate-email message. Root cause, from the code (`src/context/AuthContext.tsx`, `signUp`): after `auth.signUp` the app did an explicit `upsert` into `profiles` from the browser. When email confirmation is on, sign-up returns no session, so that upsert ran as the anonymous role. Fix (commit `1eca59c`): the upsert now runs only when sign-up returns a session (the `0002` database trigger creates the profile otherwise), and a duplicate is detected via Supabase's empty-`identities` response with the friendly message "An account with this email already exists. Please sign in instead." Re-test live: registering with the existing demo-student email shows exactly that message, with no permission error. TC01 (fresh registration) is still blocked by Supabase's email rate limit — see finding 2.
2. **TC01 is BLOCKED by Supabase's email rate limit, not by the app alone.** Three registration attempts across the run (rounds 2 and 3, plus round 1's `@example.com` attempt, which Supabase rejects as an invalid address) all ended in "email rate limit exceeded". No confirmation email could be sent, so the fresh account could not be confirmed or signed in. Do not re-run registration repeatedly — wait for the rate-limit window to clear, then retry once.
3. **TC15 only works through the intended workflow: admin assigns first.** RLS policy `applications_select_assigned_officer` lets an officer see only applications with an `officer_assignments` row for them. A freshly submitted application has no assignment, so the officer review queue is empty and there is nothing to update. The working path is: admin → `/admin/applications` → Manage → Assign officer → officer → `/officer/review` → Mark verified → student sees Verified on `/student/track`. All three steps verified passing (TC15).
4. **Login denial flash (TC03) — FIXED and re-tested PASS on 2026-12-10.** 2.5s after login the dashboard briefly showed "Access denied — Your account role (unknown)" because the denial card rendered before the profile fetch completed. Fix (commit `1eca59c`): `AuthContext` now holds `loading` true until the profile fetch settles after every auth change, so `ProtectedRoute` shows a spinner instead of the denial; the login redirect safety timeout was extended from 2.5s to 8s so it never pre-empts the role. Re-test live: signing in as the officer on `/login` lands on `/officer` with no denial flash.
5. **Minor — officer sign-in on `/login` FIXED on 2026-12-10** (commit `1eca59c`, same loading fix as finding 4): signing in as the officer on `/login` now lands on `/officer`, verified live. Still open: the demo student's profile has `full_name` set to their email address, so a new application pre-fills "Full name" with the email address (demo-data cosmetic issue only).

## Test cases TC01–TC15

### TC01 — Register with valid student details — **BLOCKED**

- **Scenario:** Register a brand-new student account.
- **Preconditions:** No account for the test address; Supabase email confirmation enabled.
- **Steps:** 1. Open `/register`. 2. Enter name "E2E Tester", a fresh unique email, 10-digit mobile, password (8+ chars), confirm password. 3. Submit.
- **Expected:** Account created; confirmation email sent; user can confirm and sign in.
- **Actual (2026-12-10):** Round 1 with `e2e-<timestamp>@example.com` was rejected by Supabase as "Email address … is invalid" (Supabase rejects `@example.com`). Rounds 2 and 3 with `e2e-<timestamp>@admitflowtest.com` were both rejected with **"email rate limit exceeded"**. The form itself validates and submits correctly, but no account was created and no confirmation email was sent in any round.
- **Status: BLOCKED** — Supabase is rate-limiting sign-up emails, so the registration → confirmation → sign-in path could not be observed. Retrying repeatedly will only extend the limit; wait for the window to clear and retry once. Note the separate risk from TC02: even after the limit clears, the sign-up profiles upsert (anonymous role) is expected to fail with "permission denied for table profiles" — verify this on the retry.

### TC02 — Register using an existing email — **PASS** (re-tested after fix)

- **Scenario:** Register with `student@admitflow.demo`, which already has an account.
- **Preconditions:** Demo student account exists.
- **Steps:** 1. Open `/register`. 2. Enter a name, the existing demo-student email, a mobile and a password. 3. Submit.
- **Expected:** Duplicate registration rejected with an appropriate error (e.g. "already registered").
- **Actual (2026-12-10, first run):** The submission was rejected and the user stayed on `/register`, but the error shown was the raw database message **"permission denied for table profiles"**. Cause: Supabase `signUp` with an existing email returns no error (anti-enumeration), so the app proceeded to its `profiles` upsert, which ran as the anonymous role and was denied.
- **Fix and re-test (2026-12-10, commit `1eca59c`):** the upsert now runs only when sign-up returns a session, and duplicates are detected via the empty-`identities` response. Re-tested live with all five fields filled: the form shows **"An account with this email already exists. Please sign in instead."**, with no permission error.
- **Status: PASS** — duplicate rejected with the correct friendly message.

### TC03 — Login with valid credentials (demo student) — **PASS**

- **Scenario:** Sign in as the demo student.
- **Preconditions:** Demo student account exists with role `student` in `profiles`.
- **Steps:** 1. Open `/login`. 2. Enter demo student credentials. 3. Submit.
- **Expected:** Student dashboard (`/student`) opens.
- **Actual (2026-12-10):** Round 1 showed "Access denied — Your account role (unknown)" 2.5s after login. Re-check (round 2) with a longer wait and a reload: the student dashboard loads correctly at `/student`. REST diagnostic as the student confirmed the cause is timing, not permissions: `GET /rest/v1/profiles?id=eq.<own id>` returned HTTP 200 with the row (`email: student@admitflow.demo`, `role: "student"`).
- **Fix and re-test (2026-12-10, commit `1eca59c`):** `AuthContext` holds `loading` until the profile fetch settles, so the denial card can no longer render before the role is known. Verified live: officer sign-in on `/login` reaches `/officer` with no denial flash at any point.
- **Status: PASS** — the timing caveat in finding 4 above is fixed and verified.

### TC04 — Login with incorrect password — **PASS**

- **Scenario:** Sign in with the demo student email and a wrong password.
- **Preconditions:** Demo student account exists.
- **Steps:** 1. Open `/login`. 2. Enter the correct email and a wrong password. 3. Submit.
- **Expected:** Appropriate error displayed; user stays on the login page.
- **Actual (2026-12-10):** Stayed on `/login` with the error **"Invalid login credentials"**. No dashboard content shown.
- **Status: PASS**

### TC05 — Access a protected dashboard without login — **PASS**

- **Scenario:** Open protected routes while logged out.
- **Preconditions:** Fresh browser context, no session.
- **Steps:** 1. Go directly to `/student`, `/admin`, `/officer` (typed URLs, no login).
- **Expected:** Redirect to a login page; no dashboard content shown.
- **Actual (2026-12-10):** `/student` → `/login`; `/admin` → `/staff-login`; `/officer` → `/staff-login`. No protected content was shown in any case. (Round 1 initially recorded this as a failure only because the script expected `/admin` to redirect to `/login`; redirecting staff routes to `/staff-login`, the staff login page, is correct behaviour.)
- **Status: PASS**

### TC06 — Search for a programme — **PASS**

- **Scenario:** Search the programme catalogue.
- **Preconditions:** None (public page).
- **Steps:** 1. Open `/programmes`. 2. Type "Computer" in the search box.
- **Expected:** Matching programmes displayed.
- **Actual (2026-12-10):** 3 visible "Computer Science" matches shown after searching "Computer" (B.Tech CSE, M.Tech CS, Diploma CS).
- **Status: PASS**

### TC07 — Eligibility checker, qualifying marks — **PASS**

- **Scenario:** Check eligibility with marks above the minimum.
- **Preconditions:** None (public page `/eligibility`).
- **Steps:** 1. Open `/eligibility`. 2. Select "B.Tech — Computer Science & Engineering" (minimum 60%), qualification "Class 12 Science", percentage 85, subjects "Physics, Chemistry, Maths". 3. Click "Check eligibility".
- **Expected:** Preliminary eligible result shown.
- **Actual (2026-12-10):** Result shown: **"You appear eligible for B.Tech — Computer Science & Engineering."**
- **Status: PASS**

### TC08 — Eligibility checker, non-qualifying marks — **PASS**

- **Scenario:** Check eligibility with marks below the minimum.
- **Preconditions:** None (public page `/eligibility`).
- **Steps:** Same as TC07 but with percentage 30.
- **Expected:** Ineligibility explained.
- **Actual (2026-12-10):** Result shown: **"You do not appear to meet the criteria for B.Tech — Computer Science & Engineering."**
- **Status: PASS**

### TC09 — Submit application with missing required fields — **PASS**

- **Scenario:** Try to advance in the application form with required fields empty.
- **Preconditions:** Logged in as the demo student; a new application started from `/student/apply`.
- **Steps:** 1. Click "Start New Application". 2. On Step 1 (Personal Details), clear Full name, Date of birth and Gender. 3. Click "Continue".
- **Expected:** Validation errors displayed; progress blocked; still on Step 1.
- **Actual (2026-12-10):** All 3 errors shown: "Full name is required.", "Date of birth is required.", "Please select a gender." — and the form stayed on Step 1. (Round 1 showed only 2/3 because "Full name" was pre-filled from the profile — the demo student's profile full_name is their email address, so the field was not empty. Clearing it first tests validation properly.)
- **Status: PASS**

### TC10 — Save an incomplete application as a draft — **PASS**

- **Scenario:** Save a partially filled application as a draft and find it again.
- **Preconditions:** Logged in as the demo student; new application started (TC09's application).
- **Steps:** 1. Fill Step 1 (name, date of birth 2007-05-14, gender Male). 2. Click "Save Draft". 3. Go to `/student/apply`.
- **Expected:** Draft saved; draft appears in the student's application list.
- **Actual (2026-12-10):** "Draft saved" confirmation shown. Draft **ADM2026-3478** listed on `/student/apply`. (Round 1 created a second draft, ADM2026-7072, which is still a draft.)
- **Status: PASS**

### TC11 — Upload a valid PDF document — **PASS**

- **Scenario:** Upload documents on Step 5 (Documents) of the application.
- **Preconditions:** Logged in as the demo student; draft ADM2026-3478 with Steps 1–4 complete (personal, contact, academic 510/600 = 85%, programme B.Tech CSE).
- **Steps:** 1. Open the draft, advance to Step 5. 2. Upload a small real PDF file to each of the 5 required slots (Photograph, Signature, Identity Proof, Marks Card, Transfer Certificate).
- **Expected:** Each document uploads successfully and appears in the list.
- **Actual (2026-12-10):** The test PDF uploaded to **5/5 required slots**; the file name was visible against each document type. Step 5 shows 6 file inputs (5 required + 1 optional "Other Document").
- **Status: PASS**

### TC12 — Upload an unsupported file type — **PASS**

- **Scenario:** Try to upload a disallowed file type on Step 5.
- **Preconditions:** Same draft as TC11, on Step 5.
- **Steps:** 1. On Step 5, choose a `.txt` file for the first document slot.
- **Expected:** Upload rejected with a clear error; no file stored.
- **Actual (2026-12-10):** Rejected with the message **"Only JPG, PNG or PDF files are allowed."** No file was recorded for that slot.
- **Status: PASS**

### TC13 — Submit a complete application — **PASS**

- **Scenario:** Complete all 7 steps and submit.
- **Preconditions:** Logged in as the demo student; draft ADM2026-3478 with Steps 1–5 complete (including all 5 required documents from TC11).
- **Steps:** 1. Continue through Step 6 (Review). 2. Continue to Step 7 (Submit). 3. Click "Submit Application", then confirm with "Yes, Submit Application".
- **Expected:** Submission succeeds; a unique application reference number is generated/shown.
- **Actual (2026-12-10):** Confirmation dialog ("Confirm submission") appeared; after confirming, the application was submitted and the reference number **ADM2026-3478** was shown. Step 7 mentions the ₹500 application fee. No payment gateway step was presented during submission — the app records the fee as part of submission; whether/when the fee is actually collected was not verified in this run.
- **Status: PASS**

### TC14 — Student attempts to access another student's application — **PASS**

- **Scenario:** Verify Row Level Security prevents cross-student access.
- **Preconditions:** Logged in as the demo student (owns ADM2026-7072 and ADM2026-3478).
- **Steps:** 1. Sign in as the demo student in the browser and extract the Supabase access token. 2. `GET /rest/v1/applications?select=id,application_number,student_id` with the student's token. 3. `GET /rest/v1/applications?id=eq.<random foreign UUID>` with the same token.
- **Expected:** The student sees only their own applications; a foreign application is not returned.
- **Actual (2026-12-10):** The list returned HTTP 200 with **2 rows, both belonging to the demo student** (ADM2026-7072, ADM2026-3478), 0 belonging to anyone else. The direct fetch of a foreign/random id returned HTTP 200 with body `[]` (empty — RLS filtered it out rather than returning an error).
- **Status: PASS** — RLS is enforced on the data, not just in the UI.

### TC15 — Officer updates an application status — **PASS**

- **Scenario:** An officer changes a submitted application's status and the student sees the new status.
- **Preconditions:** Submitted application ADM2026-3478 (TC13). Officer can only see applications assigned to them (RLS policy `applications_select_assigned_officer`), so the admin must assign it first.
- **Steps:** 1. Admin signs in via `/staff-login`, opens `/admin/applications`, finds ADM2026-3478, clicks Manage, selects the demo officer and clicks "Assign officer". 2. Officer signs in via `/staff-login`, opens `/officer/review`, opens ADM2026-3478, clicks "Mark verified". 3. Student opens `/student/track`.
- **Expected:** Officer status change succeeds; the new status is visible to the student.
- **Actual (2026-12-10):** Admin assignment succeeded ("…assigned to ADM2026-3478"). The officer's queue then showed the application; "Mark verified" produced the notice **"Application status changed to Verified."** On `/student/track`, ADM2026-3478 now shows **Verified**. (Two earlier attempts failed for instructive reasons: signing the officer in on `/login` lands on the student portal, and without the admin assignment the officer review queue is empty — both recorded here so the workflow is clear.)
- **Status: PASS**

## Extra checks — new features from this fix round

| ID | Check | Result (2026-12-10) |
|---|---|---|
| EXTRA-A | `/login` shows a "Forgot password?" link, and `/reset-password` renders its email form | **PASS** — link present on `/login`; `/reset-password` shows the email input and reset wording ("Reset your password — Enter the email you registered with…"). The reset email itself was not sent/tested (same Supabase email rate limit as TC01). |
| EXTRA-B | `/student/eligibility` loads for the demo student | **PASS** — eligibility checker renders for the logged-in student. |
| EXTRA-C | `/officer/history` loads for the demo officer | **PASS** — "Review history — Every status change on the app…" renders; no access-denied state. |
| EXTRA-D | The application form shows 7 steps | **PASS** — step labels visible: Personal Details, Contact Details, Academic Details, Programme, Documents, Review, Submit. |
| EXTRA-E | Home stats load | **PASS** — home page renders programme/seat statistics (live programme data with local fallback). |
| EXTRA-LOGOUT | Logout works | **PASS** — "Sign out" clicked; visiting `/student` afterwards redirects to `/login`. |
| EXTRA-MOBILE | No horizontal overflow at 390px on the changed pages | **PASS** — re-ran `mobile-check/check.mjs`: no page-level horizontal overflow at 390px on `/`, `/programmes`, `/login`, `/student`, `/student/track`, or at 1440px on `/`, `/programmes`, `/student`, `/admin`, `/admin/applications`; mobile menu opens. Additional 390px check (`mobile-check/overflow-extra.mjs`): `/reset-password`, `/student/eligibility`, `/officer/history` all have `scrollWidth == innerWidth == 390`. Note: the tables on `/programmes` (min-width 520px) and `/student/track` (min-width 560px) are wider than a 390px viewport but sit inside horizontally scrollable cards (the intended `min-w` + `overflow-x-auto` pattern), so the page itself does not scroll sideways. |

## Previously reported frontend-only results (kept for the record)

The earlier frontend-only verification still stands and was not re-run here: `npm run build` passes (TypeScript strict, 0 errors), `npm run preview` serves all 35 routes (HTTP 200), and `npx vitest run src/smoke.test.tsx` passed **42/42** on 2026-12-10. The old report's claims that no live Supabase project or demo accounts existed are superseded by this run — both exist and were used.

## Known limits of this run

- **Registration/confirmation (TC01) is unverified** — blocked by Supabase's email rate limit; the confirmation email flow and first sign-in of a brand-new account have not been observed end to end.
- **Password reset email (EXTRA-A) is unverified** — the form renders, but no reset email was sent/tested (same rate limit).
- **Payment is unverified** — TC13 submitted successfully and Step 7 mentions the ₹500 fee, but no payment gateway step appeared and no payment was made or confirmed.
- **Only the demo accounts were used.** No real applicant data was touched. The run created two draft/submitted applications for the demo student (ADM2026-7072 draft, ADM2026-3478 submitted → Verified); they remain in the database.
- **Officer workflow requires admin assignment.** There is no automatic assignment of submitted applications to officers; until an admin assigns one, the officer queue is empty by design (RLS). If officers are expected to see new submissions without assignment, that is a workflow gap, not a test failure.
- **This report covers functional behaviour only** — no load/performance testing, penetration testing, or accessibility auditing was run.
- **Open verification items from the spec (unchanged):** seat total 1,096 vs the old portal headline of 1,240 is still unconfirmed with the university; the Admitra AI Edge Function stub has not been type-checked or deployed.

## What to fix first

1. **Registration profiles upsert (TC02) — DONE 2026-12-10, commit `1eca59c`.** The client-side upsert now runs only when sign-up returns a session; otherwise the `0002` trigger creates the profile. TC02 re-tested PASS. TC01 still needs one retry once Supabase's email rate limit clears.
2. **Duplicate-email message (TC02) — DONE 2026-12-10, commit `1eca59c`.** Duplicates are detected via the empty-`identities` response and show "An account with this email already exists. Please sign in instead." Verified live.
3. **Login denial flash (TC03) — DONE 2026-12-10, commit `1eca59c`.** `AuthContext` holds `loading` until the profile fetch settles; the denial card can no longer render before the role is known. Verified live (officer sign-in reaches `/officer` with no flash).
4. **Officer sign-in on `/login` (TC15 note) — DONE 2026-12-10, commit `1eca59c`.** Officers signing in on `/login` now land on `/officer` (role-aware redirect once the profile loads, with an 8s safety timeout). Verified live.
5. **Still open:** TC01 needs one retry after the Supabase email rate-limit window clears. Admitra AI is rule-based (no LLM API key). The ₹500 fee has no payment gateway. The demo student's `full_name` is their email address (demo-data cosmetic issue).

## How to re-run these tests

```bash
# 1. Start the TCP forwarder for the sandbox egress proxy (background)
node /tmp/fwd3.mjs
#    confirm: curl -s -o /dev/null -w "%{http_code}" -x http://127.0.0.1:18082 https://example.com  # 200
# 2. From the repo:
cd admitflow/mobile-check
node e2e-tc01-tc15.mjs   # main TC01–TC15 run (round 1 script)
node e2e-round2.mjs      # re-checks + full application flow with diagnostics
node e2e-round4.mjs      # TC15 via admin assignment
node check.mjs            # 390px + 1440px overflow checks
```

Do not re-run the registration cases repeatedly — Supabase rate-limits sign-up emails. Wait for the rate-limit window to clear and retry TC01 once.
