import { mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { build } from 'vite'

const output = resolve('dist')
const serverOutput = resolve('dist-ssr')
const escapeHtml = (value) => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;')
  .replaceAll('<', '&lt;').replaceAll('>', '&gt;')

try {
  await build({
    logLevel: 'warn',
    build: { ssr: 'src/entry-server.tsx', outDir: serverOutput, copyPublicDir: false },
  })
  const { render, staticPagePaths } = await import(pathToFileURL(resolve(serverOutput, 'entry-server.js')))
  const template = await readFile(resolve(output, 'index.html'), 'utf8')

  for (const path of [...staticPagePaths, '/404']) {
    const { html, metadata, structuredData } = render(path)
    const canonical = new URL(metadata.path, 'https://xensible.com').href
    let page = template
      .replace('<div id="root"></div>', () => `<div id="root">${html}</div>`)
      .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escapeHtml(metadata.title)}</title>`)
      .replace(/<link\s+rel="canonical"[^>]*>/, () => `<link rel="canonical" href="${escapeHtml(canonical)}" />`)
      .replace(/<script id="xensible-structured-data"[^>]*>[\s\S]*?<\/script>/,
        () => `<script id="xensible-structured-data" type="application/ld+json">${JSON.stringify(structuredData).replaceAll('<', '\\u003c')}</script>`)

    for (const [attribute, key, value] of [
      ['name', 'description', metadata.description],
      ['name', 'robots', metadata.robots ?? 'index,follow'],
      ['property', 'og:title', metadata.title],
      ['property', 'og:description', metadata.description],
      ['property', 'og:url', canonical],
      ['name', 'twitter:title', metadata.title],
      ['name', 'twitter:description', metadata.description],
    ]) {
      page = page.replace(new RegExp(`<meta\\s+${attribute}="${key}"\\s+content="[^"]*"\\s*/?>`),
        () => `<meta ${attribute}="${key}" content="${escapeHtml(value)}" />`)
    }

    // GitHub Pages serves /page.html at /page with HTTP 200. Keep the existing URLs.
    const filename = resolve(output, path === '/' ? 'index.html' : `${path.slice(1)}.html`)
    await mkdir(dirname(filename), { recursive: true })
    await writeFile(filename, page)
  }
  console.log(`Published HTML for ${staticPagePaths.length} routes and the genuine 404 page.`)
} finally {
  await rm(serverOutput, { recursive: true, force: true })
}
