// AdmitFlow E2E — ROUND 4: TC15 via the intended workflow.
// RLS only lets an officer see applications ASSIGNED to them, so:
// admin assigns ADM2026-3478 to the demo officer -> officer marks verified ->
// student sees Verified on /student/track.
import { chromium } from 'playwright-core'
import fs from 'node:fs'

const BASE = 'https://admitflow-gamma.vercel.app'
const DIR = new URL('./', import.meta.url).pathname
const STUDENT = { email: 'student@admitflow.demo', pw: process.env.E2E_STUDENT_PW }
const OFFICER = { email: 'officer@admitflow.demo', pw: process.env.E2E_OFFICER_PW }
const ADMIN = { email: 'admin@admitflow.demo', pw: process.env.E2E_ADMIN_PW }
const APP_NUMBER = 'ADM2026-3478'

const results = []
function rec(id, scenario, status, actual, extra = {}) {
  const r = { id, scenario, status, actual, date: '2026-12-10', ...extra }
  results.push(r)
  console.log(`\n[${id}] ${status} — ${actual}`)
  if (extra.note) console.log(`    note: ${extra.note}`)
}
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
async function staffLogin(page, email, pw) {
  await page.goto(BASE + '/staff-login', { waitUntil: 'networkidle', timeout: 60000 })
  await page.waitForTimeout(800)
  await page.fill('input[type="email"]', email)
  await page.fill('input[type="password"]', pw)
  await page.click('button[type="submit"]')
  await page.waitForTimeout(6000)
  return page.url()
}

try {
  // ---- Step 1: admin assigns the application to the demo officer ----
  let assigned = false
  {
    const { ctx, page } = await newPage()
    const url = await staffLogin(page, ADMIN.email, ADMIN.pw)
    if (!url.includes('/admin')) {
      rec('TC15-ASSIGN', 'Admin assigns application to officer (precondition)', 'FAIL', `Admin sign-in via /staff-login landed on ${url}.`)
    } else {
      await page.goto(BASE + '/admin/applications', { waitUntil: 'networkidle', timeout: 60000 })
      await page.waitForTimeout(1500)
      // search for the application number
      const search = page.locator('input[placeholder*="Application no."]').first()
      if (await search.count()) { await search.fill(APP_NUMBER); await page.waitForTimeout(1500) }
      const row = page.locator(`tr:has-text("${APP_NUMBER}")`).first()
      if (!(await row.count())) {
        const t = await bodyText(page)
        rec('TC15-ASSIGN', 'Admin assigns application to officer (precondition)', 'FAIL', `${APP_NUMBER} not found on /admin/applications. Text: ${t.slice(0, 300)}`)
      } else {
        await row.locator('button:has-text("Manage")').first().click()
        await page.waitForTimeout(1200)
        // Assign officer select: the select inside the manage panel (label "Assign officer")
        const assignSel = page.locator('select').last()
        const opts = await assignSel.locator('option').allTextContents()
        const hit = opts.find((o) => /officer@admitflow\.demo/i.test(o))
        if (!hit) {
          rec('TC15-ASSIGN', 'Admin assigns application to officer (precondition)', 'FAIL', `Officer select options: ${opts.join(' | ')} — demo officer not listed.`)
        } else {
          await assignSel.selectOption({ label: hit })
          await page.click('button:has-text("Assign officer")')
          await page.waitForTimeout(3000)
          const t = await bodyText(page)
          assigned = new RegExp(`assigned to ${APP_NUMBER}`, 'i').test(t)
          rec('TC15-ASSIGN', 'Admin assigns application to officer (precondition)', assigned ? 'PASS' : 'FAIL',
            assigned ? `Admin assigned the demo officer to ${APP_NUMBER} (notice shown).` : `After Assign click, notice not found; text: ${t.slice(0, 400)}`,
            { note: `Officer options were: ${opts.join(' | ').slice(0, 200)}` })
        }
      }
    }
    await ctx.close()
  }

  // ---- Step 2: officer marks verified ----
  let officerChanged = false
  if (assigned) {
    const { ctx, page } = await newPage()
    const url = await staffLogin(page, OFFICER.email, OFFICER.pw)
    if (!url.includes('/officer')) {
      rec('TC15', 'Officer updates an application status', 'FAIL', `Officer sign-in via /staff-login landed on ${url}.`)
    } else {
      await page.goto(BASE + '/officer/review', { waitUntil: 'networkidle', timeout: 60000 })
      await page.waitForTimeout(1500)
      const rowLink = page.locator(`tr:has-text("${APP_NUMBER}") a[href*="/officer/review/"]`).first()
      if (!(await rowLink.count())) {
        const q = await bodyText(page)
        rec('TC15', 'Officer updates an application status', 'FAIL', `${APP_NUMBER} still not in the officer review queue after assignment. Queue text: ${q.slice(0, 300)}`)
      } else {
        await rowLink.click()
        await page.waitForTimeout(2500)
        const t = await bodyText(page)
        if (!t.includes(APP_NUMBER)) {
          rec('TC15', 'Officer updates an application status', 'FAIL', `Opened review page but ${APP_NUMBER} not shown; text: ${t.slice(0, 300)}`)
        } else {
          await page.click('button:has-text("Mark verified")')
          await page.waitForTimeout(4000)
          const t2 = await bodyText(page)
          officerChanged = /status changed to verified/i.test(t2)
          rec('TC15', 'Officer updates an application status', officerChanged ? 'PASS' : 'FAIL',
            officerChanged ? `Officer clicked "Mark verified" on ${APP_NUMBER}; notice: "Application status changed to Verified."`
              : `Clicked "Mark verified" on ${APP_NUMBER} but no confirmation notice; text: ${t2.slice(0, 400)}`)
        }
      }
    }
    await ctx.close()
  } else {
    rec('TC15', 'Officer updates an application status', 'BLOCKED', 'Admin assignment step failed, so the officer could not see the application.')
  }

  // ---- Step 3: student sees the new status ----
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
} catch (e) {
  console.error('SCRIPT ERROR:', e)
  results.push({ id: 'SCRIPT', scenario: 'script error', status: 'FAIL', actual: String((e && e.stack) || e), date: '2026-12-10' })
} finally {
  await browser.close()
}

fs.writeFileSync(DIR + 'e2e-results-round4.json', JSON.stringify({ runAt: new Date().toISOString(), appNumber: APP_NUMBER, results }, null, 2))
console.log('\n=== SUMMARY ===')
const counts = {}
for (const r of results) counts[r.status] = (counts[r.status] || 0) + 1
console.log(counts)
console.log('Results written to e2e-results-round4.json')
