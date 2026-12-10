// AdmitFlow E2E — ROUND 2 (follow-up to round 1 findings).
// Fixes script bugs from round 1 (hoisted appNumber, correct ADM2026-NNNN regex,
// /admin -> /staff-login is correct) and re-tests the failed/blocked cases with
// deeper diagnostics. Do NOT edit application code. Do NOT push.
import { chromium } from 'playwright-core'
import fs from 'node:fs'

const BASE = 'https://admitflow-gamma.vercel.app'
const DIR = new URL('./', import.meta.url).pathname
const TS = Date.now()
const FRESH_EMAIL = `e2e-${TS}@admitflowtest.com`
const FRESH_PW = process.env.E2E_FRESH_PW
const STUDENT = { email: 'student@admitflow.demo', pw: process.env.E2E_STUDENT_PW }
const OFFICER = { email: 'officer@admitflow.demo', pw: process.env.E2E_OFFICER_PW }
const CSE_LABEL = 'B.Tech — Computer Science & Engineering'

const results = []
let appNumber = ''
let appUrl = ''

function rec(id, scenario, status, actual, extra = {}) {
  const r = { id, scenario, status, actual, date: '2026-12-10', ...extra }
  results.push(r)
  console.log(`\n[${id}] ${status} — ${actual}`)
  if (extra.note) console.log(`    note: ${extra.note}`)
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))
const bodyText = async (page) => (await page.locator('body').innerText()).replace(/\s+/g, ' ')

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--no-first-run', '--disable-background-networking', '--ignore-certificate-errors'],
  proxy: { server: 'http://127.0.0.1:18082' },
})

async function newPage(viewport = { width: 1440, height: 900 }) {
  const ctx = await browser.newContext({ viewport })
  return { ctx, page: await ctx.newPage() }
}

async function login(page, email, pw) {
  await page.goto(BASE + '/login', { waitUntil: 'networkidle', timeout: 60000 })
  await page.waitForTimeout(800)
  await page.fill('input[type="email"]', email)
  await page.fill('input[type="password"]', pw)
  await page.click('button[type="submit"]')
  await page.waitForTimeout(3000)
  return page.url()
}

// Extract Supabase session/config from a logged-in page (for REST checks).
async function getSb(page) {
  return await page.evaluate(async () => {
    const out = { token: null, userId: null, url: null, anonKey: null }
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)
      if (k && /-auth-token$/.test(k)) {
        try {
          const s = JSON.parse(localStorage.getItem(k))
          out.token = s.access_token
          out.userId = s.user?.id || null
          out.url = `https://${k.replace('sb-', '').replace('-auth-token', '')}.supabase.co`
        } catch { /* ignore */ }
      }
    }
    const scripts = [...document.querySelectorAll('script[src]')].map((s) => s.src)
    for (const src of scripts) {
      try {
        const txt = await (await fetch(src)).text()
        const u = txt.match(/https:\/\/[a-z0-9]+\.supabase\.co/)
        if (u) out.url = out.url || u[0]
        const k = txt.match(/eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/)
        if (k) { out.anonKey = k[0]; break }
      } catch { /* ignore */ }
    }
    return out
  })
}

try {
  // ============ TC01 retry — fresh registration, non-example.com domain ============
  {
    const { ctx, page } = await newPage()
    await page.goto(BASE + '/register', { waitUntil: 'networkidle', timeout: 60000 })
    await page.waitForTimeout(800)
    await page.fill('input[placeholder="As on your marks card"]', 'E2E Tester Two')
    await page.fill('input[placeholder="you@example.com"]', FRESH_EMAIL)
    await page.fill('input[placeholder="98XXXXXXXX"]', '9876543210')
    await page.fill('input[placeholder="Create a password"]', FRESH_PW)
    await page.fill('input[placeholder="Repeat your password"]', FRESH_PW)
    await page.click('button[type="submit"]')
    await page.waitForTimeout(4000)
    const t = await bodyText(page)
    const err = await page.locator('[role="alert"]').innerText().catch(() => '')
    if (/check your email/i.test(t)) {
      rec('TC01', 'Register with valid student details', 'PARTIAL',
        `Registration accepted ${FRESH_EMAIL}; page shows "Check your email to verify" (email confirmation required — no mailbox available to this tester, so the account sits unconfirmed and cannot sign in yet).`,
        { note: 'Round 1 failed only because Supabase rejects @example.com addresses as invalid; a real-looking domain was used this time.' })
    } else if (err) {
      rec('TC01', 'Register with valid student details', 'FAIL',
        `Registration of ${FRESH_EMAIL} rejected with error: "${err}"`,
        { note: 'If this is "permission denied for table profiles", the sign-up profiles upsert (AuthContext signUp) is failing — see TC02.' })
    } else {
      rec('TC01', 'Register with valid student details', 'PARTIAL', `Form submitted; page text: ${t.slice(0, 300)}`)
    }
    await ctx.close()
  }

  // ============ TC02 re-check — duplicate registration, exact error ============
  {
    const { ctx, page } = await newPage()
    await page.goto(BASE + '/register', { waitUntil: 'networkidle', timeout: 60000 })
    await page.waitForTimeout(800)
    await page.fill('input[placeholder="As on your marks card"]', 'Duplicate Tester')
    await page.fill('input[placeholder="you@example.com"]', STUDENT.email)
    await page.fill('input[placeholder="98XXXXXXXX"]', '9876543210')
    await page.fill('input[placeholder="Create a password"]', 'SomePass@123')
    await page.fill('input[placeholder="Repeat your password"]', 'SomePass@123')
    await page.click('button[type="submit"]')
    await page.waitForTimeout(4000)
    const err = await page.locator('[role="alert"]').innerText().catch(() => '')
    const appropriate = /already registered|already exists|already have an account/i.test(err)
    rec('TC02', 'Register using an existing email', appropriate ? 'PASS' : 'FAIL',
      appropriate ? `Duplicate rejected with appropriate error: "${err}"` : `Duplicate registration produced error: "${err}" — this is NOT a duplicate-email message; it is a raw database permission error surfacing to the user.`,
      { note: 'Supabase signUp with an existing email returns no error (anti-enumeration), so the app proceeds to its profiles upsert, which fails as anon. The rejection is incidental, not duplicate detection.' })
    await ctx.close()
  }

  // ============ TC03 re-check — valid login, with long wait + reload ============
  let studentCtx, studentPage
  {
    const { ctx, page } = await newPage()
    studentCtx = ctx; studentPage = page
    const url = await login(page, STUDENT.email, STUDENT.pw)
    await page.waitForTimeout(5000)
    let t = await bodyText(page)
    let ok = page.url().includes('/student') && !/access denied/i.test(t) && /welcome|dashboard/i.test(t)
    if (!ok) {
      // reload once in case the role fetch was still in flight
      await page.goto(BASE + '/student', { waitUntil: 'networkidle', timeout: 60000 })
      await page.waitForTimeout(5000)
      t = await bodyText(page)
      ok = page.url().includes('/student') && !/access denied/i.test(t)
    }
    rec('TC03', 'Login with valid credentials (demo student)', ok ? 'PASS' : 'FAIL',
      ok ? `Student dashboard loads after login (waited for profile/role fetch). URL: ${page.url()}`
        : `After login + 5s wait + reload, /student still shows: ${t.slice(0, 300)} (login URL was ${url})`,
      { note: 'Round 1 showed "Access denied — role (unknown)" 2.5s after login; this re-check waits longer and reloads to distinguish a slow role fetch from a permanent denial.' })

    // Diagnose: does the student's own profile row exist via REST?
    const sb = await getSb(page)
    if (sb.token && sb.url && sb.anonKey) {
      const headers = { apikey: sb.anonKey, Authorization: `Bearer ${sb.token}` }
      const r = await page.request.get(`${sb.url}/rest/v1/profiles?select=id,email,role&id=eq.${sb.userId}`, { headers })
      const b = await r.text()
      rec('TC03-DIAG', 'Student profile row visible via REST (diagnostic)',
        'PASS', `GET /profiles?id=eq.<own id> as demo student → HTTP ${r.status()}, body: ${b.slice(0, 300)}`,
        { note: 'If the row is present with role=student, the app-side role fetch works and round 1 was a timing race; if [] or an error, the profile row/grant is the problem.' })
    } else {
      rec('TC03-DIAG', 'Student profile row visible via REST (diagnostic)', 'BLOCKED', 'Could not extract Supabase session from the browser.')
    }
  }

  // ============ TC05 re-check — /admin -> /staff-login is the correct login page ============
  {
    const { ctx, page } = await newPage()
    const out = {}
    for (const path of ['/student', '/admin', '/officer']) {
      await page.goto(BASE + path, { waitUntil: 'networkidle', timeout: 60000 })
      await page.waitForTimeout(1200)
      out[path] = page.url()
    }
    const ok = out['/student'].includes('/login') && out['/admin'].includes('/staff-login') && out['/officer'].includes('/staff-login')
    rec('TC05', 'Access protected dashboard without login', ok ? 'PASS' : 'FAIL',
      `/student → ${out['/student']}; /admin → ${out['/admin']}; /officer → ${out['/officer']}. Logged-out users are sent to a login page and see no dashboard content.`,
      { note: 'Round 1 marked this FAIL only because /admin redirects to /staff-login (the staff login page) rather than /login — that is correct behaviour, not a failure.' })
    await ctx.close()
  }

  // ============ TC09–TC13 — application flow with per-step diagnostics ============
  {
    const page = studentPage
    await page.goto(BASE + '/student/apply', { waitUntil: 'networkidle', timeout: 60000 })
    await page.waitForTimeout(1000)
    await page.click('button:has-text("Start New Application")')
    await page.waitForTimeout(4000)
    appUrl = page.url()
    const isForm = /\/student\/apply\/[^/]+$/.test(appUrl)
    const m0 = (await bodyText(page)).match(/ADM\d{4}-\d+/)
    if (m0) appNumber = m0[0]
    if (!isForm) {
      rec('TC09', 'Submit application with missing required fields', 'FAIL', `Could not start a new application; URL: ${appUrl}`)
    } else {
      // TC09: read prefilled values, then CLEAR all step-1 fields and try Continue
      const nameVal = await page.locator('input[placeholder="As per your marks card"]').inputValue().catch(() => '')
      const dobVal = await page.locator('input[type="date"]').inputValue().catch(() => '')
      const genderVal = await page.locator('select').first().inputValue().catch(() => '')
      await page.fill('input[placeholder="As per your marks card"]', '')
      await page.fill('input[type="date"]', '')
      await page.locator('select').first().selectOption({ value: '' })
      await page.click('button:has-text("Continue")')
      await page.waitForTimeout(1000)
      const t = await bodyText(page)
      const errs = ['Full name is required', 'Date of birth is required', 'Please select a gender']
      const shown = errs.filter((e) => t.includes(e))
      rec('TC09', 'Submit application with missing required fields', shown.length === 3 ? 'PASS' : 'FAIL',
        `Prefilled on a fresh application — name: "${nameVal}", dob: "${dobVal}", gender: "${genderVal}". After clearing all three and clicking Continue, ${shown.length}/3 errors shown: ${shown.join(' | ') || '(none)'}; still on Step 1: ${/Step 1 — Personal Details/i.test(t)}.`,
        { note: 'Round 1 showed only 2/3 errors because the name field was pre-filled from the student profile; clearing it first tests validation properly.' })

      // TC10: fill step 1, save draft
      await page.fill('input[placeholder="As per your marks card"]', 'E2E Demo Student')
      await page.fill('input[type="date"]', '2007-05-14')
      await page.locator('select').first().selectOption({ label: 'Male' })
      await page.click('button:has-text("Save Draft")')
      await page.waitForTimeout(3000)
      const t2 = await bodyText(page)
      const saved = /Draft saved/i.test(t2)
      await page.goto(BASE + '/student/apply', { waitUntil: 'networkidle', timeout: 60000 })
      await page.waitForTimeout(1500)
      const listText = await bodyText(page)
      const listed = appNumber ? listText.includes(appNumber) : false
      rec('TC10', 'Save an incomplete application as a draft', saved && listed ? 'PASS' : 'PARTIAL',
        saved ? `“Draft saved” shown; draft ${appNumber} ${listed ? 'is listed' : 'NOT found'} on /student/apply.` : `No "Draft saved" confirmation; list text: ${listText.slice(0, 300)}`,
        { note: `Application: ${appNumber}; URL: ${appUrl}` })

      // Continue the same draft through steps 2–4 with diagnostics
      await page.goto(appUrl, { waitUntil: 'networkidle', timeout: 60000 })
      await page.waitForTimeout(1500)
      const stepOf = async () => {
        const tx = await bodyText(page)
        const s = tx.match(/Step (\d) —/i)
        return { step: s ? Number(s[1]) : -1, text: tx }
      }
      // Step 1 -> 2
      await page.click('button:has-text("Continue")')
      await page.waitForTimeout(1000)
      let cur = await stepOf()
      // Step 2
      if (cur.step === 2) {
        await page.fill('input[type="email"]', STUDENT.email)
        await page.fill('input[placeholder="9876543210"]', '9876543210')
        await page.fill('input[placeholder="560064"]', '560064')
        await page.fill('input[placeholder="Karnataka"]', 'Karnataka')
        await page.fill('input[placeholder="Bengaluru"]', 'Bengaluru')
        await page.fill('textarea[placeholder="House no., street, area"]', '12, Test Street, Test Area')
        await page.click('button:has-text("Continue")')
        await page.waitForTimeout(1000)
        cur = await stepOf()
      }
      // Step 3
      if (cur.step === 3) {
        await page.locator('select').first().selectOption({ label: 'Class 12' })
        await page.fill('input[placeholder="2026"]', '2026')
        await page.fill('input[placeholder="School / college name"]', 'Test PU College')
        await page.fill('input[placeholder="e.g. Karnataka PU Board"]', 'Karnataka PU Board')
        await page.fill('input[placeholder="e.g. 540"]', '510')
        await page.fill('input[placeholder="e.g. 600"]', '600')
        await page.click('button:has-text("Continue")')
        await page.waitForTimeout(1000)
        cur = await stepOf()
      }
      // Step 4 — programme select: log the actual options first
      let step4diag = ''
      if (cur.step === 4) {
        const progSel = page.locator('select').first()
        const opts = await progSel.locator('option').allTextContents()
        step4diag = `Programme select options (${opts.length}): ${opts.join(' | ').slice(0, 300)}`
        const hit = opts.find((o) => /Computer Science & Engineering/i.test(o))
        if (hit) await progSel.selectOption({ label: hit })
        await page.waitForTimeout(600)
        await page.click('button:has-text("Continue")')
        await page.waitForTimeout(1200)
        cur = await stepOf()
      }
      if (cur.step !== 5) {
        const errTxt = (cur.text.match(/is required\.|Please select[^\.]*\.|must be[^\.]*\./gi) || []).join(' | ')
        rec('TC11', 'Upload a valid PDF document', 'FAIL',
          `Flow stalled at step ${cur.step} instead of reaching Step 5 Documents. ${step4diag} Visible validation text: ${errTxt || '(none)'} — page excerpt: ${cur.text.slice(0, 300)}`)
        rec('TC12', 'Upload an unsupported file type (.txt)', 'BLOCKED', 'Could not reach Step 5 Documents, so no upload control was available.')
        rec('TC13', 'Submit a complete application', 'BLOCKED', 'Could not reach Step 5 Documents, so the application could not be completed.')
      } else {
        // TC12 first (invalid type)
        const fileInputs = page.locator('input[type="file"]')
        const nInputs = await fileInputs.count()
        await fileInputs.nth(0).setInputFiles(DIR + 'e2e-test-doc.txt')
        await page.waitForTimeout(1500)
        const t12 = await bodyText(page)
        const rejMsg = (t12.match(/Only JPG, PNG or PDF files are allowed\./) || [''])[0]
        rec('TC12', 'Upload an unsupported file type (.txt)', rejMsg ? 'PASS' : 'FAIL',
          rejMsg ? `Rejected with message: "${rejMsg}"` : `No rejection message; page text: ${t12.slice(0, 300)}`,
          { note: `File inputs on Step 5: ${nInputs} (expected 6 document types). ${step4diag}` })

        // TC11: upload the real PDF to all 5 required slots
        let uploaded = 0
        for (let i = 0; i < 5; i++) {
          await fileInputs.nth(i).setInputFiles(DIR + 'e2e-test-doc.pdf')
          await page.waitForTimeout(3000)
          const tt = await bodyText(page)
          if (/e2e-test-doc\.pdf/i.test(tt)) uploaded++
        }
        const t11 = await bodyText(page)
        rec('TC11', 'Upload a valid PDF document', uploaded === 5 ? 'PASS' : (uploaded > 0 ? 'PARTIAL' : 'FAIL'),
          `Uploaded the test PDF to ${uploaded}/5 required document slots (Photograph, Signature, Identity Proof, Marks Card, Transfer Certificate). File name visible: ${/e2e-test-doc\.pdf/i.test(t11)}.`,
          { note: `Page excerpt: ${t11.slice(0, 250)}` })

        // TC13: review + submit
        await page.click('button:has-text("Continue")')
        await page.waitForTimeout(1200)
        cur = await stepOf()
        if (cur.step !== 6) {
          rec('TC13', 'Submit a complete application', 'FAIL', `After Step 5 Continue, landed on step ${cur.step} not Step 6 Review; text: ${cur.text.slice(0, 300)}`)
        } else {
          await page.click('button:has-text("Continue")')
          await page.waitForTimeout(1200)
          cur = await stepOf()
          if (cur.step !== 7) {
            rec('TC13', 'Submit a complete application', 'FAIL', `After Step 6 Continue, landed on step ${cur.step} not Step 7 Submit; text: ${cur.text.slice(0, 300)}`)
          } else {
            const step7Text = cur.text
            await page.click('button:has-text("Submit Application")')
            await page.waitForTimeout(1500)
            const confirmVisible = /Confirm submission/i.test(await bodyText(page))
            if (confirmVisible) {
              await page.click('button:has-text("Yes, Submit Application")')
              await page.waitForTimeout(4000)
            }
            const doneText = await bodyText(page)
            const submitted = /submitted/i.test(doneText) && !/Step 7 — Submit/i.test(doneText)
            const numMatch = doneText.match(/ADM\d{4}-\d+/)
            if (numMatch) appNumber = numMatch[0]
            rec('TC13', 'Submit a complete application', submitted && !!numMatch ? 'PASS' : 'FAIL',
              submitted ? `Application submitted; reference number shown: ${numMatch ? numMatch[0] : '(none)'}; confirmation dialog appeared: ${confirmVisible}.`
                : `After submit, page text: ${doneText.slice(0, 400)}`,
              { note: `Step 7 text mentioned fee/payment: ${/pay|₹500|fee/i.test(step7Text)}; application number: ${appNumber || 'not captured'}; URL: ${page.url()}` })
          }
        }
      }
    }
  }

  // ============ TC14 — cross-student access via REST (RLS), with correct app number ============
  {
    const page = studentPage
    await page.goto(BASE + '/student/track', { waitUntil: 'networkidle', timeout: 60000 })
    await page.waitForTimeout(1200)
    const sb = await getSb(page)
    if (!sb.token || !sb.url || !sb.anonKey) {
      rec('TC14', "Student attempts to access another student's application", 'BLOCKED',
        `Could not extract Supabase session/config (token=${!!sb.token}, url=${!!sb.url}, anonKey=${!!sb.anonKey}).`)
    } else {
      const headers = { apikey: sb.anonKey, Authorization: `Bearer ${sb.token}` }
      const list = await page.request.get(`${sb.url}/rest/v1/applications?select=id,application_number,student_id`, { headers })
      const listBody = await list.text()
      let rows = []
      try { rows = JSON.parse(listBody) } catch { /* not json */ }
      const foreign = rows.filter((r) => r.student_id && r.student_id !== sb.userId)
      const ownApp = rows.find((r) => r.application_number === appNumber)
      const randomId = '00000000-0000-4000-8000-000000000000'
      const one = await page.request.get(`${sb.url}/rest/v1/applications?select=id,application_number&id=eq.${randomId}`, { headers })
      const oneBody = (await one.text()).slice(0, 200)
      rec('TC14', "Student attempts to access another student's application",
        foreign.length === 0 ? 'PASS' : 'FAIL',
        `REST list as demo student returned ${rows.length} application row(s), ${foreign.length} belonging to another student. ` +
        `Own application ${appNumber || '(unknown)'} ${ownApp ? 'IS visible (expected)' : 'was NOT in the list'}. ` +
        `Direct fetch of a foreign/random id → HTTP ${one.status()}, body: ${oneBody}.`,
        { note: `List HTTP ${list.status()}; rows: ${rows.map((r) => r.application_number).join(', ') || '(none)'}` })
    }
  }

  // ============ TC15 — officer status change, then student view ============
  {
    let officerChanged = false
    if (!appNumber) {
      rec('TC15', 'Officer updates an application status', 'BLOCKED', 'No submitted application number from TC13.')
    } else {
      const { ctx, page } = await newPage()
      const url = await login(page, OFFICER.email, OFFICER.pw)
      if (!url.includes('/officer')) {
        rec('TC15', 'Officer updates an application status', 'FAIL', `Officer login did not reach /officer; URL: ${url}`)
      } else {
        await page.goto(BASE + '/officer/review', { waitUntil: 'networkidle', timeout: 60000 })
        await page.waitForTimeout(1500)
        const rowLink = page.locator(`tr:has-text("${appNumber}") a[href*="/officer/review/"]`).first()
        if (!(await rowLink.count())) {
          const queueText = await bodyText(page)
          rec('TC15', 'Officer updates an application status', 'FAIL', `${appNumber} not found in the officer review queue. Queue text: ${queueText.slice(0, 300)}`)
        } else {
          await rowLink.click()
          await page.waitForTimeout(2000)
          const t = await bodyText(page)
          if (!t.includes(appNumber)) {
            rec('TC15', 'Officer updates an application status', 'FAIL', `Opened review page but ${appNumber} not shown; text: ${t.slice(0, 300)}`)
          } else {
            await page.click('button:has-text("Mark verified")')
            await page.waitForTimeout(3500)
            const t2 = await bodyText(page)
            const changed = /status changed to verified/i.test(t2)
            officerChanged = changed
            rec('TC15', 'Officer updates an application status', changed ? 'PASS' : 'FAIL',
              changed ? `Officer clicked "Mark verified" on ${appNumber}; notice: "Application status changed to Verified."`
                : `Clicked "Mark verified" on ${appNumber} but no confirmation notice; text: ${t2.slice(0, 350)}`)
          }
        }
      }
      await ctx.close()

      if (officerChanged) {
        const page = studentPage
        await page.goto(BASE + '/student/track', { waitUntil: 'networkidle', timeout: 60000 })
        await page.waitForTimeout(1500)
        const t = await bodyText(page)
        const showsVerified = t.includes(appNumber) && /verified/i.test(t)
        rec('TC15-STUDENT-VIEW', 'Updated status visible to the student', showsVerified ? 'PASS' : 'FAIL',
          showsVerified ? `On /student/track, ${appNumber} now shows Verified.` : `On /student/track, ${appNumber} present: ${t.includes(appNumber)}; text: ${t.slice(0, 400)}`)
      }
    }
  }

  await studentCtx.close()
} catch (e) {
  console.error('SCRIPT ERROR:', e)
  results.push({ id: 'SCRIPT', scenario: 'script error', status: 'FAIL', actual: String(e && e.stack || e), date: '2026-12-10' })
} finally {
  await browser.close()
}

fs.writeFileSync(DIR + 'e2e-results-round2.json', JSON.stringify({ runAt: new Date().toISOString(), freshEmail: FRESH_EMAIL, appNumber, appUrl, results }, null, 2))
console.log('\n=== SUMMARY ===')
const counts = {}
for (const r of results) counts[r.status] = (counts[r.status] || 0) + 1
console.log(counts)
console.log('freshEmail:', FRESH_EMAIL, '| appNumber:', appNumber, '| appUrl:', appUrl)
console.log('Results written to e2e-results-round2.json')
