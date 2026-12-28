// Rebuild the silent, illustrated walkthrough from the same data as the transcript.
// Requires Playwright Chromium and ffmpeg with libx264. No requests to SRU Buddy.
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const data = JSON.parse(readFileSync('src/content/walkthrough.json', 'utf8'))
const folder = mkdtempSync(join(tmpdir(), 'sru-scenes-'))
const font = name => 'data:font/woff2;base64,' + readFileSync('src/assets/fonts/' + name + '.woff2').toString('base64')
const campus = 'data:image/webp;base64,' + readFileSync('src/assets/campus-768.webp').toString('base64')
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })
try {
  const page = await browser.newPage({ viewport: { width: 1152, height: 720 } })
  await page.setContent(`<!doctype html><meta charset="utf-8"><style>
  @font-face{font-family:B;src:url('${font('bricolage')}');font-weight:200 800}
  @font-face{font-family:S;src:url('${font('plex-sans-400')}')}
  @font-face{font-family:M;src:url('${font('plex-mono-500')}')}
  *{box-sizing:border-box;margin:0}
  body{padding:46px 56px;color:#131d33;background:#fafbf9;font:30px/1.35 S}
  header{display:flex;align-items:center;justify-content:space-between;border-bottom:2px solid #dfe4ed;padding-bottom:24px}
  header b{font:740 42px/1 B;color:#214ed5;letter-spacing:-1.3px}
  header span,small{font:21px/1.1 M;color:#3b506a}
  h1{font:720 61px/1 B;letter-spacing:-2.2px;margin:40px 0 30px}
  main{display:flex;align-items:center;gap:35px;height:220px}
  div{flex:1;padding:27px 32px;background:#e5eeff;border-radius:25px 25px 25px 4px}
  div[data-ask=true]{background:#214fda;color:#fff;border-radius:25px 25px 4px 25px}
  small{display:block;color:inherit;margin-bottom:14px}
  strong{font:615 34px/1.18 B}
  img{width:288px}
  p{color:#32435e;margin-top:36px;max-width:1038px}
  footer{display:flex;gap:9px;position:fixed;left:56px;right:56px;bottom:54px}
  i{flex:1;height:7px;border-radius:6px;background:#dbe3f0}
  .done{background:#2356d9}
  </style>
  <header><b>SRU Buddy</b><span>Illustrated example · Fictional applicant</span></header>
  <h1></h1><main><div><small></small><strong></strong></div><img src="${campus}" alt=""></main>
  <p></p><footer></footer>`)
  for (const [index, scene] of data.entries()) {
    await page.evaluate(async ({ scene, index, total }) => {
      const el = selector => document.querySelector(selector)
      el('h1').textContent = scene.title
      el('small').textContent = scene.speaker
      el('div').dataset.ask = String(scene.speaker === 'Applicant')
      el('strong').textContent = scene.line
      el('p').textContent = scene.note
      el('footer').replaceChildren(...Array.from({ length: total }, (_, i) => {
        const segment = document.createElement('i')
        if (i <= index) segment.className = 'done'
        return segment
      }))
      await document.fonts.ready
      if (el('p').getBoundingClientRect().bottom > 633 || el('div').offsetHeight > 233) throw Error('Slide overflow')
    }, { scene, index, total: data.length })
    await page.screenshot({ path: join(folder, index + '.png') })
    if (!index) await page.screenshot({ path: 'public/media/sru-buddy.jpg', quality: 85 })
  }
  execFileSync('ffmpeg', ['-v','error','-y','-framerate',data.length+'/60','-i',join(folder,'%d.png'),
    '-vf','fps=24','-c:v','libx264','-threads','3','-pix_fmt','yuv420p','-preset','fast',
    '-crf','22','-t','60','-movflags','+faststart','public/media/sru-buddy.mp4'])
} finally {
  await browser.close()
  rmSync(folder, { recursive:true, force:true })
}
