// Screenshots of the preview, or a JS expression evaluated on each page (--eval) to inspect the DOM.
// Usage: node preview/shot.mjs [--dark] [--mobile] [--full] [--theme=bootstrap] [--eval='expr'] [--press=selector] [--click=selector] [page ...]
import puppeteer from 'puppeteer-core'
import { mkdirSync } from 'node:fs'

const BASE = process.env.PMA_URL ?? 'http://127.0.0.1:8099/'
const PAGES = {
  home: 'index.php?route=/',
  databases: 'index.php?route=/server/databases',
  structure: 'index.php?route=/database/structure&db=shop',
  browse: 'index.php?route=/sql&db=shop&table=products&pos=0',
  columns: 'index.php?route=/table/structure&db=shop&table=products',
  insert: 'index.php?route=/table/change&db=shop&table=products',
  sql: 'index.php?route=/table/sql&db=shop&table=orders',
  search: 'index.php?route=/table/search&db=shop&table=products',
  export: 'index.php?route=/table/export&db=shop&table=products',
  privileges: 'index.php?route=/server/privileges',
  status: 'index.php?route=/server/status',
  settings: 'index.php?route=/preferences/manage',
  import: 'index.php?route=/table/import&db=shop&table=products',
}

const args = process.argv.slice(2)
const flag = (name) => args.includes(`--${name}`)
const option = (name) => args.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3)
const names = args.filter((a) => !a.startsWith('--'))
const dark = flag('dark'), mobile = flag('mobile'), theme = option('theme'), expr = option('eval'), press = option('press'), click = option('click')
const outDir = new URL('./shots/', import.meta.url).pathname
mkdirSync(outDir, { recursive: true })

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-first-run', '--hide-scrollbars'] })
try {
  const page = await browser.newPage()
  await page.setViewport(mobile
    ? { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true }
    : { width: 1440, height: 900 })
  await page.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: dark ? 'dark' : 'light' }])
  if (theme) await browser.setCookie({ name: 'pma_theme', value: theme, domain: new URL(BASE).hostname, path: '/' })
  page.on('pageerror', (e) => console.error('pageerror:', e.message))
  for (const name of names.length ? names : Object.keys(PAGES)) {
    await page.goto(BASE + (PAGES[name] ?? name), { waitUntil: 'networkidle0' })
    if (expr) {
      console.log(name, JSON.stringify(await page.evaluate(expr), null, 1))
      continue
    }
    if (click) {
      await (await page.waitForSelector(click)).click()
      await new Promise((resolve) => setTimeout(resolve, 600))
    }
    if (press) {
      const box = await (await page.waitForSelector(press)).boundingBox()
      await page.mouse.move(box.x + box.width * 0.3, box.y + box.height / 2)
      await page.mouse.down()
      await new Promise((resolve) => setTimeout(resolve, 220))
    }
    const file = `${outDir}${name}${theme ? '-' + theme : ''}${dark ? '-dark' : ''}${mobile ? '-mobile' : ''}.png`
    await page.screenshot({ path: file, fullPage: flag('full') })
    if (press) await page.mouse.up()
    console.log(file)
  }
} finally {
  await browser.close()
}
