// Run against the production output. No real messages or sign-ups leave the test.
import { strict as assert } from 'node:assert'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { preview } from 'vite'
import { chromium } from 'playwright'

const require = createRequire(import.meta.url)
const axe = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8')
const base = process.env.TEST_BASE || '/'
const destinations = ['work/sru-buddy/', 'work/campusos/', 'work/unisync/', 'leadership/']
const paths = ['', ...destinations]
const server = await preview({ base, preview: { host: '127.0.0.1', port: 4174, open: false } })
const root = server.resolvedUrls.local[0]
const issues = new Set()
let checks = 0
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH })

async function pageFor(width, options = {}) {
  const page = await browser.newPage({
    viewport: { width, height: width === 1280 ? 720 : width === 1440 ? 900 : 844 },
    reducedMotion: 'reduce',
    ...options,
  })
  page.setDefaultTimeout(5000)
  page.on('pageerror', e => issues.add(e.message))
  page.on('console', m => {
    if (m.type() === 'error') issues.add(m.text().slice(0, 150))
  })
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin === new URL(root).origin || url.protocol === 'data:') return route.continue()
    issues.add('Unmocked external request to ' + url.hostname)
    return route.abort()
  })
  return page
}

async function load(page, path = '') {
  const response = await page.goto(root + path)
  assert.equal(response.status(), 200)
  await page.waitForSelector('html.interactive')
  await page.evaluate(() => document.fonts.ready)
  assert.equal(await page.locator('main h1').count(), 1)
  assert.equal(await page.locator('link[rel=canonical]').count(), 1)
  assert.equal(await page.locator('meta[property="og:title"]').getAttribute('content'), await page.title())
  assert.equal(await page.locator('script[type="application/ld+json"]').count(), 1)
  assert.equal(await page.locator('meta[http-equiv="Content-Security-Policy"]').count(), 1)
}

async function scan(page, label) {
  await page.evaluate(axe)
  const violations = await page.evaluate(async () => (await window.axe.run()).violations.map(v =>
    [v.id, v.nodes.map(n => [n.target.join(' '), n.failureSummary]).slice(0, 4)]))
  for (const item of violations) issues.add(label + ' ' + JSON.stringify(item))
  checks++
}
async function checkLayout(page, label) {
  const info = await page.evaluate(() => {
    const pins = [...document.querySelectorAll('.map-pin')].map(e => e.getBoundingClientRect())
    const overlap = pins.some((a, i) => pins.slice(i + 1).some(b =>
      a.x < b.right && a.right > b.x && a.y < b.bottom && a.bottom > b.y))
    const at = selector => Math.round(document.querySelector(selector)?.getBoundingClientRect().top)
    return {
      width: document.documentElement.scrollWidth, height: document.body.scrollHeight, overlap,
      project: at('.project'), actions: at('.hero-actions'), pins: pins.map(p => Math.round(p.top)),
      tooSmall: pins.some(p => p.height < 44 || p.width < 44),
      broken: [...document.images].some(img => img.loading !== 'lazy' && !img.naturalWidth),
      missing: [...document.querySelectorAll('a[href^="#"]')].filter(a => !document.getElementById(a.hash.slice(1))).map(a=>a.hash),
    }
  })
  const w = page.viewportSize().width
  if (info.width > w || info.tooSmall || info.broken || info.overlap || info.missing.length)
    issues.add(label + ' ' + w + ' ' + JSON.stringify(info))
  if (label === 'home') {
    const resume = await page.locator('.practice .btn').evaluate(button => {
      const box = button.getBoundingClientRect()
      const icon = button.querySelector('svg').getBoundingClientRect()
      return {
        offset: Math.abs(icon.y + icon.height / 2 - box.y - box.height / 2),
        rowGap: button.parentElement.clientWidth - box.width,
        height: box.height,
      }
    })
    assert.ok(resume.offset < 1 && resume.height >= 44, 'Centre the document icon at ' + w)
    if (w <= 540) assert.ok(Math.abs(resume.rowGap) < 1)
    assert.equal(await page.locator('html.signing').count(), 0, 'Respect reduced motion')
    assert.equal(info.pins.length, 4)
    assert.ok(info.pins.slice(1).every(y => y > info.pins[0]), 'SRU Buddy must have the top pin')
    console.log(w, JSON.stringify(info))
  }
}

async function checkRoutes() {
  for (const width of [320, 360, 390, 430, 768, 840, 1024, 1280, 1440]) {
    const dark = width === 320 || width === 1440
    const page = await pageFor(width, {colorScheme: dark ? 'dark' : 'light', hasTouch: width < 768})
    for (const path of paths) {
      await load(page, path + (dark ? '?view=engineer' : ''))
      await checkLayout(page, path || 'home')
      if ([390, 1440].includes(width)) await scan(page, width + ' ' + path)
    }
    await page.close()
  }
}

async function checkInteractions() {
  const p = await pageFor(1280)
  await load(p)
  assert.equal(await p.locator('.map-pin').count(), 4)
  const homeCanonical = await p.locator('link[rel=canonical]').getAttribute('href')
  assert.deepEqual(await p.locator('.pin-tag').allTextContents(), ['SRU Buddy', 'CampusOS', 'UniSync', 'Leadership'])
  assert.equal(await p.locator('.pin-tag .project-icon svg').count(), 4)
  assert.equal(await p.locator('.project').count(), 3)
  assert.equal(await p.locator('.project.featured h3').innerText(), 'SRU Buddy')
  assert.equal(await p.locator('.project.featured').count(), 1)
  assert.equal(await p.locator('a[href*="sruaiml.club"]').count(), 0)
  for (const [i, path] of destinations.entries()) {
    const slug = path.split('/').filter(Boolean).pop()
    await p.locator('.map-pin').nth(i).click()
    await p.waitForSelector('h1.case-title')
    await p.waitForFunction(path => document.querySelector('link[rel=canonical]')?.href.endsWith('/' + path), path)
    assert.equal(new URL(p.url()).pathname, base + path)
    assert.ok((await p.locator('meta[property="og:image"]').getAttribute('content')).endsWith('/og/' + slug + '.png'))
    const type = slug === 'leadership' ? 'Article' : 'CreativeWork'
    assert.equal(JSON.parse(await p.locator('script[type="application/ld+json"]').textContent())['@type'], type)
    if (i > 0) assert.equal(await p.locator('article a[href^="http"]').count(), 0)
    assert.equal(await p.locator('video').count(), 0)
    assert.ok(await p.getByRole('button', { name: /^Play .* example$/ }).isVisible())
    assert.equal(await p.locator('.player').getAttribute('data-step'), '0')
    assert.equal(await p.locator('.player').getAttribute('data-running'), 'false')
    if (slug === 'leadership') {
      assert.match(await p.locator('.leadership').innerText(), /1,500\+/)
      assert.match(await p.locator('.case-heading #attendance').innerText(), /registration and event check-in separate/)
      assert.equal(await p.locator('a[href*="sruaiml.club"]').count(), 0)
    }
    if (slug === 'unisync') {
      const stack = await p.locator('.meta-stack').innerText()
      for (const name of ['Expo','Clerk','Supabase','Gemini']) assert.ok(stack.includes(name))
      assert.doesNotMatch(stack, /Firebase|MongoDB/)
    }
    if (i < 2) {
      const group = p.locator(i ? '.campus-toggle' : '.trace-tabs')
      await group.locator('[aria-checked="true"]').press('ArrowRight')
      assert.equal(await group.locator('[aria-checked="true"]').innerText(), i ? 'Every section' : 'Eligibility')
      await group.locator('[aria-checked="true"]').press('ArrowLeft')
    }
    await p.goBack()
    await p.waitForSelector('.map')
    await p.waitForFunction(url => document.querySelector('link[rel=canonical]')?.href === url, homeCanonical)
  }
  await p.locator('.hero-actions a').first().click()
  await p.waitForFunction(() => document.activeElement?.id === 'work')
  assert.equal(await p.locator('video').count(), 0)
  const projects = await p.locator('.project').evaluateAll(nodes => nodes.map(n => n.getBoundingClientRect()))
  assert.ok(projects.every((r,i) => i === 0 || r.top >= projects[i-1].bottom - 1))
  assert.match(await p.locator('.applicant-msg').innerText(), /670/)
  await p.getByRole('button', {name: 'Fees', exact: true}).click()
  assert.match(await p.locator('.chat-turn').innerText(), /67%/)
  await p.locator('.sample-actions button').last().click()
  assert.match(await p.locator('.chat-turn').innerText(), /counsellor/)
  const timetable = p.locator('.timetable')
  assert.match(await timetable.locator('.up-next').innerText(), /Lab A/)
  await timetable.getByRole('radio', { name: 'Data science' }).click()
  assert.match(await timetable.locator('.up-next').innerText(), /Lab B/)
  assert.deepEqual(await timetable.locator('li strong').allTextContents(), ['Data science', 'Networks', 'Databases'])
  await timetable.getByRole('button', { name: 'Go to class' }).click()
  assert.match(await timetable.locator('.day-head').innerText(), /10:25/)
  assert.match(await timetable.locator('[aria-current=time]').innerText(), /Data science/)
  assert.match(await timetable.locator('.up-next').innerText(), /C12/)
  await timetable.getByRole('radio', { name: 'Data science' }).press('ArrowLeft')
  assert.equal(await timetable.locator('li strong').first().innerText(), 'Robotics')
  assert.equal(await p.locator('.project:not(.featured) a[href^="http"]').count(), 0)
  assert.match(await timetable.locator('.day-head').innerText(), /10:25/)
  await timetable.getByRole('button', {name: 'Take a break'}).click()
  assert.match(await timetable.locator('.up-next').innerText(), /C12 in 5 min/)
  assert.equal(await timetable.locator('[aria-current=time]').count(), 0)
  await timetable.getByRole('button', {name: 'Next class'}).click()
  assert.match(await timetable.locator('[aria-current=time]').innerText(), /Networks/)
  const match = p.locator('.item-match')
  await match.getByRole('button', {name: /Gym/}).click()
  assert.match(await match.innerText(), /different place/)
  await match.getByRole('button', {name: /Library/}).click()
  assert.match(await match.innerText(), /possible match/)
  await match.getByRole('button', {name: 'Check clue'}).click()
  assert.match(await match.innerText(), /star keyring/)
  await match.getByRole('button', {name: 'Approve'}).click()
  assert.match(await match.innerText(), /Pickup is still pending/)
  await match.getByRole('button', {name: 'Start over'}).click()
  assert.match(await match.innerText(), /Lost near the library/)
  await p.locator('.featured .case-link').click()
  await p.waitForSelector('#walkthrough .admissions')
  await p.locator('.walkthrough summary').click()
  assert.equal(await p.locator('.walkthrough h3').count(), 6)
  await p.goBack()
  await p.waitForSelector('.map')
  await p.locator('.view-switch button').first().press('ArrowRight')
  assert.ok(await p.locator('.arch').first().isVisible())
  await p.locator('.case-link').first().click()
  await p.waitForSelector('.case-sec.eng-only')
  assert.match(p.url(), /view=engineer/)
  await p.locator('.view-switch button').first().click()
  await p.goBack()
  await p.waitForSelector('.arch')
  assert.match(p.url(), /view=engineer/)
  await p.locator('.theme-button').click()
  await p.reload()
  await p.waitForSelector('html.dark.interactive')
  await p.keyboard.press('Control+k')
  await p.getByRole('combobox', {name: 'Search actions'}).fill('CampusOS')
  await p.keyboard.press('Enter')
  await p.waitForSelector('h1.case-title')
  assert.equal(await p.locator('h1.case-title').innerText(), 'CampusOS')
  await p.locator('.brand').click()
  await p.waitForSelector('.map')
  await p.locator('.header-tools .btn').click()
  await p.waitForSelector('dialog.resume-viewer[open] img')
  await p.waitForFunction(() => document.querySelector('.resume-page img')?.naturalWidth > 0)
  assert.equal(await p.locator('.resume-link').count(), 6)
  assert.equal(await p.locator('.resume-link[href$="/UniSync"]').count(), 1)
  assert.equal(await p.locator('.resume-link[href*="sruaiml"]').count(), 0)
  await p.locator('button[aria-label="Zoom in"]').click()
  assert.equal(await p.locator('.resume-zoom output').innerText(), '150%')
  await scan(p, 'resume')
  await p.keyboard.press('Escape')
  await p.waitForSelector('dialog.resume-viewer[open]', {state:'hidden'})
  const pdf = await p.request.get(root + 'Resume_Mahesh.pdf')
  assert.equal((await pdf.body()).subarray(0,5).toString(), '%PDF-')
  await p.evaluate(() => { window.print = () => {} })
  await p.locator('.header-tools .btn').click()
  await p.locator('.print-button').click()
  const brief = await p.pdf({ format: 'A4' })
  assert.equal((brief.toString('latin1').match(/\/Type\s*\/Page\b/g) ?? []).length, 1)
  await p.evaluate(() => window.dispatchEvent(new Event('afterprint')))
  for (const [old, destination] of [['club-platform','leadership/'],['unisyntx','work/unisync/']]) {
    await p.goto(root + 'work/' + old + '/')
    await p.waitForURL(root + destination)
    await p.waitForSelector('h1.case-title')
  }
  await p.close()
}

async function checkAnimations() {
  const p = await pageFor(390, { reducedMotion: 'no-preference', hasTouch: true })
  const player = p.locator('.player')
  const control = player.locator('.demo-play')
  const stage = i => p.waitForSelector('.player[data-step="' + i + '"]')
  await p.clock.install()
  await p.clock.pauseAt(new Date(Date.now() + 3000))
  for (const path of destinations) {
    await load(p, path)
    await player.scrollIntoViewIfNeeded()
    await p.waitForSelector('.player[data-running=true]')
    await stage(0)
    assert.match(await control.getAttribute('aria-label'), /^Pause/)
    await p.clock.fastForward(4400)
    await stage(1)
    await control.tap()
    assert.match(await control.getAttribute('aria-label'), /^Play/)
    await p.clock.fastForward(5000)
    assert.equal(await player.getAttribute('data-step'), '1')
    await control.tap()
    await p.clock.fastForward(4400)
    await stage(2)
    await p.clock.fastForward(4400)
    await stage(3)
    assert.match(await control.getAttribute('aria-label'), /^Replay/)
    await control.tap()
    await stage(0)
    if (path === 'leadership/') {
      await p.getByRole('button', { name: 'Outreach', exact: true }).first().tap()
      await stage(2)
      await p.clock.fastForward(5000)
      assert.match(await player.innerText(), /Invite students/)
      await p.locator('.demo-next').tap()
      assert.match(await player.innerText(), /checked in separately/)
    }
    if (path === 'work/campusos/') {
      await p.locator('.campus').scrollIntoViewIfNeeded()
      await p.waitForSelector('.campus[data-mode=all]')
      await p.waitForSelector('.player[data-running=false]')
      await p.clock.fastForward(1800)
      await p.waitForSelector('.campus[data-mode=yours]')
      await p.clock.fastForward(4000)
      assert.equal(await player.getAttribute('data-step'), '0')
    }
  }
  await p.close()
}

async function checkSound() {
  const p = await pageFor(390, { hasTouch: true })
  await p.addInitScript(() => {
    // Observe the real output bus. Never request a microphone or speakers.
    window.envelopes = []
    const start = OscillatorNode.prototype.start
    OscillatorNode.prototype.start = function (...args) {
      window.envelopes.push(this.type)
      return start.apply(this, args)
    }
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (node, ...args) {
      if (node === this.context.destination) {
        const analyser = this.context.createAnalyser()
        analyser.fftSize = 8192
        connect.call(this, analyser)
        window.demoAnalyser = analyser
      }
      return connect.call(this, node, ...args)
    }
  })
  await load(p)
  const sound = p.locator('.admissions .demo-sound')
  const topic = p.getByRole('button', { name: 'Scholarship', exact: true })
  await topic.tap()
  assert.deepEqual(await p.evaluate(() => window.envelopes), [])
  await sound.tap()
  await p.waitForFunction(() => {
    const a = window.demoAnalyser
    if (!a) return false
    const samples = new Float32Array(a.fftSize)
    a.getFloatTimeDomainData(samples)
    return samples.some(s => Math.abs(s) > 0.005)
  })
  await p.locator('.admissions .demo-back').tap()
  await topic.tap()
  assert.deepEqual(await p.evaluate(() => window.envelopes), ['sine', 'triangle', 'sine'])
  assert.equal(await p.locator('.demo-sound[aria-checked=true]').count(), 3)
  await p.locator('.project[data-kind=campus] .case-link').tap()
  await p.waitForSelector('.case .demo-sound[aria-checked=true]')
  await p.locator('.demo-sound').tap()
  await p.locator('.demo-next').tap()
  assert.equal(await p.evaluate(() => window.envelopes.length), 3)
  await p.close()

  const unsupported = await pageFor(320)
  await unsupported.addInitScript(() => { window.AudioContext = undefined })
  await load(unsupported, 'leadership/')
  await unsupported.locator('.demo-sound').click()
  assert.ok(await unsupported.getByText('Audio unavailable').isVisible())
  await unsupported.locator('.demo-next').click()
  assert.equal(await unsupported.locator('.player').getAttribute('data-step'), '1')
  await unsupported.close()
}

async function checkSignature() {
  const p = await pageFor(360, { hasTouch: true, reducedMotion: 'no-preference' })
  // Record the actual first paint before the short animation finishes, even on slower runners.
  await p.addInitScript(() => {
    document.addEventListener('animationstart', e => {
      if (e.animationName !== 'signature-write' || window.opening) return
      const mark = document.querySelector('.brand-mark .monogram').getBoundingClientRect()
      window.opening = {
        color: getComputedStyle(document.querySelector('.site-header'), '::before').backgroundColor,
        x: mark.x + mark.width / 2, y: mark.y + mark.height / 2,
      }
    })
  })
  await load(p)
  await p.waitForFunction(() => window.opening && !document.documentElement.classList.contains('signing'))
  const start = await p.evaluate(() => window.opening)
  assert.equal(start.color, 'rgb(0, 0, 0)')
  assert.ok(Math.abs(start.x - 180) < 10 && Math.abs(start.y - 422) < 10)
  const logo = await p.locator('.brand-mark .monogram').boundingBox()
  assert.ok(logo.x < 30 && logo.y < 25 && logo.width === 32)
  assert.equal(await p.locator('.brand-mark .monogram-nib').isVisible(), false)
  await p.locator('#pin-trace').tap()
  await p.waitForSelector('#evidence')
  await p.goBack()
  await p.waitForSelector('#pin-trace')
  assert.equal(await p.locator('html.signing').count(), 0)
  await load(p, 'work/unisync/')
  assert.equal(await p.evaluate(() => !!window.opening || document.documentElement.classList.contains('signing')), false)
  await load(p, '#skills')
  assert.equal(await p.evaluate(() => !!window.opening || document.documentElement.classList.contains('signing')), false)

  // Sample the browser's actual interpolated stroke, independent of the frame rate.
  await load(p)
  await p.waitForFunction(() => window.opening)
  const samples = await p.evaluate(() => {
    const strokes = document.getAnimations().filter(a => a.animationName === 'signature-write')
    const { delay, duration } = strokes[0].effect.getTiming()
    const offset = selector => parseFloat(getComputedStyle(document.querySelector(selector)).strokeDashoffset)
    strokes.forEach(a => a.pause())
    return Array.from({ length: 25 }, (_, i) => {
      strokes.forEach(a => { a.currentTime = delay + duration * i / 24 })
      return [1 - offset('.monogram-stroke'), -offset('.monogram-nib')]
    })
  })
  samples.forEach(([ink, tip], i) => {
    assert.ok(Math.abs(ink - tip) < .002, 'The gold tip must track the ink')
    if (i) assert.ok(ink > samples[i - 1][0], 'The pen must advance between turns')
  })
  await p.keyboard.press('Tab')
  assert.equal(await p.locator('html.signing').count(), 0)
  assert.ok(await p.locator('.skip-link:focus').count())
  await p.close()
  console.log('Passed pen movement, landing, keyboard skip, Back, deep links and project entry.')
}

async function checkAbout() {
  for (const width of [390, 1280]) {
    const p = await pageFor(width, { hasTouch: width === 390 })
    const requests = []
    p.on('request', r => { if (r.url().includes('about-scenes-')) requests.push(r.url()) })
    await load(p, '#about')
    const height = () => p.locator('.interview').evaluate(el => el.offsetHeight)
    const initial = await height()
    const focus = id => p.waitForFunction(id => document.activeElement?.id === id, id)
    const current = async id => {
      await p.waitForSelector('#reply-' + id + ':visible')
      assert.equal(await p.getByRole('tabpanel').count(), 1)
      assert.equal(await p.locator('#ask-' + id).getAttribute('aria-selected'), 'true')
      assert.equal(await height(), initial, 'Changing questions should keep the next section still')
    }
    await current('intro')
    await p.locator('#ask-intro').focus()
    await p.keyboard.press('ArrowRight')
    await current('buddy')
    await p.keyboard.press('End')
    await current('next')
    await p.keyboard.press('Home')
    await current('intro')
    if (width === 390) await p.locator('#ask-team').tap()
    else await p.locator('#ask-team').click()
    await current('team')
    await p.locator('#reply-team img').evaluate(img => img.decode())
    assert.equal(requests.length, 1, 'Share the artwork across all replies')
    await scan(p, 'About ' + width)
    for (const id of ['reply-link-team', 'skill-rag', 'experience-buddy']) {
      await p.locator('#' + id).click()
      await p.waitForSelector('.case-title')
      const back = p.locator('.back-link')
      assert.match(await back.innerText(), /Back to About/)
      await back.click()
      await focus(id)
      await current('team')
    }
    await p.close()
  }
  console.log('Passed About questions, keyboard and touch controls, artwork reuse and return links.')
}

async function checkMobile() {
  const p = await pageFor(390, {hasTouch:true, reducedMotion:'no-preference'})
  await load(p)
  assert.equal(await p.locator('dialog[open]').count(), 0)
  await p.locator('.menu-toggle').tap()
  await p.keyboard.press('Escape')
  assert.ok(await p.locator('.menu-toggle').evaluate(el => el === document.activeElement))
  await p.locator('.menu-toggle').tap()
  await p.locator('#mobile-menu a').last().tap()
  await p.waitForFunction(() => document.activeElement?.id === 'contact')
  let messages = 0
  await p.route('**/api/contact', route => {
    messages++
    assert.equal(route.request().method(), 'POST')
    assert.equal(route.request().postDataJSON().message, 'Local test only')
    return route.fulfill({ json: {success:messages===2} })
  })
  // Simulate a static preview and a configured host. Neither case contacts a real inbox.
  await p.evaluate(() => {
    document.querySelector('meta[name="portfolio-contact"]')?.remove()
    Object.defineProperty(navigator, 'clipboard', {value: {
      writeText: async text => {window.copiedDraft = text},
    }})
  })
  await p.locator('.message-toggle').tap()
  assert.equal(await p.locator('input[name=email]').getAttribute('required'), null)
  await p.locator('textarea').fill('Local test only')
  await p.locator('.contact-form [type=submit]').tap()
  await p.waitForSelector('.form-status.is-copied')
  assert.equal(messages,0)
  assert.ok((await p.evaluate(() => window.copiedDraft)).includes('Local test only'))
  assert.equal(await p.locator('textarea').inputValue(), 'Local test only')
  await p.locator('.message-toggle').tap()
  await p.evaluate(() => {
    const tag = document.createElement('meta')
    tag.name = 'portfolio-contact'
    tag.content = 'enabled'
    document.head.appendChild(tag)
  })
  await p.locator('.message-toggle').tap()
  assert.ok(await p.locator('input[name=email]').evaluate(el => el.required))
  await p.locator('input[name=name]').fill('Example')
  await p.locator('input[name=email]').fill('visitor@example.com')
  await p.getByRole('button', {name:'Send message'}).tap()
  await p.waitForSelector('.form-status.is-error')
  assert.equal(await p.locator('textarea').inputValue(), 'Local test only')
  await p.locator('.contact-form [type=submit]').tap()
  await p.waitForSelector('.form-status.is-sent')
  assert.equal(messages,2)
  assert.equal(await p.locator('textarea').inputValue(), '')
  await p.locator('.header-tools .btn').tap()
  await p.waitForSelector('dialog.resume-viewer[open]')
  await p.goBack()
  await p.waitForSelector('dialog.resume-viewer[open]', {state:'hidden'})
  await p.close()
  const plain = await pageFor(390,{javaScriptEnabled:false})
  await plain.goto(root)
  assert.ok(await plain.locator('.primary-nav').isVisible())
  assert.ok(await plain.locator('.contact-email').isVisible())
  assert.ok(!(await plain.locator('.contact-form').isVisible()))
  assert.ok((await plain.locator('.header-tools .btn').getAttribute('href')).endsWith('/Resume_Mahesh.pdf'))
  await plain.locator('.map-pin').first().click()
  await plain.waitForSelector('h1.case-title')
  assert.equal(await plain.locator('h1').innerText(), 'SRU Buddy')
  await plain.goto(root + 'work/campusos/')
  assert.match(await plain.locator('.agenda').innerText(), /Lab A/)
  assert.equal(await plain.locator('.demo-bar').isVisible(), false)
  await plain.close()
}

// Regression checks for the three journeys in the December portfolio review.
async function checkReview() {
  for (const width of [390, 1280]) {
    const p = await pageFor(width, {
      hasTouch: width === 390,
      reducedMotion: width === 390 ? 'no-preference' : 'reduce',
    })
    await load(p)
    const focused = id => p.waitForFunction(expected => document.activeElement?.id === expected, id)
    const open = async selector => {
      await p.locator(selector).scrollIntoViewIfNeeded()
      await p.locator(selector).focus()
      await p.keyboard.press('Enter')
    }
    for (const id of ['pin-trace', 'pin-campus', 'pin-match', 'pin-club', 'sru-buddy-story', 'campusos-story', 'unisync-story']) {
      const pin = id.startsWith('pin-')
      await open('#' + id)
      await p.waitForSelector('h1.case-title')
      assert.match(await p.locator('.back-link').innerText(), pin ? /Back to campus/ : /Back to /)
      if (pin) await p.locator('.back-link').click()
      else await p.goBack()
      await focused(id)
      const y = await p.evaluate(() => window.scrollY)
      if (id === 'unisync-story') {
        await p.keyboard.press('Tab')
        assert.ok(await p.evaluate(previous => window.scrollY >= previous - 30, y))
      }
    }

    await p.locator('#awards summary').click()
    await p.locator('#highlight-3').click()
    await focused('bnp')
    assert.equal(await p.locator('#awards').evaluate(el => el.open), true)
    await p.locator('#highlight-1').click()
    await focused('education')
    assert.equal(await p.locator('#education').evaluate(el => el.open), true)
    await p.locator('#highlight-0').click()
    await focused('evidence')
    assert.match(await p.locator('#evidence').innerText(), /Kakatiya Solutions/)
    await p.goBack()
    await focused('highlight-0')
    assert.equal(await p.locator('#education').evaluate(el => el.open), true)

    await p.locator('.message-toggle').click()
    await p.waitForFunction(() => document.activeElement?.getAttribute('name') === 'name')
    await p.fill('[name=name]', 'Example')
    await p.fill('[name=email]', 'test@example.com')
    await p.selectOption('[name=topic]', 'Something else')
    await p.fill('textarea', 'Unsent local test')
    await p.locator('.message-toggle').click()
    await open('#unisync-story')
    await p.waitForSelector('#ask-unisync')
    await p.goBack()
    await focused('unisync-story')
    await p.locator('.message-toggle').click()
    assert.equal(await p.inputValue('textarea'), 'Unsent local test')
    await open('#unisync-story')
    await p.waitForSelector('#ask-unisync')
    await p.locator('#ask-unisync').click()
    await p.waitForSelector('.switch-question')
    assert.equal(await p.inputValue('[name=topic]'), 'Something else')
    assert.equal(await p.inputValue('[name=email]'), 'test@example.com')
    await p.locator('.switch-question button').click()
    assert.equal(await p.inputValue('[name=project]'), 'UniSync')
    assert.equal(await p.inputValue('textarea'), 'Unsent local test')
    assert.ok(!await p.evaluate(() => JSON.stringify([location.href,history.state,localStorage,sessionStorage]).includes('Unsent local test')))
    await p.selectOption('[name=project]', '')
    await p.getByRole('button',{name:'Discard draft'}).click()
    assert.equal(await p.inputValue('textarea'), '')
    assert.equal(await p.inputValue('[name=email]'), '')
    await open('#campusos-story')
    await p.locator('#ask-campusos').click()
    await p.waitForSelector('[name=project]')
    assert.equal(await p.inputValue('[name=project]'), 'CampusOS')
    await scan(p, 'compose ' + width)

    await load(p, 'work/campusos/')
    await p.getByRole('radio', { name: 'Data science' }).click()
    assert.match(await p.locator('.week-note').innerText(), /Data science in Lab B/)
    await p.locator('.demo-next').click()
    assert.match(await p.locator('.week-note').innerText(), /Networks in C12/)
    await load(p, 'work/unisync/')
    await p.locator('#clues summary').click()
    await p.locator('#clues a').click()
    await focused('decisions')
    assert.ok(await p.locator('#decisions').isVisible())
    await p.close()
  }

  const phone = await pageFor(360, {hasTouch:true})
  await load(phone)
  for (const [term, id] of [['AWS','aws'],['BNP','bnp'],['Java','reader-skills'],['AI-900','reader-credentials'],['Azure','reader-credentials'],['RAG','validation'],['Python','case-title'],['timetable','case-title']]) {
    await phone.keyboard.press('Control+k')
    await phone.getByRole('combobox',{name:'Search actions'}).fill(term)
    await phone.keyboard.press('Enter')
    await phone.waitForFunction(id => document.activeElement?.id === id, id)
    if (id.startsWith('reader-')) {
      await phone.keyboard.press('Escape')
      await phone.waitForSelector('.resume-viewer[open]', {state:'hidden'})
    } else if (id === 'validation') {
      assert.ok(await phone.locator('#validation a[href*="test_scholarship"]').isVisible())
    } else if (id === 'case-title') {
      assert.equal(await phone.locator('h1').innerText(), term === 'Python' ? 'SRU Buddy' : 'CampusOS')
    }
  }
  await phone.locator('.header-tools .btn').tap()
  await phone.waitForSelector('.reader')
  assert.equal(await phone.locator('.reader a[href*="sru.edu.in"]').count(),1)
  await scan(phone, 'reader')
  await phone.locator('.reader-switch').tap()
  await phone.waitForSelector('.resume-page img')
  await phone.goBack()
  await phone.waitForSelector('.resume-viewer[open]', {state:'hidden'})
  assert.ok(await phone.locator('.header-tools .btn').evaluate(el => document.activeElement === el))
  await phone.close()

  for (const [width, deviceScaleFactor] of [[390,1],[390,2],[390,3],[1280,2]]) {
    const p = await pageFor(width, { deviceScaleFactor })
    const requests = []
    p.on('request', r => { if (/campus-(768|1448).*webp/.test(r.url())) requests.push(r.url()) })
    await load(p)
    await p.locator('.admissions').scrollIntoViewIfNeeded()
    await p.waitForFunction(() => document.querySelector('.admissions .landmark img')?.naturalWidth > 0)
    assert.equal(requests.length, 1, 'One shared map image per cold load at ' + width + 'px ' + deviceScaleFactor + 'x')
    await p.close()
  }
  console.log('Passed navigation, drafts, case context, search, résumé text, schedule and image reuse.')
}

try {
  await checkSignature()
  await checkAbout()
  await checkReview()
  await checkRoutes()
  await checkInteractions()
  await checkSound()
  await checkAnimations()
  await checkMobile()
  console.log('Checked 5 routes at 9 widths, ' + checks + ' axe scans, Web Audio, interactive demos, form mocks, print and JS off.')
  assert.deepEqual([...issues], [])
} finally {
  for (const issue of issues) console.log('Finding:', issue)
  await browser.close()
  server.httpServer.close()
}
