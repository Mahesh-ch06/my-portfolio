// Renders public/Resume_Mahesh.pdf to page images for the in-page résumé viewer.
//   node scripts/resume.mjs
// Phones cannot show a PDF inside a page reliably (Android shows nothing, iOS only
// page one), so the viewer shows these images and offers the PDF as a download.
// The PDF's links (email, LinkedIn, GitHub, ...) are kept as clickable areas over
// the images. Needs poppler (pdftoppm, pdftotext) and Playwright with Chromium.
import { execFileSync } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const pdf = resolve(root, 'public/Resume_Mahesh.pdf')
const outDir = resolve(root, 'public/resume')
const widths = [1000, 1700, 2400]

let chromium
try {
  ;({ chromium } = await import('playwright'))
} catch {
  try {
    ;({ chromium } = createRequire(import.meta.url)('playwright'))
  } catch {
    console.error('Playwright is required: npm i -D playwright && npx playwright install chromium')
    process.exit(1)
  }
}

const tmp = mkdtempSync(join(tmpdir(), 'resume-'))
try {
  execFileSync('pdftoppm', ['-r', '300', '-png', pdf, join(tmp, 'page')])
} catch {
  console.error('pdftoppm (poppler) is required: apt install poppler-utils, or brew install poppler')
  process.exit(1)
}
const pngs = readdirSync(tmp)
  .filter((f) => f.endsWith('.png'))
  .sort()

const links = readLinks()

const stage = join(tmp, 'output')
mkdirSync(stage)
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
const page = await browser.newPage()
const pages = []
for (const [index, file] of pngs.entries()) {
  const dataUrl = 'data:image/png;base64,' + readFileSync(join(tmp, file)).toString('base64')
  const encoded = await page.evaluate(
    async ({ dataUrl, widths }) => {
      const img = new Image()
      img.src = dataUrl
      await img.decode()
      return widths.map((w) => {
        const h = Math.round((img.naturalHeight * w) / img.naturalWidth)
        const canvas = document.createElement('canvas')
        canvas.width = w
        canvas.height = h
        const ctx = canvas.getContext('2d')
        ctx.imageSmoothingQuality = 'high'
        ctx.drawImage(img, 0, 0, w, h)
        return { w, h, data: canvas.toDataURL('image/webp', 0.8) }
      })
    },
    { dataUrl, widths },
  )
  const n = index + 1
  for (const { w, data } of encoded) {
    writeFileSync(join(stage, `page-${n}-${w}.webp`), Buffer.from(data.split(',')[1], 'base64'))
  }
  const largest = encoded[encoded.length - 1]
  pages.push({
    srcset: encoded.map(({ w }) => ({ file: `resume/page-${n}-${w}.webp`, width: w })),
    width: largest.w,
    height: largest.h,
    links: links[index] ?? [],
  })
  console.log(
    `page ${n}: ${encoded.map(({ w }) => `page-${n}-${w}.webp`).join(', ')}, ${links[index]?.length ?? 0} links`,
  )
}
await browser.close()
if (!pages.length) throw new Error('PDF did not produce any pages')
mkdirSync(outDir, { recursive: true })
for (const name of readdirSync(stage)) copyFileSync(join(stage, name), join(outDir, name))
rmSync(tmp, { recursive: true, force: true })

writeFileSync(resolve(root, 'src/content/resume-pages.json'), JSON.stringify(pages, null, 2) + '\n')
console.log('wrote src/content/resume-pages.json')

/** Link areas per page, as percentages of the page, labelled with the words they cover. */
function readLinks() {
  // LibreOffice writes plain (uncompressed) object dictionaries, so the page tree and
  // link annotations can be read straight from the file.
  const raw = readFileSync(pdf).toString('latin1')
  const objects = new Map()
  for (const match of raw.matchAll(/(\d+) 0 obj([\s\S]*?)endobj/g)) objects.set(match[1], match[2])
  const refs = (text) => [...(text ?? '').matchAll(/(\d+) 0 R/g)].map((m) => m[1])
  const pageIds = []
  const walk = (id) => {
    const body = objects.get(id) ?? ''
    if (/\/Type\s*\/Pages\b/.test(body)) refs(/\/Kids\s*\[([^\]]*)\]/.exec(body)?.[1]).forEach(walk)
    else if (/\/Type\s*\/Page\b/.test(body)) pageIds.push(id)
  }
  const rootPages = [...objects].find(([, body]) => /\/Type\s*\/Pages\b/.test(body) && !/\/Parent\b/.test(body))
  if (rootPages) walk(rootPages[0])

  // Word boxes (top-left origin, points) to name each link by the text it covers.
  const bbox = execFileSync('pdftotext', ['-bbox', pdf, '-']).toString('utf8')
  const pagesText = bbox.split(/<page /).slice(1).map((chunk) => {
    const [, w, h] = /width="([\d.]+)" height="([\d.]+)"/.exec(chunk)
    const words = [...chunk.matchAll(/<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">([^<]*)<\/word>/g)].map(
      (m) => ({ x0: +m[1], y0: +m[2], x1: +m[3], y1: +m[4], text: m[5] }),
    )
    return { width: +w, height: +h, words }
  })
  const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'")
  const pct = (n) => Math.round(n * 100000) / 1000

  let total = 0
  const result = pageIds.map((id, index) => {
    const page = pagesText[index]
    const body = objects.get(id) ?? ''
    const annotIds = refs(/\/Annots\s*\[([^\]]*)\]/.exec(body)?.[1])
    return annotIds
      .map((annot) => objects.get(annot) ?? '')
      .filter((a) => /\/Subtype\s*\/Link\b/.test(a))
      .map((a) => {
        const rect = /\/Rect\s*\[\s*([\d.\-]+)\s+([\d.\-]+)\s+([\d.\-]+)\s+([\d.\-]+)\s*\]/.exec(a)
        const uri = /\/URI\s*\(((?:\\.|[^\\)])*)\)/.exec(a)
        if (!rect || !uri || !page) return null
        const [x1, y1, x2, y2] = rect.slice(1).map(Number)
        const top = page.height - Math.max(y1, y2)
        const bottom = page.height - Math.min(y1, y2)
        const left = Math.min(x1, x2)
        const right = Math.max(x1, x2)
        const label = page.words
          .filter((w) => {
            const cx = (w.x0 + w.x1) / 2
            const cy = (w.y0 + w.y1) / 2
            return cx >= left && cx <= right && cy >= top && cy <= bottom
          })
          .map((w) => decode(w.text))
          .join(' ')
        total++
        return {
          href: uri[1].replace(/\\(.)/g, '$1'),
          label,
          x: pct(left / page.width),
          y: pct(top / page.height),
          w: pct((right - left) / page.width),
          h: pct((bottom - top) / page.height),
        }
      })
      .filter(Boolean)
  })
  const expected = (execFileSync('pdfinfo', ['-url', pdf]).toString().match(/^\s*\d+\s+Annotation/gm) ?? []).length
  if (total !== expected) console.warn(`Found ${total} of ${expected} links; check the PDF's links by hand.`)
  return result
}
