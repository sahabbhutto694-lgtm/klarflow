// Writes one indexable HTML file per SEO route, plus sitemap, robots and the service worker precache list.
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { HOME, PAGES } from '../src/lib/seo.js'

const SITE = (process.env.SITE_URL || 'https://klarflow.example').replace(/\/$/, '')
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const template = readFileSync('dist/index.html', 'utf8')

for (const page of [HOME, ...PAGES]) {
  const url = SITE + page.path
  const head = [
    `<link rel="canonical" href="${url}" />`,
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${esc(page.title)}" />`,
    `<meta property="og:description" content="${esc(page.description)}" />`,
    `<meta property="og:url" content="${url}" />`,
    `<meta property="og:image" content="${SITE}/icon.svg" />`,
  ]
  const body = [`<h1>${esc(page.title)}</h1><p>${esc(page.description)}</p>`]
  if (page.faq) body.push('<h2>Frequently asked questions</h2>', ...page.faq.map(([q, a]) => `<h3>${esc(q)}</h3><p>${esc(a)}</p>`))
  body.push(`<ul>${PAGES.map((p) => `<li><a href="/klarflow${p.path}">${esc(p.title)}</a></li>`).join('')}</ul>`)
  const html = template
    .replace(/<title>.*?<\/title>/, () => `<title>${esc(page.title)}</title>`)
    .replace(/(<meta name="description" content=")[^"]*/, (_, a) => a + esc(page.description))
    .replace('</head>', () => `  ${head.join('\n  ')}\n</head>`)
    .replace('<div id="root"></div>', () => `<div id="root">${body.join('')}</div>`)
  writeFileSync(page.path === '/' ? 'dist/index.html' : `dist${page.path}.html`, html)
}

const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[HOME, ...PAGES].map((p) => `  <url><loc>${SITE}${p.path}</loc></url>`).join('\n')}
</urlset>
`
const robots = `User-agent: *\nAllow: /\n\nSitemap: ${SITE}/sitemap.xml\n`
for (const dir of ['dist', 'public']) {
  writeFileSync(`${dir}/sitemap.xml`, sitemap)
  writeFileSync(`${dir}/robots.txt`, robots)
}

const assets = ['/klarflow/', ...PAGES.map((p) => '/klarflow' + p.path), '/klarflow/theme.js', '/klarflow/manifest.json', '/klarflow/icon.svg',
  // latin and latin-ext cover European text; other font subsets load on demand
  ...readdirSync('dist/assets').filter((f) => !f.endsWith('.woff2') || /-latin(-ext)?-/.test(f)).map((f) => `/klarflow/assets/${f}`)]
const version = createHash('sha256').update(assets.join() + readFileSync('dist/index.html')).digest('hex').slice(0, 10)
writeFileSync('dist/sw.js', readFileSync('public/sw.js', 'utf8')
  .replace("'klarflow-__VERSION__'", () => `'klarflow-${version}'`)
  .replace('const ASSETS = __ASSETS__', () => `const ASSETS = ${JSON.stringify(assets)}`))

if (!process.env.SITE_URL) console.warn('NOTE: SITE_URL is not set; canonical and sitemap URLs use https://klarflow.example')
