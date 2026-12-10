// AdmitFlow E2E — ROUND 3 (final follow-ups).
// - TC01: one more registration attempt (round 2 hit Supabase's email rate limit).
// - TC15: officer MUST sign in via /staff-login (round 2 wrongly used /login,
//   which routes to the student portal). Then verify on /student/track.
import { chromium } from 'playwright-core'
import fs from 'node:fs'

const BASE = 'https://admitflow-gamma.vercel.app'
const DIR = new URL('./', import.meta.url).pathname
const TS = Date.now()
const FRESH_EMAIL = `e2e-${TS}@admitflowtest.com`
const FRESH_PW = process.env.E2E_FRESH_PW
const STUDENT = { email: 'student@admitflow.demo', pw: process.env.E2E_STUDENT_PW }
const OFFICER = { email: 'officer@admitflow.demo', pw: process.env.E2E_OFFICER_PW }
const APP_NUMBER = 'ADM2026-3478' // submitted by the demo student in round 2 (TC13)

const results = []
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
async function newPage() {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  return { ctx, page: await ctx.newPage() }
}

try {
  // ---- TC01 retry ----
  {
    const { ctx, page } = await newPage()
    await page.goto(BASE + '/register', { waitUntil: 'networkidle', timeout: 60000 })
    await page.waitForTimeout(800)
    await page.fill('input[placeholder="As on your marks card"]', 'E2E Tester Three')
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
        `Registration accepted ${FRESH_EMAIL}; page shows "Check your email to verify" — account sits unconfirmed (no mailbox available to this tester), so sign-in after registration could not be completed.`,
        { note: 'Earlier attempts hit Supabase "email rate limit exceeded" and @example.com rejection; this attempt got through.' })
    } else if (err) {
      rec('TC01', 'Register with valid student details', 'FAIL',
        `Registration of ${FRESH_EMAIL} rejected with error: "${err}"`,
        { note: '"permission denied for table profiles" would mean the sign-up profiles upsert fails as anon (same root cause as TC02). "email rate limit exceeded" would mean Supabase is still rate-limiting sign-ups.' })
    } else {
      rec('TC01', 'Register with valid student details', 'PARTIAL', `Form submitted; page text: ${t.slice(0, 300)}`)
    }
    await ctx.close()
  }

  // ---- TC15 via /staff-login ----
  let officerChanged = false
  {
    const { ctx, page } = await newPage()
    await page.goto(BASE + '/staff-login', { waitUntil: 'networkidle', timeout: 60000 })
    await page.waitForTimeout(800)
    await page.fill('input[type="email"]', OFFICER.email)
    await page.fill('input[type="password"]', OFFICER.pw)
    await page.click('button[type="submit"]')
    await page.waitForTimeout(6000)
    const url = page.url()
    if (!url.includes('/officer')) {
      const t = await bodyText(page)
      rec('TC15', 'Officer updates an application status', 'FAIL',
        `Officer sign-in via /staff-login landed on ${url} instead of /officer. Page text: ${t.slice(0, 300)}`)
    } else {
      await page.goto(BASE + '/officer/review', { waitUntil: 'networkidle', timeout: 60000 })
      await page.waitForTimeout(1500)
      const rowLink = page.locator(`tr:has-text("${APP_NUMBER}") a[href*="/officer/review/"]`).first()
      if (!(await rowLink.count())) {
        const q = await bodyText(page)
        rec('TC15', 'Officer updates an application status', 'FAIL', `${APP_NUMBER} not found in the officer review queue. Queue text: ${q.slice(0, 300)}`)
      } else {
        await rowLink.click()
        await page.waitForTimeout(2500)
        const t = await bodyText(page)
        const before = (t.match(/Status[^.]{0,40}/i) || [''])[0]
        if (!t.includes(APP_NUMBER)) {
          rec('TC15', 'Officer updates an application status', 'FAIL', `Opened review page but ${APP_NUMBER} not shown; text: ${t.slice(0, 300)}`)
        } else {
          await page.click('button:has-text("Mark verified")')
          await page.waitForTimeout(4000)
          const t2 = await bodyText(page)
          const changed = /status changed to verified/i.test(t2)
          officerChanged = changed
          rec('TC15', 'Officer updates an application status', changed ? 'PASS' : 'FAIL',
            changed ? `Officer clicked "Mark verified" on ${APP_NUMBER}; notice shown: "Application status changed to Verified."`
              : `Clicked "Mark verified" on ${APP_NUMBER} but no confirmation notice; text: ${t2.slice(0, 400)}`,
            { note: `Status line before change: "${before}"` })
        }
      }
    }
    await ctx.close()

    if (officerChanged) {
      const { ctx, page } = await newPage()
      await page.goto(BASE + '/login', { waitUntil: 'networkidle', timeout: 60000 })
      await page.waitForTimeout(800)
      await page.fill('input[type="email"]', STUDENT.email)
      await page.fill('input[type="password"]', STUDENT.pw)
      await page.click('button[type="submit"]')
      await page.waitForTimeout(6000)
      await page.goto(BASE + '/student/track', { waitUntil: 'networkidle', timeout: 60000 })
      await page.waitForTimeout(2000)
      const t = await bodyText(page)
      const showsVerified = t.includes(APP_NUMBER) && /verified/i.test(t)
      rec('TC15-STUDENT-VIEW', 'Updated status visible to the student', showsVerified ? 'PASS' : 'FAIL',
        showsVerified ? `On /student/track, ${APP_NUMBER} now shows Verified.` : `On /student/track, ${APP_NUMBER} present: ${t.includes(APP_NUMBER)}; text: ${t.slice(0, 400)}`)
      await ctx.close()
    }
  }
} catch (e) {
  console.error('SCRIPT ERROR:', e)
  results.push({ id: 'SCRIPT', scenario: 'script error', status: 'FAIL', actual: String((e && e.stack) || e), date: '2026-12-10' })
} finally {
  await browser.close()
}

fs.writeFileSync(DIR + 'e2e-results-round3.json', JSON.stringify({ runAt: new Date().toISOString(), freshEmail: FRESH_EMAIL, appNumber: APP_NUMBER, results }, null, 2))
console.log('\n=== SUMMARY ===')
const counts = {}
for (const r of results) counts[r.status] = (counts[r.status] || 0) + 1
console.log(counts)
console.log('freshEmail:', FRESH_EMAIL)
console.log('Results written to e2e-results-round3.json')
