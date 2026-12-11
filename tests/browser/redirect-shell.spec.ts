import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import { startGroupCheck } from './lesson-flow'
import { expect, test } from '@playwright/test'

const types: Record<string, string> = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', webmanifest: 'application/manifest+json' }

for (const upgrade of [false, true]) {
  test(`${upgrade ? 'the deployed worker recovers during update' : 'a fresh installation reloads'} on a redirecting host`, async ({ page, context }) => {
    const dist = resolve('dist')
    let serveOldWorker = upgrade
    const server = createServer((req, res) => {
      void (async () => {
        try {
          const path = new URL(req.url ?? '/', 'http://127.0.0.1').pathname
          if (path === '/index.html') { res.writeHead(308, { Location: '/' }).end(); return }
          const file = resolve(dist, '.' + (path === '/' ? '/index.html' : path))
          if (!file.startsWith(dist + sep)) { res.writeHead(404).end(); return }
          let body: string | Buffer = await readFile(file)
          if (serveOldWorker && path === '/') body = body.toString().replace('<title>Road Ready SD</title>', '<title>Road Ready SD previous release</title>')
          if (serveOldWorker && path === '/sw.js') {
            const constants = body.toString().split('\n').slice(0, 2).join('\n').replace(/const RELEASE = "[^"]+"/, 'const RELEASE = "deployed-worker"')
            body = constants + '\n' + await readFile('tests/browser/fixtures/deployed-worker.js', 'utf8')
          }
          res.writeHead(200, { 'Content-Type': types[file.split('.').at(-1)!] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(body)
        } catch { res.writeHead(404).end() }
      })()
    })
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
    try {
      const address = server.address()
      if (!address || typeof address === 'string') throw new Error('Missing test address')
      const url = 'http://127.0.0.1:' + address.port
      await page.goto(url)
      await page.waitForFunction(() => !!navigator.serviceWorker.controller)
      await page.getByRole('button', { name: 'Start studying' }).click()
      await startGroupCheck(page)
      await page.getByRole('button', { name: 'Stop completely and yield before proceeding' }).click()
      await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
      if (upgrade) {
        // This fixture is the worker deployed before #30 (bac8f9c), using this
        // build's assets. Prove the original redirected cache exists first.
        expect(await page.evaluate(async () => (await (await caches.open('road-ready-sd-deployed-worker')).match(new URL('index.html', location.href).href))?.redirected)).toBe(true)
        serveOldWorker = false
        await page.evaluate(async () => { await (await navigator.serviceWorker.ready).update() })
        await page.waitForFunction(async () => (await navigator.serviceWorker.ready).waiting?.state === 'installed')
        await expect.poll(() => page.evaluate(async () => (await (await caches.open('road-ready-sd-deployed-worker')).match(new URL('index.html', location.href).href))?.redirected)).toBe(false)
        // The repaired shell is usable even before the new worker activates.
        await page.reload()
        await expect(page).toHaveTitle('Road Ready SD previous release')
        await page.getByRole('button', { name: 'Resume activity' }).click()
        await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
        await page.getByRole('button', { name: 'Save and exit' }).click()
        await Promise.all([
          page.waitForEvent('framenavigated', { predicate: frame => frame === page.mainFrame() }),
          page.getByRole('button', { name: 'Apply update' }).click(),
        ])
        await expect(page).toHaveTitle('Road Ready SD')
      }
      await page.reload()
      await expect(page).toHaveTitle('Road Ready SD')
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
      await context.setOffline(true)
      const relaunched = await context.newPage()
      await relaunched.goto(url)
      await relaunched.getByRole('button', { name: 'Resume activity' }).click()
      await expect(relaunched.getByText('Correct!', { exact: true })).toBeVisible()
    } finally {
      server.closeAllConnections()
      await new Promise<void>(resolve => server.close(() => resolve()))
    }
  })
}
