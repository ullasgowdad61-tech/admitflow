import { chromium } from 'playwright-core'
const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--no-sandbox', '--no-first-run', '--disable-background-networking', '--ignore-certificate-errors'],
  proxy: { server: 'http://127.0.0.1:18082' },
})
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
await page.goto('https://admitflow-gamma.vercel.app/', { waitUntil: 'networkidle', timeout: 60000 })
await page.waitForTimeout(1500)
const cards = [
  { label: 'Programmes', expect: '/programmes' },
  { label: 'Total seats', expect: '/programmes' },
  { label: 'Seats filled', expect: '/programmes' },
  { label: 'Important dates', expect: '/process' },
]
for (const c of cards) {
  const link = page.locator(`a[aria-label^="${c.label}:"]`).first()
  const count = await link.count()
  if (!count) { console.log(`${c.label}: LINK NOT FOUND`); continue }
  await link.click()
  await page.waitForTimeout(1200)
  const url = page.url()
  console.log(`${c.label}: -> ${url} ${url.includes(c.expect) ? 'OK' : 'WRONG PAGE'}`)
  await page.goBack()
  await page.waitForTimeout(800)
}
await browser.close()
console.log('CLICK_CHECK_DONE')
