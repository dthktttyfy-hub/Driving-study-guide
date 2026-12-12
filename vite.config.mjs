import { randomUUID } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import { buildInfo } from './scripts/build-info.mjs'

/** Parse Cloudflare Pages `_headers` into [{ pattern, headers: [[name, value]] }]. */
function parseHeaderBlocks (text) {
  const blocks = []
  let current
  for (const raw of text.split(/\r?\n/)) {
    if (!raw.trim()) continue
    if (!/^\s/.test(raw)) {
      current = { pattern: raw.trim(), headers: [] }
      blocks.push(current)
      continue
    }
    if (!current) continue
    const at = raw.indexOf(':')
    if (at > 0) current.headers.push([raw.slice(0, at).trim(), raw.slice(at + 1).trim()])
  }
  return blocks
}

/**
 * `vite preview` ignores public/_headers, so the browser tests would never see
 * the hosted policy. Apply the `/*` block from the same file the deploy uses.
 *
 * The local preview drops upgrade-insecure-requests: WebKit upgrades even
 * http://127.0.0.1 subresources for that directive and then fails every asset
 * with an SSL error, which would blank the preview. Production is HTTPS, where
 * the directive is kept and is a no-op for our same-origin assets.
 */
function previewHeadersPlugin () {
  return {
    name: 'road-ready-preview-headers',
    configurePreviewServer (server) {
      const blocks = parseHeaderBlocks(readFileSync(new URL('./public/_headers', import.meta.url), 'utf8'))
      const all = blocks.find(block => block.pattern === '/*')
      if (!all) return
      server.middlewares.use((_request, response, next) => {
        for (const [name, value] of all.headers) {
          const preview = name === 'Content-Security-Policy'
            ? value.split(';').map(part => part.trim()).filter(part => part !== 'upgrade-insecure-requests').join('; ')
            : value
          response.setHeader(name, preview)
        }
        next()
      })
    },
  }
}

export default defineConfig(() => {
  const { version } = JSON.parse(readFileSync(new URL('./package.json', import.meta.url), 'utf8'))
  const info = JSON.stringify(buildInfo(version, new Date(), randomUUID()))
  return {
    define: { __ROAD_READY_BUILD__: info },
    build: {
      // The intersection walkthrough artwork ships as standalone vector files
      // (#152): the service worker precaches the real files, and the browser
      // tests read the loaded assets instead of inlined data URLs.
      assetsInlineLimit: file => (file.endsWith('.svg') ? false : undefined),
    },
    plugins: [previewHeadersPlugin(), {
      name: 'road-ready-build-info',
      generateBundle() {
        this.emitFile({ type: 'asset', fileName: 'build-info.json', source: info + '\n' })
      },
    }],
  }
})
