import { chromium } from 'playwright-core'
import fs from 'node:fs'

const BASE = 'https://admitflow-gamma.vercel.app'
const OUT = new URL('./shots/', import.meta.url).pathname
fs.mkdirSync(OUT, { recursive: true })

const results = []

async function checkPage(page, name, url) {
  await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 })
  await page.waitForTimeout(1500)
  const m = await page.evaluate(() => {
    const doc = document.documentElement
    const wide = []
    document.querySelectorAll('body *').forEach((el) => {
      const r = el.getBoundingClientRect()
      if (r.width > window.innerWidth + 1 || r.right > window.innerWidth + 1) {
        const cls = (el.className && el.className.baseVal !== undefined ? el.className.baseVal : el.className || '').toString().slice(0, 80)
        wide.push(`${el.tagName}.${cls} w=${Math.round(r.width)} right=${Math.round(r.right)}`)
      }
    })
    return {
      innerWidth: window.innerWidth,
      scrollWidth: doc.scrollWidth,
      hOverflow: doc.scrollWidth > window.innerWidth + 1,
      wide: wide.slice(0, 12),
    }
  })
  const file = `${name}.png`
  await page.screenshot({ path: OUT + file, fullPage: false })
  results.push({ name, url, ...m, shot: file })
  console.log(`${name}: hOverflow=${m.hOverflow} scrollWidth=${m.scrollWidth} wide=${m.wide.length}`)
  if (m.wide.length) m.wide.forEach((w) => console.log('   ' + w))
}

async function login(page, email, password) {
  await page.goto(BASE + '/login', { waitUntil: 'networkidle', timeout: 60000 })
  await page.fill('input[type="email"]', email)
  await page.fill('input[type="password"]', password)
  await page.click('button[type="submit"]')
  await page.waitForTimeout(2500)
}

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: [
    '--no-sandbox',
    '--no-first-run',
    '--disable-background-networking',
    '--disable-component-update',
    '--disable-sync',
    // The sandbox egress proxy re-signs TLS with its own CA, which Chrome
    // does not trust (system cert store is read-only here). Test-only flag.
    '--ignore-certificate-errors',
  ],
  // Chrome talks to a local TCP forwarder (127.0.0.1:18082 -> 198.19.0.1:3128),
  // the sandbox egress proxy. Direct Chrome-to-proxy connections fail.
  proxy: { server: 'http://127.0.0.1:18082' },
})

// --- Phone 390x844 ---
const phone = await browser.newPage({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true })
await checkPage(phone, 'phone-home', BASE + '/')
await checkPage(phone, 'phone-programmes', BASE + '/programmes')
await checkPage(phone, 'phone-login', BASE + '/login')
await login(phone, 'student@admitflow.demo', process.env.E2E_STUDENT_PW)
await checkPage(phone, 'phone-student', BASE + '/student')
await checkPage(phone, 'phone-track', BASE + '/student/track')
// mobile menu check
await phone.goto(BASE + '/', { waitUntil: 'networkidle' })
await phone.waitForTimeout(1000)
const menuBtn = phone.locator('button[aria-label*="menu" i], button[aria-expanded]').first()
if (await menuBtn.count()) {
  await menuBtn.click()
  await phone.waitForTimeout(800)
  await phone.screenshot({ path: OUT + 'phone-menu-open.png' })
  console.log('phone menu: opened, screenshot saved')
} else {
  console.log('phone menu: no hamburger button found')
}
await phone.context().clearCookies()
await phone.close()

// --- Desktop 1440x900 ---
const desk = await browser.newPage({ viewport: { width: 1440, height: 900 } })
await checkPage(desk, 'desk-home', BASE + '/')
await checkPage(desk, 'desk-programmes', BASE + '/programmes')
await login(desk, 'student@admitflow.demo', process.env.E2E_STUDENT_PW)
await checkPage(desk, 'desk-student', BASE + '/student')
await desk.context().clearCookies()
await desk.goto(BASE + '/staff-login', { waitUntil: 'networkidle' })
await desk.fill('input[type="email"]', 'admin@admitflow.demo')
await desk.fill('input[type="password"]', process.env.E2E_ADMIN_PW)
await desk.click('button[type="submit"]')
await desk.waitForTimeout(2500)
await checkPage(desk, 'desk-admin', BASE + '/admin')
await checkPage(desk, 'desk-admin-apps', BASE + '/admin/applications')
await browser.close()

fs.writeFileSync(OUT + 'results.json', JSON.stringify(results, null, 2))
console.log('DONE — shots in ' + OUT)
