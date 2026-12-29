// Production build: client bundle → server bundle → prerendered HTML per route.
//   node scripts/build.mjs [--base /sub-path/]
// Environment: VITE_PUBLIC_SITE_URL (absolute site URL used in canonical/OG tags).
import { createHash } from 'node:crypto'
import { build } from 'vite'
import { mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const args = process.argv.slice(2)
let base = '/'
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--base') base = args[++i]
  else if (args[i].startsWith('--base=')) base = args[i].slice(7)
}
if (!base.startsWith('/')) base = '/' + base
if (!base.endsWith('/')) base += '/'

const site = (process.env.VITE_PUBLIC_SITE_URL || 'https://www.mahesh06.in').replace(/\/+$/, '')
const dist = resolve(root, 'dist')
const ssrOut = resolve(root, 'node_modules/.prerender')

await build({ root, base, logLevel: 'info' })
await build({
  root,
  base,
  logLevel: 'warn',
  build: { ssr: 'src/entry-server.tsx', outDir: ssrOut, emptyOutDir: true },
})

const server = await import(pathToFileURL(resolve(ssrOut, 'entry-server.js')).href)
let template = readFileSync(resolve(dist, 'index.html'), 'utf8')
// Send only a capability flag to the browser. Static previews keep drafts local.
if (process.env.VERCEL === '1' && process.env.WEB3FORMS_ACCESS_KEY) {
  template = template.replace('<!--app-head-->', '<meta name="portfolio-contact" content="enabled" />\n    <!--app-head-->')
}
// Preload the two faces used above the fold.
const assets = readdirSync(resolve(dist, 'assets'))
const preloads = ['bricolage', 'plex-sans-400']
  .map((name) => assets.find((f) => f.startsWith(name + '-') && f.endsWith('.woff2')))
  .filter(Boolean)
  .map((f) => `<link rel="preload" href="${base}assets/${f}" as="font" type="font/woff2" crossorigin />`)
  .join('\n    ')
template = template.replace('<!--app-head-->', preloads + '\n    <!--app-head-->')

// Content Security Policy. A meta tag, so it also applies on hosts without custom
// headers (GitHub Pages). The only inline script is the pre-paint theme and reading view script,
// allowed by its hash; JSON-LD blocks are data, not scripts, so they need no entry.
const inlineScripts = [...template.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)]
const scriptHashes = inlineScripts.map(
  (match) => `'sha256-${createHash('sha256').update(match[1]).digest('base64')}'`,
)
const csp = [
  "default-src 'self'",
  `script-src 'self' ${scriptHashes.join(' ')}`,
  // React sets a few style attributes (figure positions, résumé zoom).
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "form-action 'self'",
  "base-uri 'self'",
  "object-src 'none'",
].join('; ')
template = template.replace(
  '<meta charset="utf-8" />',
  `<meta charset="utf-8" />\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />`,
)

function page(path, notFound = false) {
  return template
    .replace('<!--app-head-->', server.headTags(path, site, notFound))
    .replace('<div id="root">', `<div id="root" data-path="${path}">`)
    .replace('<!--app-html-->', server.render(path))
}

for (const path of server.routes) {
  const file = path === '/' ? resolve(dist, 'index.html') : resolve(dist, '.' + path, 'index.html')
  mkdirSync(dirname(file), { recursive: true })
  writeFileSync(file, page(path))
  console.log('prerendered', path)
}
// Preserve shared links to retired pages on static hosts, even without JS.
for (const [oldPath, newPath] of [
  ['work/club-platform', 'leadership'],
  ['work/unisyntx', 'work/unisync'],
]) {
  const dir = resolve(dist, oldPath)
  mkdirSync(dir, { recursive: true })
  writeFileSync(resolve(dir, 'index.html'), `<!doctype html><html lang="en"><head>
    <meta charset="utf-8"><meta name="robots" content="noindex">
    <meta http-equiv="refresh" content="0;url=${base}${newPath}/">
    <link rel="canonical" href="${site}/${newPath}/"><title>Page moved</title>
    </head><body><a href="${base}${newPath}/">Continue to the updated page</a></body></html>`)
}
writeFileSync(resolve(dist, '404.html'), page('/404', true))

writeFileSync(
  resolve(dist, 'sitemap.xml'),
  `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${server.routes
    .map((p) => `  <url><loc>${site}${p === '/' ? '/' : p + '/'}</loc></url>`)
    .join('\n')}\n</urlset>\n`,
)
writeFileSync(resolve(dist, 'robots.txt'), `User-agent: *\nAllow: /\n\nSitemap: ${site}/sitemap.xml\n`)
rmSync(ssrOut, { recursive: true, force: true })
console.log(`\nBuilt ${server.routes.length} routes for ${site} (base ${base})`)
