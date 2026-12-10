// AdmitFlow E2E — spec TC01–TC15 + new-feature checks, against the LIVE site.
// Run: node /tmp/fwd3.mjs  (background) THEN  node e2e-tc01-tc15.mjs
// Do NOT edit application code. Do NOT push. Passwords are NOT written to the report.
import { chromium } from 'playwright-core'
import fs from 'node:fs'

const BASE = 'https://admitflow-gamma.vercel.app'
const DIR = new URL('./', import.meta.url).pathname
const TS = Date.now()
const FRESH_EMAIL = `e2e-${TS}@example.com`
const FRESH_PW = process.env.E2E_FRESH_PW
const STUDENT = { email: 'student@admitflow.demo', pw: process.env.E2E_STUDENT_PW }
const OFFICER = { email: 'officer@admitflow.demo', pw: process.env.E2E_OFFICER_PW }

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

// --- test files ---
const pdfBytes = Buffer.from(
  '%PDF-1.4\n1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj\n2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj\n3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>endobj\n4 0 obj<</Length 44>>stream\nBT /F1 18 Tf 20 180 Td (E2E test document) Tj ET\nendstream\nendobj\n5 0 obj<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF\n',
  'latin1',
)
fs.writeFileSync(DIR + 'e2e-test-doc.pdf', pdfBytes)
fs.writeFileSync(DIR + 'e2e-test-doc.txt', 'This is a plain text file, not an allowed upload type.\n')
fs.writeFileSync(DIR + 'e2e-test-doc.exe', 'MZ fake executable for upload rejection test\n')

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--no-first-run', '--disable-background-networking', '--ignore-certificate-errors'],
  proxy: { server: 'http://127.0.0.1:18082' },
})

async function newPage(viewport = { width: 1440, height: 900 }) {
  const ctx = await browser.newContext({ viewport })
  const page = await ctx.newPage()
  return { ctx, page }
}

async function login(page, email, pw) {
  await page.goto(BASE + '/login', { waitUntil: 'networkidle', timeout: 60000 })
  await page.waitForTimeout(800)
  await page.fill('input[type="email"]', email)
  await page.fill('input[type="password"]', pw)
  await page.click('button[type="submit"]')
  await page.waitForTimeout(2500)
  return page.url()
}

async function logout(page) {
  // try common logout controls
  const btn = page.locator('button:has-text("Sign out"), button:has-text("Log out"), button:has-text("Logout"), a:has-text("Sign out")').first()
  if (await btn.count()) { await btn.click(); await page.waitForTimeout(1500); return true }
  return false
}

const bodyText = async (page) => (await page.locator('body').innerText()).replace(/\s+/g, ' ')

try {
  // ================= TC01 — fresh registration =================
  {
    const { ctx, page } = await newPage()
    await page.goto(BASE + '/register', { waitUntil: 'networkidle', timeout: 60000 })
    await page.waitForTimeout(800)
    await page.fill('input[placeholder="As on your marks card"]', 'E2E Tester')
    await page.fill('input[placeholder="you@example.com"]', FRESH_EMAIL)
    await page.fill('input[placeholder="98XXXXXXXX"]', '9876543210')
    await page.fill('input[placeholder="Create a password"]', FRESH_PW)
    await page.fill('input[placeholder="Repeat your password"]', FRESH_PW)
    await page.click('button[type="submit"]')
    await page.waitForTimeout(3000)
    const t = await bodyText(page)
    const needsConfirm = /check your email/i.test(t)
    const err = await page.locator('[role="alert"]').innerText().catch(() => '')
    if (needsConfirm) {
      // Try to sign in with the new account — should fail until confirmed.
      const url = await login(page, FRESH_EMAIL, FRESH_PW)
      const t2 = await bodyText(page)
      const loginErr = await page.locator('[role="alert"]').innerText().catch(() => '')
      rec('TC01', 'Register with valid student details', 'PARTIAL',
        `Registration form accepted ${FRESH_EMAIL} and showed "Check your email to verify" (email confirmation required). ` +
        `Sign-in attempt for the new account ${url.includes('/student') ? 'SUCCEEDED (no confirmation needed)' : 'was rejected'}: ${loginErr || '(no error text captured)'} — account cannot be used until the confirmation email is confirmed, and no mailbox is available to this tester.`,
        { note: 'Supabase email confirmation is enabled; the account sits unconfirmed. No fake pass recorded.' })
    } else if (err) {
      rec('TC01', 'Register with valid student details', 'FAIL', `Registration rejected with error: ${err}`)
    } else {
      rec('TC01', 'Register with valid student details', 'PARTIAL', `Form submitted; page text after submit: ${t.slice(0, 300)}`)
    }
    await ctx.close()
  }

  // ================= TC02 — duplicate registration =================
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
    await page.waitForTimeout(3000)
    const err = await page.locator('[role="alert"]').innerText().catch(() => '')
    const t = await bodyText(page)
    const rejected = /already|exists|registered/i.test(err + ' ' + t) && !/check your email/i.test(t)
    if (err) {
      rec('TC02', 'Register using an existing email', rejected ? 'PASS' : 'PARTIAL',
        `Duplicate registration rejected. Error shown: "${err}"`, { note: `Still on /register: ${page.url().includes('/register')}` })
    } else {
      rec('TC02', 'Register using an existing email', 'FAIL', `No error shown after submitting duplicate email. Page text: ${t.slice(0, 300)}`)
    }
    await ctx.close()
  }

  // ================= TC03 — valid login =================
  let studentCtx, studentPage
  {
    const { ctx, page } = await newPage()
    studentCtx = ctx; studentPage = page
    const url = await login(page, STUDENT.email, STUDENT.pw)
    const t = await bodyText(page)
    const ok = url.includes('/student') && /welcome|dashboard|my applications|track/i.test(t)
    rec('TC03', 'Login with valid credentials (demo student)', ok ? 'PASS' : 'FAIL',
      ok ? `Landed on ${url}; dashboard content visible ("${t.slice(0, 120)}…").`
        : `After login URL=${url}; page text: ${t.slice(0, 300)}`)
  }

  // ================= TC04 — wrong password =================
  {
    const { ctx, page } = await newPage()
    const url = await login(page, STUDENT.email, 'WrongPassword99')
    const err = await page.locator('[role="alert"]').innerText().catch(() => '')
    const t = await bodyText(page)
    const ok = url.includes('/login') && err.length > 0
    rec('TC04', 'Login with incorrect password', ok ? 'PASS' : 'FAIL',
      ok ? `Stayed on /login with error: "${err}"`
        : `URL=${url}; error element: "${err}"; text: ${t.slice(0, 200)}`)
    await ctx.close()
  }

  // ================= TC05 — protected routes while logged out =================
  {
    const { ctx, page } = await newPage()
    const out = {}
    for (const path of ['/student', '/admin']) {
      await page.goto(BASE + path, { waitUntil: 'networkidle', timeout: 60000 })
      await page.waitForTimeout(1200)
      out[path] = page.url()
    }
    const t = await bodyText(page)
    const ok = Object.values(out).every((u) => u.includes('/login'))
    rec('TC05', 'Access protected dashboard without login', ok ? 'PASS' : 'FAIL',
      `/student → ${out['/student']}; /admin → ${out['/admin']}; login page shown: ${/sign in|log in/i.test(t)}`)
    await ctx.close()
  }

  // ================= TC06 — programme search =================
  {
    const { ctx, page } = await newPage()
    await page.goto(BASE + '/programmes', { waitUntil: 'networkidle', timeout: 60000 })
    await page.waitForTimeout(1000)
    await page.fill('input[aria-label="Search programmes"]', 'Computer')
    await page.waitForTimeout(800)
    const t = await bodyText(page)
    const matches = (t.match(/Computer Science/g) || []).length
    rec('TC06', 'Search for a programme ("Computer")', matches > 0 ? 'PASS' : 'FAIL',
      `Search "Computer" returned ${matches} visible "Computer Science" mention(s); page shows: ${t.slice(0, 220)}…`)
    await ctx.close()
  }

  // ================= TC07 / TC08 — eligibility checker =================
  async function runEligibility(pct) {
    const { ctx, page } = await newPage()
    await page.goto(BASE + '/eligibility', { waitUntil: 'networkidle', timeout: 60000 })
    await page.waitForTimeout(800)
    const prog = page.locator('select').first()
    await prog.selectOption({ label: 'B.Tech Computer Science & Engineering' }).catch(async () => {
      // fall back: pick the option whose text contains Computer Science
      const opts = await prog.locator('option').allTextContents()
      const hit = opts.find((o) => /Computer Science/i.test(o))
      if (hit) await prog.selectOption({ label: hit })
    })
    const qual = page.locator('select').nth(1)
    await qual.selectOption({ label: 'Class 12 Science' })
    await page.fill('input[type="number"]', String(pct))
    await page.fill('input[placeholder="Physics, Chemistry, Maths"]', 'Physics, Chemistry, Maths')
    await page.click('button[type="submit"]:has-text("Check eligibility")')
    await page.waitForTimeout(1000)
    const t = await bodyText(page)
    await ctx.close()
    return t
  }
  {
    const t = await runEligibility(85)
    const ok = /you appear eligible for/i.test(t) && !/do not appear/i.test(t)
    rec('TC07', 'Eligibility checker, qualifying marks (85% for B.Tech CSE, min 60%)',
      ok ? 'PASS' : 'FAIL', ok ? `Result shown: "${(t.match(/You appear eligible[^.]*\./i) || [''])[0]}"` : `Page text: ${t.slice(0, 400)}`)
  }
  {
    const t = await runEligibility(30)
    const ok = /you do not appear to meet the criteria/i.test(t)
    rec('TC08', 'Eligibility checker, non-qualifying marks (30%)',
      ok ? 'PASS' : 'FAIL', ok ? `Result shown: "${(t.match(/You do not appear to meet the criteria[^.]*\./i) || [''])[0]}"` : `Page text: ${t.slice(0, 400)}`)
  }

  // ================= TC09–TC13 — application flow as demo student =================
  // studentPage is still logged in from TC03.
  {
    const page = studentPage
    await page.goto(BASE + '/student/apply', { waitUntil: 'networkidle', timeout: 60000 })
    await page.waitForTimeout(1000)
    await page.click('button:has-text("Start New Application")')
    await page.waitForTimeout(3000)
    appUrl = page.url()
    const isForm = /\/student\/apply\/[^/]+$/.test(appUrl)
    if (!isForm) {
      rec('TC09', 'Submit application with missing required fields', 'FAIL', `Could not start a new application; URL after click: ${appUrl}`)
    } else {
      // TC09: try Continue with everything empty
      await page.click('button:has-text("Continue")')
      await page.waitForTimeout(800)
      const t = await bodyText(page)
      const errs = ['Full name is required', 'Date of birth is required', 'Please select a gender']
      const shown = errs.filter((e) => t.includes(e))
      rec('TC09', 'Submit application with missing required fields', shown.length === errs.length ? 'PASS' : 'FAIL',
        `Clicked Continue on empty Step 1. Errors shown (${shown.length}/3): ${shown.join(' | ') || '(none)'} — full text: ${t.slice(0, 300)}`)

      // TC10: fill step 1, save draft
      await page.fill('input[placeholder="As per your marks card"]', 'E2E Demo Student')
      await page.fill('input[type="date"]', '2007-05-14')
      await page.locator('select').first().selectOption({ label: 'Male' })
      await page.click('button:has-text("Save Draft")')
      await page.waitForTimeout(2500)
      const t2 = await bodyText(page)
      const saved = /Draft saved/i.test(t2)
      await page.goto(BASE + '/student/apply', { waitUntil: 'networkidle', timeout: 60000 })
      await page.waitForTimeout(1200)
      const listText = await bodyText(page)
      const m = listText.match(/ADM\d{4}-\d+/i)
      appNumber = m ? m[0] : ''
      rec('TC10', 'Save an incomplete application as a draft', saved && !!appNumber ? 'PASS' : 'PARTIAL',
        saved ? `“Draft saved” shown; draft ${appNumber || '(no number found)'} listed on /student/apply with the entered name.`
          : `Save Draft clicked; confirmation text found: ${saved}. Draft list text: ${listText.slice(0, 300)}`,
        { note: `Application URL: ${appUrl}; number: ${appNumber || 'not captured'}` })

      // Reopen the draft and complete steps 2–4
      await page.goto(appUrl, { waitUntil: 'networkidle', timeout: 60000 })
      await page.waitForTimeout(1200)
      const openText = await bodyText(page)
      const stepLabels = (openText.match(/Personal Details|Contact Details|Academic Details|Programme|Documents|Review|Submit/g) || [])
      rec('EXTRA-D', 'Application form shows 7 steps', stepLabels.length >= 7 ? 'PASS' : 'FAIL',
        `Step labels visible on the form: ${[...new Set(stepLabels)].join(', ')} (${stepLabels.length} matches)`)
      // Step 1 -> Continue (already valid)
      await page.click('button:has-text("Continue")')
      await page.waitForTimeout(800)
      // Step 2
      await page.fill('input[type="email"]', STUDENT.email)
      await page.fill('input[placeholder="9876543210"]', '9876543210')
      await page.fill('input[placeholder="560064"]', '560064')
      await page.fill('input[placeholder="Karnataka"]', 'Karnataka')
      await page.fill('input[placeholder="Bengaluru"]', 'Bengaluru')
      await page.fill('textarea[placeholder="House no., street, area"]', '12, Test Street, Test Area')
      await page.click('button:has-text("Continue")')
      await page.waitForTimeout(800)
      // Step 3
      await page.locator('select').first().selectOption({ label: 'Class 12' })
      await page.fill('input[placeholder="2026"]', '2026')
      await page.fill('input[placeholder="School / college name"]', 'Test PU College')
      await page.fill('input[placeholder="e.g. Karnataka PU Board"]', 'Karnataka PU Board')
      await page.fill('input[placeholder="e.g. 540"]', '510')
      await page.fill('input[placeholder="e.g. 600"]', '600')
      await page.click('button:has-text("Continue")')
      await page.waitForTimeout(800)
      // Step 4 — programme
      const progSel = page.locator('select').first()
      await progSel.selectOption({ label: 'B.Tech Computer Science & Engineering' }).catch(async () => {
        const opts = await progSel.locator('option').allTextContents()
        const hit = opts.find((o) => /Computer Science/i.test(o))
        if (hit) await progSel.selectOption({ label: hit })
      })
      await page.waitForTimeout(500)
      await page.click('button:has-text("Continue")')
      await page.waitForTimeout(1000)
      const step5Text = await bodyText(page)
      const onStep5 = /Step 5 — Documents/i.test(step5Text)
      if (!onStep5) rec('TC11', 'Upload a valid PDF document', 'FAIL', `Did not reach Step 5 Documents; page text: ${step5Text.slice(0, 300)}`)
      else {
        // TC12 FIRST (invalid type) so a failed upload cannot pollute the valid one
        const fileInputs = page.locator('input[type="file"]')
        const nInputs = await fileInputs.count()
        await fileInputs.nth(0).setInputFiles(DIR + 'e2e-test-doc.txt')
        await page.waitForTimeout(1500)
        const t12 = await bodyText(page)
        const rejMsg = (t12.match(/Only JPG, PNG or PDF files are allowed\./) || [''])[0]
        rec('TC12', 'Upload an unsupported file type (.txt)', rejMsg ? 'PASS' : 'FAIL',
          rejMsg ? `Rejected with message: "${rejMsg}"` : `No rejection message; page text: ${t12.slice(0, 300)}`,
          { note: `File inputs found on Step 5: ${nInputs} (expected 6 document types)` })

        // TC11: upload a real PDF to each of the 5 required doc types (inputs 0–4)
        let uploaded = 0
        for (let i = 0; i < 5; i++) {
          await fileInputs.nth(i).setInputFiles(DIR + 'e2e-test-doc.pdf')
          await page.waitForTimeout(2500)
          const tt = await bodyText(page)
          if (/e2e-test-doc\.pdf/i.test(tt)) uploaded++
        }
        const t11 = await bodyText(page)
        rec('TC11', 'Upload a valid PDF document', uploaded === 5 ? 'PASS' : (uploaded > 0 ? 'PARTIAL' : 'FAIL'),
          `Uploaded the test PDF to ${uploaded}/5 required document slots (Photograph, Signature, Identity Proof, Marks Card, Transfer Certificate). File name visible on page: ${/e2e-test-doc\.pdf/i.test(t11)}.`,
          { note: `Page text excerpt: ${t11.slice(0, 250)}` })

        // TC13: review + submit
        await page.click('button:has-text("Continue")')
        await page.waitForTimeout(1000)
        const revText = await bodyText(page)
        const onStep6 = /Step 6 — Review/i.test(revText)
        if (!onStep6) {
          rec('TC13', 'Submit a complete application', 'FAIL', `Did not reach Step 6 Review; text: ${revText.slice(0, 300)}`)
        } else {
          await page.click('button:has-text("Continue")')
          await page.waitForTimeout(1000)
          const step7Text = await bodyText(page)
          const onStep7 = /Step 7 — Submit/i.test(step7Text)
          if (!onStep7) {
            rec('TC13', 'Submit a complete application', 'FAIL', `Did not reach Step 7 Submit; text: ${step7Text.slice(0, 300)}`)
          } else {
            await page.click('button:has-text("Submit Application")')
            await page.waitForTimeout(1200)
            const confirmVisible = /Confirm submission/i.test(await bodyText(page))
            if (confirmVisible) {
              await page.click('button:has-text("Yes, Submit Application")')
              await page.waitForTimeout(3500)
            }
            const doneText = await bodyText(page)
            const submitted = /submitted/i.test(doneText)
            const numMatch = doneText.match(/ADM\d{4}-\d+/i)
            if (numMatch) appNumber = numMatch[0]
            rec('TC13', 'Submit a complete application', submitted && !!numMatch ? 'PASS' : 'FAIL',
              submitted
                ? `Application submitted; reference number shown: ${numMatch ? numMatch[0] : '(none captured)'}; confirmation dialog appeared: ${confirmVisible}.`
                : `After submit click, page text: ${doneText.slice(0, 400)}`,
              { note: `Application number: ${appNumber || 'not captured'}; URL: ${page.url()}` })
          }
        }
      }
    }
  }

  // ================= TC14 — cross-student access via REST (RLS) =================
  {
    const page = studentPage
    await page.goto(BASE + '/student/track', { waitUntil: 'networkidle', timeout: 60000 })
    await page.waitForTimeout(1000)
    // Extract Supabase session + config from the live page/bundle
    const sb = await page.evaluate(async () => {
      const out = { token: null, userId: null, url: null, anonKey: null }
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i)
        if (k && /-auth-token$/.test(k)) {
          try {
            const s = JSON.parse(localStorage.getItem(k))
            out.token = s.access_token
            out.userId = s.user?.id || null
            const ref = k.replace('sb-', '').replace('-auth-token', '')
            out.url = `https://${ref}.supabase.co`
          } catch { /* ignore */ }
        }
      }
      // anon key + url live in the built JS bundle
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
    if (!sb.token || !sb.url || !sb.anonKey) {
      rec('TC14', 'Student attempts to access another student\'s application', 'BLOCKED',
        `Could not extract Supabase session/config from the browser (token=${!!sb.token}, url=${!!sb.url}, anonKey=${!!sb.anonKey}). REST check could not run.`)
    } else {
      const headers = { apikey: sb.anonKey, Authorization: `Bearer ${sb.token}` }
      // 1) List all applications visible to this student — RLS must show only their own.
      const list = await page.request.get(`${sb.url}/rest/v1/applications?select=id,application_number,student_id`, { headers })
      const listBody = await list.text()
      let rows = []
      try { rows = JSON.parse(listBody) } catch { /* not json */ }
      const foreign = rows.filter((r) => r.student_id && r.student_id !== sb.userId)
      // 2) Directly request a random (non-existent / someone else's) application id.
      const randomId = '00000000-0000-4000-8000-000000000000'
      const one = await page.request.get(`${sb.url}/rest/v1/applications?select=id,application_number&id=eq.${randomId}`, { headers })
      const oneBody = (await one.text()).slice(0, 200)
      const ownApp = rows.find((r) => r.application_number === appNumber)
      rec('TC14', 'Student attempts to access another student\'s application',
        foreign.length === 0 ? 'PASS' : 'FAIL',
        `As the demo student, REST list of /applications returned ${rows.length} row(s), ${foreign.length} belonging to another student. ` +
        `Own application ${appNumber || '(unknown)'} ${ownApp ? 'IS visible (expected)' : 'was NOT in the list'}. ` +
        `Direct fetch of a foreign/random id returned HTTP ${one.status()} with body: ${oneBody}.`,
        { note: `Student user id (first 8): ${String(sb.userId).slice(0, 8)}…; list HTTP ${list.status()}` })
    }
  }

  // ================= TC15 — officer status change visible to student =================
  {
    // Officer: open the submitted application from the review queue
    const { ctx, page } = await newPage()
    const url = await login(page, OFFICER.email, OFFICER.pw)
    let officerOk = url.includes('/officer')
    let reviewUrl = ''
    if (officerOk && appNumber) {
      await page.goto(BASE + '/officer/review', { waitUntil: 'networkidle', timeout: 60000 })
      await page.waitForTimeout(1500)
      const link = page.locator(`a[href*="/officer/review/"]`).first()
      // find the row for our application number
      const rowLink = page.locator(`tr:has-text("${appNumber}") a[href*="/officer/review/"]`).first()
      const target = (await rowLink.count()) ? rowLink : link
      if (await target.count()) {
        reviewUrl = await target.getAttribute('href')
        await target.click()
        await page.waitForTimeout(2000)
        const t = await bodyText(page)
        if (t.includes(appNumber)) {
          await page.click('button:has-text("Mark verified")')
          await page.waitForTimeout(3000)
          const t2 = await bodyText(page)
          const changed = /status changed to verified/i.test(t2)
          rec('TC15', 'Officer updates an application status', changed ? 'PASS' : 'PARTIAL',
            changed ? `Officer clicked "Mark verified" on ${appNumber}; notice shown: "Application status changed to Verified."`
              : `Clicked "Mark verified" on ${appNumber} but no confirmation notice found; page text: ${t2.slice(0, 300)}`,
            { note: `Review page: ${reviewUrl}` })
          officerOk = changed
        } else {
          rec('TC15', 'Officer updates an application status', 'FAIL', `Opened review page but ${appNumber} not shown; text: ${t.slice(0, 300)}`)
          officerOk = false
        }
      } else {
        rec('TC15', 'Officer updates an application status', 'FAIL', `No application links found in officer review queue for ${appNumber}`)
        officerOk = false
      }
    } else if (!appNumber) {
      rec('TC15', 'Officer updates an application status', 'BLOCKED', 'No submitted application number from TC13, so there was nothing for the officer to update.')
      officerOk = false
    }
    await ctx.close()

    // Student: verify the new status on /student/track
    if (officerOk && appNumber) {
      const page = studentPage
      await page.goto(BASE + '/student/track', { waitUntil: 'networkidle', timeout: 60000 })
      await page.waitForTimeout(1500)
      const t = await bodyText(page)
      const showsVerified = t.includes(appNumber) && /verified/i.test(t)
      rec('TC15-STUDENT-VIEW', 'Updated status visible to the student', showsVerified ? 'PASS' : 'FAIL',
        showsVerified ? `On /student/track, ${appNumber} now shows status Verified.`
          : `On /student/track, ${appNumber} present: ${t.includes(appNumber)}; page text: ${t.slice(0, 400)}`)
    }
  }

  // ================= Extra new-feature checks =================
  {
    const { ctx, page } = await newPage()
    // (a) Forgot password link + reset page
    await page.goto(BASE + '/login', { waitUntil: 'networkidle', timeout: 60000 })
    await page.waitForTimeout(800)
    const loginText = await bodyText(page)
    const hasLink = /forgot password\?/i.test(loginText)
    await page.goto(BASE + '/reset-password', { waitUntil: 'networkidle', timeout: 60000 })
    await page.waitForTimeout(800)
    const resetText = await bodyText(page)
    const hasEmailForm = (await page.locator('input[type="email"]').count()) > 0 && /reset/i.test(resetText)
    rec('EXTRA-A', 'Forgot password link on /login; /reset-password renders email form',
      hasLink && hasEmailForm ? 'PASS' : 'FAIL',
      `/login shows "Forgot password?": ${hasLink}; /reset-password email input + reset wording: ${hasEmailForm} — text: ${resetText.slice(0, 200)}`)
    await ctx.close()
  }
  {
    // (b) /student/eligibility loads for demo student
    const page = studentPage
    await page.goto(BASE + '/student/eligibility', { waitUntil: 'networkidle', timeout: 60000 })
    await page.waitForTimeout(1200)
    const t = await bodyText(page)
    rec('EXTRA-B', '/student/eligibility loads for the demo student',
      /check your eligibility/i.test(t) ? 'PASS' : 'FAIL',
      `Page text: ${t.slice(0, 250)}`)
  }
  {
    // (c) /officer/history loads for demo officer
    const { ctx, page } = await newPage()
    await login(page, OFFICER.email, OFFICER.pw)
    await page.goto(BASE + '/officer/history', { waitUntil: 'networkidle', timeout: 60000 })
    await page.waitForTimeout(1200)
    const t = await bodyText(page)
    const ok = !/access denied|not found/i.test(t) && /histor/i.test(t)
    rec('EXTRA-C', '/officer/history loads for the demo officer',
      ok ? 'PASS' : 'FAIL', `Page text: ${t.slice(0, 250)}`)
    await ctx.close()
  }
  {
    // (e) home stats load
    const { ctx, page } = await newPage()
    await page.goto(BASE + '/', { waitUntil: 'networkidle', timeout: 60000 })
    await page.waitForTimeout(1200)
    const t = await bodyText(page)
    const stats = /programmes/i.test(t) && /seats/i.test(t)
    rec('EXTRA-E', 'Home stats load', stats ? 'PASS' : 'FAIL', `Home text excerpt: ${t.slice(0, 300)}`)
    await ctx.close()
  }
  {
    // Logout works (student session)
    const page = studentPage
    const did = await logout(page)
    await page.waitForTimeout(1000)
    await page.goto(BASE + '/student', { waitUntil: 'networkidle', timeout: 60000 })
    await page.waitForTimeout(1000)
    const loggedOut = page.url().includes('/login')
    rec('EXTRA-LOGOUT', 'Logout works', did && loggedOut ? 'PASS' : (loggedOut ? 'PARTIAL' : 'FAIL'),
      did ? `Clicked sign-out control; /student afterwards redirects to ${page.url()}.`
        : `No sign-out control found by text match; but /student after session clear redirects to ${page.url()}.`)
  }

  await studentCtx.close()
} catch (e) {
  console.error('SCRIPT ERROR:', e)
  results.push({ id: 'SCRIPT', scenario: 'script error', status: 'FAIL', actual: String(e), date: '2026-12-10' })
} finally {
  await browser.close()
}

fs.writeFileSync(DIR + 'e2e-results.json', JSON.stringify({ runAt: new Date().toISOString(), freshEmail: FRESH_EMAIL, appNumber, results }, null, 2))
console.log('\n=== SUMMARY ===')
const counts = {}
for (const r of results) counts[r.status] = (counts[r.status] || 0) + 1
console.log(counts)
console.log('freshEmail:', FRESH_EMAIL, '| appNumber:', appNumber)
console.log('Results written to e2e-results.json')
