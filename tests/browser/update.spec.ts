import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import { startGroupCheck } from './lesson-flow'
import { expect, test } from '@playwright/test'

const types: Record<string, string> = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', webmanifest: 'application/manifest+json' }

test('a cached update waits until the student saves and preserves the lesson', async ({ page }) => {
  const dist = resolve('dist')
  let updated = false
  const server = createServer((req, res) => {
    void (async () => {
      try {
        const path = new URL(req.url ?? '/', 'http://127.0.0.1').pathname
        const file = resolve(dist, '.' + (path === '/' ? '/index.html' : path))
        if (!file.startsWith(dist + sep)) { res.writeHead(404).end(); return }
        const kind = file.split('.').at(-1)!
        let body: string | Buffer = await readFile(file)
        if (updated && path === '/sw.js') body = body.toString().replace(/const RELEASE = "[^"]+"/, 'const RELEASE = "browser-test-update"')
        if (updated && file.endsWith('index.html')) body = body.toString().replace('<title>Road Ready SD</title>', '<title>Road Ready SD updated</title>')
        res.writeHead(200, { 'Content-Type': types[kind] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(body)
      } catch { res.writeHead(404).end() }
    })()
  })
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  try {
    const address = server.address()
    if (typeof address === 'string' || !address) throw new Error('Missing test address')
    await page.goto('http://127.0.0.1:' + address.port)
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    await page.getByRole('button', { name: 'Start studying' }).click()
    await startGroupCheck(page)
    await page.getByRole('button', { name: 'Stop completely and yield before proceeding' }).click()
    await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
    updated = true
    await page.evaluate(async () => { await (await navigator.serviceWorker.ready).update() })
    await page.waitForFunction(async () => !!(await navigator.serviceWorker.ready).waiting)
    await expect(page.getByRole('button', { name: 'Apply update' })).toHaveCount(0)
    await page.getByRole('button', { name: 'Save and exit' }).click()
    await page.getByRole('button', { name: 'Apply update' }).click()
    await expect(page).toHaveTitle('Road Ready SD updated')
    await page.getByRole('button', { name: 'Resume activity' }).click()
    await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  } finally {
    server.closeAllConnections()
    await new Promise<void>(resolve => server.close(() => resolve()))
  }
})
