// theme/screen.png (640x360) for phpMyAdmin's theme list, from the running preview.
import puppeteer from 'puppeteer-core'

const BASE = process.env.PMA_URL ?? 'http://127.0.0.1:8099/'
const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--hide-scrollbars'] })
try {
  const page = await browser.newPage()
  await page.setViewport({ width: 1280, height: 720, deviceScaleFactor: 0.5 })
  await page.goto(BASE + 'index.php?route=/sql&db=shop&table=products&pos=0', { waitUntil: 'networkidle0' })
  await page.screenshot({ path: new URL('../theme/screen.png', import.meta.url).pathname })
} finally {
  await browser.close()
}
