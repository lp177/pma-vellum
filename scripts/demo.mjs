// Static demo for GitHub Pages (docs/): pages of the preview frozen without phpMyAdmin's scripts, linked to each
// other, with the theme and the enhancer; the landing page's screenshots; the built theme as a zip.
// Usage: preview/preview.sh up && node scripts/demo.mjs
//        PMA_AUTH=cookie preview/preview.sh up && node scripts/demo.mjs login
//        preview/preview.sh up && node scripts/demo.mjs shots   (the landing page's screenshots only)
import puppeteer from 'puppeteer-core'
import { cpSync, existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync, readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { tmpdir } from 'node:os'

const BASE = process.env.PMA_URL ?? 'http://127.0.0.1:8099/'
const root = new URL('..', import.meta.url).pathname
const docs = `${root}docs/`, out = `${docs}demo/`
const VERSION = JSON.parse(readFileSync(`${root}dist/vellum/theme.json`, 'utf8')).version

// page → [route, db, table]; links to these routes lead to the frozen page.
const PAGES = {
  index: ['/'],
  databases: ['/server/databases'],
  'server-sql': ['/server/sql'],
  status: ['/server/status'],
  privileges: ['/server/privileges'],
  settings: ['/preferences/manage'],
  structure: ['/database/structure', 'shop'],
  'db-sql': ['/database/sql', 'shop'],
  browse: ['/sql', 'shop', 'products'],
  columns: ['/table/structure', 'shop', 'products'],
  sql: ['/table/sql', 'shop', 'products'],
  search: ['/table/search', 'shop', 'products'],
  insert: ['/table/change', 'shop', 'products'],
  export: ['/table/export', 'shop', 'products'],
  import: ['/table/import', 'shop', 'products'],
  operations: ['/table/operations', 'shop', 'products'],
  ...Object.fromEntries(['customers', 'orders', 'order_items', 'paid_revenue_by_day']
    .map((table) => [`browse-${table}`, ['/sql', 'shop', table]])),
}
const urlOf = ([route, db, table]) => `index.php?route=${route}${db ? `&db=${db}` : ''}${table ? `&table=${table}${route === '/sql' ? '&pos=0' : ''}` : ''}`
// [file, page, scheme, phone, theme, scale]: the hero compares the same page under phpMyAdmin's default theme.
const SHOTS = [
  ...[1, 2].flatMap((scale) => [['dark', 'vellum'], ['light', 'vellum'], ['default', 'pmahomme']]
    .map(([look, theme]) => [`structure-${look}${scale > 1 ? '-2x' : ''}`, 'structure', theme === 'vellum' ? look : 'dark', false, theme, scale])),
  ['browse-dark', 'browse', 'dark'], ['insert-light', 'insert', 'light'], ['home-mobile', 'index', 'dark', true],
]
const login = process.argv[2] === 'login', shotsOnly = process.argv[2] === 'shots'

// In the page: scripts, handlers and tokens out; links to frozen pages rewritten, the others marked.
function freeze(keys) {
  document.querySelectorAll('script, noscript, link[rel=preload], input[name=token], input[name=set_session]').forEach((el) => el.remove())
  document.documentElement.removeAttribute('data-theme')
  document.documentElement.removeAttribute('style')
  document.title = document.title.replace(location.host, 'demo')
  for (const el of document.querySelectorAll('*')) {
    for (const { name } of [...el.attributes]) if (name.startsWith('on')) el.removeAttribute(name)
  }
  const target = (a) => {
    const raw = a.getAttribute('href')
    if (!raw) return 'keep'
    if (raw.startsWith('#') || raw.startsWith('javascript:')) return raw.length > 1 && raw[0] === '#' ? 'keep' : null
    const url = new URL(raw, location.href)
    if (url.origin !== location.origin) return url.href
    const file = url.pathname.replace(/^.*\//, '')
    if (file === 'url.php') return url.searchParams.get('url')
    if (!['index.php', ''].includes(file)) return null
    const params = new URLSearchParams(url.search)
    new URLSearchParams(a.dataset.post ?? '').forEach((value, name) => params.set(name, value))
    if (params.has('sql_query')) return null
    const page = keys[[params.get('route') ?? '/', params.get('db') ?? '', params.get('table') ?? ''].join('|')]
    return page ? `${page}.html` : null
  }
  for (const a of document.querySelectorAll('a[href]')) {
    const to = target(a)
    delete a.dataset.post
    if (to === 'keep') continue
    if (to === null) {
      a.setAttribute('href', '#')
      a.dataset.demoOff = ''
    } else if (/^https?:/.test(to)) {
      Object.assign(a, { href: to, target: '_blank', rel: 'noopener noreferrer' })
    } else a.setAttribute('href', to)
  }
  for (const form of document.forms) {
    form.setAttribute('action', '#')
    form.dataset.demoOff = ''
  }
  const login = document.querySelector('#login_form')
  if (login) login.dataset.demoTo = 'index.html'
  const assets = [...document.querySelectorAll('link[href], img[src], input[type=image][src]')]
    .map((el) => new URL(el.getAttribute('href') ?? el.getAttribute('src'), location.href))
    .filter((url) => url.origin === location.origin && !url.pathname.includes('/themes/vellum/'))
    .map((url) => url.pathname.slice(1))
  return { html: '<!DOCTYPE html>\n' + document.documentElement.outerHTML, assets: [...new Set(assets)] }
}

// Link previews (Open Graph) when a demo page is shared: the landing page's image, absolute URLs.
const SITE = 'https://lp177.github.io/pma-vellum/'
const HEAD = `<meta property="og:type" content="website">
<meta property="og:site_name" content="Vellum for phpMyAdmin">
<meta property="og:title" content="Vellum for phpMyAdmin: live demo">
<meta property="og:description" content="A Material theme for phpMyAdmin 5.2: dark by default, light and auto, readable (WCAG AA contrast on every screen). Try it live in your browser, nothing to install.">
<meta property="og:image" content="${SITE}img/og.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="The same phpMyAdmin page with the default theme and with Vellum's dark scheme">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="demo.css">
<script>
if (document.querySelector('link[rel=stylesheet][href*="/vellum/css/theme"]')) {
  try { const s = localStorage.getItem('pv-scheme'); if (s) document.documentElement.dataset.theme = s } catch (e) {}
}
</script>
`
const BODY = `<a class="pv-demo-badge" href="../">Static demo · Vellum for phpMyAdmin ${VERSION}</a>
<div class="pv-demo-note" role="status"></div>
<script type="module" src="themes/vellum/js/vellum-pma.js"></script>
<script type="module" src="demo.js"></script>
`

function finish(html) {
  html = html.replace(/(\?|&amp;|&)(token|set_session)=[^&"'\s<]*/g, '$1').replace('</head>', HEAD + '</head>').replace(/<\/body>\s*<\/html>\s*$/, BODY + '</body>\n</html>\n')
  for (const leak of [new URL(BASE).host, 'token=']) if (html.includes(leak)) throw new Error(`"${leak}" left in a page`)
  return html
}

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-first-run', '--hide-scrollbars'] })
try {
  const keys = Object.fromEntries(Object.entries(PAGES).map(([name, [route, db = '', table = '']]) => [[route, db, table].join('|'), name]))
  const assets = new Set()
  const frozen = await browser.newPage()
  await frozen.setViewport({ width: 1280, height: 800 })
  await frozen.setRequestInterception(true)
  frozen.on('request', (r) => (r.url().endsWith('/vellum-pma.js') ? r.abort() : r.continue()))
  frozen.on('pageerror', (e) => console.error('pageerror:', e.message))
  mkdirSync(out, { recursive: true })
  for (const [name, spec] of login ? [['login', ['/']]] : shotsOnly ? [] : Object.entries(PAGES)) {
    await frozen.goto(BASE + urlOf(spec), { waitUntil: 'networkidle0' })
    if (login !== !!(await frozen.$('#login_form'))) throw new Error(`${name}: ${login ? 'no login form: start the preview with PMA_AUTH=cookie' : 'login page: start the preview without PMA_AUTH=cookie'}`)
    const page = await frozen.evaluate(freeze, keys)
    writeFileSync(`${out}${name}.html`, finish(page.html))
    page.assets.forEach((a) => assets.add(a))
    console.log(`${name}.html`)
  }
  for (const path of assets) {
    const response = await fetch(BASE + path)
    if (!response.ok) throw new Error(`${path}: HTTP ${response.status}`)
    mkdirSync(`${out}${path}`.replace(/[^/]*$/, ''), { recursive: true })
    writeFileSync(`${out}${path}`, Buffer.from(await response.arrayBuffer()))
  }

  // Screenshots for the landing page, from the live preview with the enhancer.
  const shot = await browser.newPage()
  mkdirSync(`${docs}img`, { recursive: true })
  for (const [file, name, scheme, mobile, theme = 'vellum', scale = 1] of login ? [['login-dark', 'login', 'dark']] : SHOTS) {
    await browser.setCookie({ name: 'pma_theme', value: theme, domain: new URL(BASE).hostname, path: '/' })
    await shot.setViewport(mobile ? { width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true } : { width: 1440, height: 900, deviceScaleFactor: scale })
    await shot.evaluateOnNewDocument((s) => (s === 'dark' ? localStorage.removeItem('pv-scheme') : localStorage.setItem('pv-scheme', s)), scheme)
    await shot.goto(BASE + urlOf(PAGES[name] ?? ['/']), { waitUntil: 'networkidle0' })
    await shot.screenshot({ path: `${docs}img/${file}.webp`, type: 'webp', quality: 82 })
    console.log(`img/${file}.webp`)
  }
} finally {
  await browser.close()
}

if (!login && !shotsOnly) {
  // The theme, the landing page's Vellum, and the theme as a zip with fixed dates (same files = same zip).
  rmSync(`${out}themes/vellum`, { recursive: true, force: true })
  cpSync(`${root}dist/vellum`, `${out}themes/vellum`, { recursive: true, filter: (src) => !/theme\.rtl\.css$|screen\.png$/.test(src) })
  const vellum = `${root}node_modules/@claude177/vellum/dist/`
  rmSync(`${docs}vellum`, { recursive: true, force: true })
  mkdirSync(`${docs}vellum/fonts`, { recursive: true })
  for (const file of ['vellum.css', 'vellum.js', 'fonts.css']) cpSync(vellum + file, `${docs}vellum/${file}`)
  cpSync(`${vellum}fonts`, `${docs}vellum/fonts`, { recursive: true })
  const tmp = mkdtempSync(`${tmpdir()}/pma-vellum-zip-`)
  try {
    cpSync(`${root}dist/vellum`, `${tmp}/vellum`, { recursive: true })
    execFileSync('find', [`${tmp}/vellum`, '-exec', 'touch', '-d', '2026-01-01T00:00:00Z', '{}', '+'])
    rmSync(`${docs}vellum.zip`, { force: true })
    execFileSync('zip', ['-qrX9', `${docs}vellum.zip`, 'vellum'], { cwd: tmp })
  } finally {
    rmSync(tmp, { recursive: true, force: true })
  }
  if (!existsSync(`${docs}.nojekyll`)) writeFileSync(`${docs}.nojekyll`, '')
  console.log(`vellum.zip (${VERSION})`)
}
