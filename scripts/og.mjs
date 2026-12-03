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
const ink = '#141612'
const paper = '#f4f2ec'
const signal = '#c2410c'
const glow = '#ff8a57'

const monogramPaths = (plate, stroke, dot) => `
  <rect width="40" height="40" rx="9" fill="${plate}"/>
  <path d="M7.5 27.5C8.6 23 9.6 19 10.4 15.6c.3 4 .2 8 .1 12C11.6 21.4 13.6 16 16.6 16c2.4 0 2.8 2 2.8 4.6v7c1-6.2 3-11.6 6.1-11.6 2.4 0 2.8 2 2.8 4.6v4.2c0 2.3 1.4 3.5 3.6 2.4" fill="none" stroke="${stroke}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>
  <circle cx="34.6" cy="26.6" r="2.1" fill="${dot}"/>`
const monogram = (size) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 40 40" aria-hidden="true">${monogramPaths(ink, paper, signal)}</svg>`

const escape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const css = `
@font-face { font-family: D; src: url('${font('newsreader-display.woff2')}'); font-weight: 300 700; }
@font-face { font-family: S; src: url('${font('plex-sans-400.woff2')}'); font-weight: 400; }
@font-face { font-family: S; src: url('${font('plex-sans-600.woff2')}'); font-weight: 600; }
@font-face { font-family: M; src: url('${font('plex-mono-500.woff2')}'); font-weight: 500; }
* { margin: 0; box-sizing: border-box; }
html, body { width: 1200px; height: 630px; }
body { background: ${paper}; color: ${ink}; font-family: S; padding: 64px 72px 56px; display: flex; flex-direction: column; position: relative; }
body::before { content: ''; position: absolute; inset: 0; background: linear-gradient(90deg, rgba(20,22,18,.045) 1px, transparent 1px) 0 0 / 60px 100%; pointer-events: none; }
.top { display: flex; align-items: center; gap: 16px; position: relative; }
.name { font: 600 26px/1 S; letter-spacing: -.02em; }
.tag { margin-left: auto; font: 500 18px/1 M; color: ${signal}; letter-spacing: .04em; text-transform: uppercase; }
.main { flex: 1; display: flex; flex-direction: column; justify-content: center; padding-bottom: 28px; position: relative; }
.kicker { font: 500 20px/1 M; color: ${signal}; letter-spacing: .04em; text-transform: uppercase; margin-bottom: 22px; }
h1 { font: 400 86px/1 D; letter-spacing: -.03em; max-width: 15ch; }
h1.case { font-size: 120px; max-width: none; }
h1.case.long { font-size: 92px; }
.pen { position: relative; white-space: nowrap; }
.pen svg { position: absolute; left: 0; bottom: -.14em; width: 100%; height: .17em; overflow: visible; }
.one { margin-top: 22px; font: 400 38px/1.2 D; color: #3b3e37; max-width: 26ch; }
.facts { display: flex; border-top: 1.5px solid ${ink}; padding-top: 20px; position: relative; }
.facts div { flex: 1; padding-right: 24px; }
.facts dt { font: 500 15px/1 M; color: #5a5d55; text-transform: uppercase; letter-spacing: .05em; }
.facts dd { margin-top: 10px; font: 600 21px/1.25 S; letter-spacing: -.01em; }
.stack { border-top: 1.5px solid ${ink}; padding-top: 20px; font: 500 20px/1.3 M; color: #3b3e37; position: relative; }
`

const pen = `<svg viewBox="0 0 200 14" preserveAspectRatio="none"><path d="M3 9.5C38 4.2 84 2.6 126 4.4c25 1 47 3.1 71 6.2" fill="none" stroke="${signal}" stroke-width="3" stroke-linecap="round"/></svg>`

const page = (body) => `<!doctype html><html><head><meta charset="utf-8"><style>${css}</style></head><body>${body}</body></html>`

const cards = [
  {
    file: 'home',
    html: page(`
      <div class="top">${monogram(48)}<span class="name">${escape(profile.name)}</span>
        <span class="tag">${escape(education.short)} · ${escape(education.university)}</span></div>
      <div class="main"><h1>I build software for problems I’ve seen <span class="pen">up close.${pen}</span></h1></div>
      <dl class="facts">
        <div><dt>Built</dt><dd>SRU Buddy, live on SR University’s website</dd></div>
        <div><dt>Led</dt><dd>AI &amp; ML Club, ${escape(club.students)} students</dd></div>
        <div><dt>Competed</dt><dd>BNP Paribas Innoversité ’26 finalist</dd></div>
      </dl>`),
  },
  ...work.map((study) => ({
    file: study.slug,
    html: page(`
      <div class="top">${monogram(48)}<span class="name">${escape(profile.name)}</span>
        <span class="tag">Case study ${escape(study.index)}</span></div>
      <div class="main">
        <p class="kicker">${escape(study.kicker)}</p>
        <h1 class="case${study.name.length > 12 ? ' long' : ''}">${escape(study.name)}</h1>
        <p class="one">${escape(study.oneLiner)}</p>
      </div>
      <p class="stack">${study.stack.map(escape).join('  ·  ')}</p>`),
  })),
]

mkdirSync(resolve(root, 'public/og'), { recursive: true })
const browser = await chromium.launch()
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
  `<html><body style="margin:0;background:${ink}"><svg width="180" height="180" viewBox="2 2 36 36">${monogramPaths(ink, paper, glow)}</svg></body></html>`,
)
await iconPage.screenshot({ path: resolve(root, 'public/apple-touch-icon.png') })
console.log('wrote public/apple-touch-icon.png')
writeFileSync(
  resolve(root, 'public/monogram.svg'),
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40">${monogramPaths(ink, paper, glow).replace(/\n\s*/g, '')}</svg>\n`,
)
console.log('wrote public/monogram.svg')
await browser.close()
