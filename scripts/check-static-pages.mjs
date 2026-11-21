import assert from 'node:assert/strict'
import { readFile, stat } from 'node:fs/promises'
import { resolve } from 'node:path'

const output = resolve('dist')
const origin = 'https://xensible.com'
const sitemap = await readFile(resolve(output, 'sitemap.xml'), 'utf8')
const urls = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((match) => new URL(match[1]))
const pageFile = (path) => resolve(output, path === '/' ? 'index.html' : `${path.slice(1)}.html`)
const exists = async (file) => { try { return (await stat(file)).isFile() } catch { return false } }
const basePath = (process.env.VITE_BASE_PATH ?? '/').replace(/\/$/, '')
const stripBase = (path) => basePath && path.startsWith(`${basePath}/`) ? path.slice(basePath.length) : path
let checkedLinks = 0

for (const url of urls) {
  assert.equal(url.origin, origin)
  const html = await readFile(pageFile(url.pathname), 'utf8')
  assert.match(html, /<div id="root"><.+<h1[ >]/, `${url.pathname}: missing rendered page content`)
  assert.match(html, /<meta name="robots" content="index,follow"/, `${url.pathname}: not indexable`)
  assert.ok(html.includes(`<link rel="canonical" href="${url.href}"`), `${url.pathname}: incorrect canonical URL`)
  assert.ok(!html.includes('Page Not Found | Xensible'), `${url.pathname}: rendered an error page`)
  const schema = JSON.parse(html.match(/id="xensible-structured-data"[^>]*>([\s\S]*?)<\/script>/)[1])
  assert.ok(schema['@graph'].some((item) => item.url === url.href && item.name), `${url.pathname}: missing page schema`)
  assert.ok(html.match(/<title>([^<]+)<\/title>/)?.[1], `${url.pathname}: missing title`)
  assert.ok(html.match(/<meta name="description" content="([^"]+)"/)?.[1], `${url.pathname}: missing description`)

  for (const match of html.matchAll(/(?:href|src)="([^"]+)"/g)) {
    const value = match[1].replaceAll('&amp;', '&')
    if (/^(mailto:|tel:|data:)/.test(value)) continue
    const link = new URL(value, url)
    if (link.origin !== origin) continue
    const path = stripBase(link.pathname)
    const targetFile = await exists(resolve(output, path.slice(1)))
      ? resolve(output, path.slice(1)) : pageFile(path)
    assert.ok(await exists(targetFile), `${url.pathname}: broken local link ${value}`)
    if (link.hash && targetFile.endsWith('.html')) {
      const target = await readFile(targetFile, 'utf8')
      assert.ok(target.includes(`id="${decodeURIComponent(link.hash.slice(1))}"`), `${url.pathname}: missing anchor ${value}`)
    }
    checkedLinks++
  }
}

for (const path of ['/instructor', '/curricula/expert', '/curricula/expert/ai-fluency-essentials', '/thanks']) {
  const html = await readFile(pageFile(path), 'utf8')
  assert.match(html, /<meta name="robots" content="noindex,follow"/, `${path}: must remain excluded from search`)
  if (path !== '/thanks') assert.match(html, /type="password"/, `${path}: must start with its access gate locked`)
}
const missing = await readFile(resolve(output, '404.html'), 'utf8')
assert.match(missing, /Page Not Found \| Xensible/)
assert.match(missing, /<meta name="robots" content="noindex,follow"/)
assert.ok(!missing.includes('location.replace('), 'Unknown pages must not redirect to the home page')
assert.ok(!await exists(pageFile('/not-a-real-page')), 'Unknown routes must remain genuine 404s')
console.log(`Checked ${urls.length} sitemap pages, ${checkedLinks} local links/assets, gated pages, and the 404 page.`)
