// Generates the social preview cards and icons from the site's own content and fonts.
//   node scripts/og.mjs
// Writes public/og/<page>.png (1200×630), public/apple-touch-icon.png and public/monogram.svg.
// Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium).
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { createServer } from 'vite'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
let chromium
try {
  ;({ chromium } = await import('playwright'))
} catch {
  try {
    // Fall back to a global install (require honours NODE_PATH; import does not).
    ;({ chromium } = createRequire(import.meta.url)('playwright'))
  } catch {
    console.error('Playwright is required: npm i -D playwright && npx playwright install chromium')
    process.exit(1)
  }
}

// Load the real content so the cards never drift from the site copy.
const vite = await createServer({ root, logLevel: 'error', server: { middlewareMode: true }, appType: 'custom' })
const { work } = await vite.ssrLoadModule('/src/content/work.tsx')
const { profile, education, club } = await vite.ssrLoadModule('/src/content/profile.ts')
await vite.close()

// Embedded as data URLs: a page set with setContent cannot fetch file:// fonts.
const font = (file) =>
  'data:font/woff2;base64,' + readFileSync(resolve(root, 'src/assets/fonts', file)).toString('base64')
const ink = '#111827'
const paper = '#fcfcfa'
const signal = '#2457df'
const glow = '#ffdb74'

const monogramPaths = (plate, stroke, dot) => `
  <rect width="40" height="40" rx="9" fill="${plate}"/>
  <path d="M7.5 27.5C8.6 23 9.6 19 10.4 15.6c.3 4 .2 8 .1 12C11.6 21.4 13.6 16 16.6 16c2.4 0 2.8 2 2.8 4.6v7c1-6.2 3-11.6 6.1-11.6 2.4 0 2.8 2 2.8 4.6v4.2c0 2.3 1.4 3.5 3.6 2.4" fill="none" stroke="${stroke}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="34.6" cy="26.6" r="2.1" fill="${dot}"/>`
const monogram = (size) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true">${monogramPaths(signal, paper, glow)}</svg>`

const escape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const art = 'data:image/webp;base64,' + readFileSync(resolve(root, 'src/assets/campus-768.webp')).toString('base64')
const colors = { trace: signal, club: '#7146c3', match: '#b64613', campus: '#08765f' }
const css = `
@font-face { font-family: D; src: url('${font('bricolage.woff2')}'); font-weight: 200 800; }
@font-face { font-family: S; src: url('${font('plex-sans-400.woff2')}'); font-weight: 400; }
@font-face { font-family: S; src: url('${font('plex-sans-600.woff2')}'); font-weight: 600; }
* { margin: 0; box-sizing: border-box; }
body { width:1200px; height:630px; background:${paper}; color:${ink}; padding:60px 64px; display:flex; flex-direction:column; font:400 26px/1.4 S; }
header, footer { display:flex; align-items:center; gap:14px; font:600 24px/1.3 S; }
header span { color:var(--accent); margin-left:auto; }
main { display:flex; flex-direction:column; justify-content:center; flex:1; }
img { position:absolute; width:555px; top:78px; right:55px; filter:drop-shadow(0 16px 12px #20395520); }
h1 { font:760 106px/.96 D; letter-spacing:-.05em; }
h1 span { color:var(--accent); display:block; }
h2 { margin-top:22px; font:630 38px/1.1 D; letter-spacing:-.03em; }
footer { border-top:1px solid #d3d7de; padding-top:24px; color:#3e4b62; font-size:22px; }
.case h1 { font-size:115px; }
.case p { color:var(--accent); font:600 26px/1.25 S; margin-bottom:20px; }
.case h2 { max-width:45ch; font-weight:450; line-height:1.22; text-wrap:balance; }
.case.long h1 { font-size:87px; }
`
const page = (body, accent = signal) => `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body style="--accent:${accent}">${body}</body></html>`
const cards = [
  {
    file: 'home',
    html: page(`
      <header>${monogram(44)} ${escape(education.university)} · Class of ${education.graduation.slice(-4)}</header>
      <main>
        <h1>${escape(profile.familyName)} <span>${escape(profile.firstName)}.</span></h1>
        <h2>${escape(profile.headline)}</h2>
        <img src="${art}" alt="">
      </main>
      <footer>${work.map(w => escape(w.name)).join(' &nbsp; · &nbsp; ')} &nbsp; · &nbsp; Leadership</footer>`),
  },
  {
    file: 'leadership',
    html: page(`
      <header>${monogram(44)} ${escape(profile.name)} <span>Leadership</span></header>
      <main class="case">
        <p>${escape(club.title)} · ${escape(club.period)}</p><h1>AI &amp; ML Club</h1>
        <h2>Leading the technical, design and outreach teams at SR University.</h2>
      </main>
      <footer>${club.students} students &nbsp; · &nbsp; ${club.events} events</footer>`, colors.club),
  },
  ...work.map((study) => ({
    file: study.slug,
    html: page(`
      <header>${monogram(44)} ${escape(profile.name)} <span>Case study</span></header>
      <main class="case${study.name.length > 12 ? ' long' : ''}">
        <p>${escape(study.kicker)}</p><h1>${escape(study.name)}</h1>
        <h2>${escape(study.oneLiner)}</h2>
      </main>
      <footer>${study.stack.map(escape).join(' &nbsp; · &nbsp; ')}</footer>`, colors[study.figure]),
  })),
]

mkdirSync(resolve(root, 'public/og'), { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const pageHandle = await browser.newPage({ viewport: { width: 1200, height: 630 } })
for (const card of cards) {
  await pageHandle.setContent(card.html, { waitUntil: 'load' })
  await pageHandle.evaluate(() => document.fonts.ready)
  const out = resolve(root, 'public/og', card.file + '.png')
  await pageHandle.screenshot({ path: out })
  console.log('wrote', 'public/og/' + card.file + '.png')
}

// Icons: the plate fills the square for the home-screen icon; the favicon keeps rounded corners.
const iconPage = await browser.newPage({ viewport: { width: 180, height: 180 } })
await iconPage.setContent(
  `<html><body style="margin:0;background:${signal}"><svg width="180" height="180" viewBox="2 2 36 36">${monogramPaths(signal, paper, glow)}</svg></body></html>`,
)
await iconPage.screenshot({ path: resolve(root, 'public/apple-touch-icon.png') })
console.log('wrote public/apple-touch-icon.png')
writeFileSync(
  resolve(root, 'public/monogram.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">${monogramPaths(signal, paper, glow).replace(/\n\s*/g, '')}</svg>\n`,
)
console.log('wrote public/monogram.svg')
await browser.close()
