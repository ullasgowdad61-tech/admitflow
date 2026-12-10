import { chromium } from 'playwright-core'
const BASE = 'https://admitflow-gamma.vercel.app'
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox','--no-first-run','--disable-background-networking','--ignore-certificate-errors'],
  proxy: { server: 'http://127.0.0.1:18082' } })
async function check(page, name, url) {
  await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 })
  await page.waitForTimeout(1200)
  const m = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, iw: window.innerWidth }))
  console.log(`${name}: hOverflow=${m.sw > m.iw + 1} scrollWidth=${m.sw} innerWidth=${m.iw}`)
}
const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
await check(phone, 'phone-reset-password', BASE + '/reset-password')
await phone.goto(BASE + '/login', { waitUntil: 'networkidle' })
await phone.fill('input[type="email"]', 'student@admitflow.demo')
await phone.fill('input[type="password"]', process.env.E2E_STUDENT_PW)
await phone.click('button[type="submit"]')
await phone.waitForTimeout(6000)
await check(phone, 'phone-student-eligibility', BASE + '/student/eligibility')
await phone.context().clearCookies()
await phone.goto(BASE + '/staff-login', { waitUntil: 'networkidle' })
await phone.fill('input[type="email"]', 'officer@admitflow.demo')
await phone.fill('input[type="password"]', process.env.E2E_OFFICER_PW)
await phone.click('button[type="submit"]')
await phone.waitForTimeout(6000)
await check(phone, 'phone-officer-history', BASE + '/officer/history')
await browser.close()
console.log('DONE')
