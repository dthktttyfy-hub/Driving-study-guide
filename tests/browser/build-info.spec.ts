import { execFileSync } from 'node:child_process'
import { createServer } from 'node:http'
import { mkdtemp, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve, sep } from 'node:path'
import { expect, test } from '@playwright/test'

const types: Record<string, string> = { html: 'text/html', js: 'text/javascript', css: 'text/css', json: 'application/json' }

type BuildInfo = { buildId: string; version: string; buildDate: string }

test('Settings identifies the loaded artifact offline and through an update', async ({ page, context }) => {
  const previous = resolve('dist')
  const next = await mkdtemp(join(tmpdir(), 'road-ready-next-'))
  let serveNext = false
  const server = createServer((request, response) => {
    void (async () => {
      try {
        const path = new URL(request.url ?? '/', 'http://127.0.0.1').pathname
        const root = serveNext ? next : previous
        const file = resolve(root, '.' + (path === '/' ? '/index.html' : path))
        if (!file.startsWith(root + sep)) { response.writeHead(404).end(); return }
        const body = await readFile(file)
        response.writeHead(200, { 'Content-Type': types[file.split('.').at(-1)!] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(body)
      } catch { response.writeHead(404).end() }
    })()
  })

  try {
    execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build', '--outDir', next], { stdio: 'pipe' })
    execFileSync(process.execPath, ['scripts/build-pwa.mjs', next], { stdio: 'pipe' })
    const oldInfo = JSON.parse(await readFile(join(previous, 'build-info.json'), 'utf8')) as BuildInfo
    const newInfo = JSON.parse(await readFile(join(next, 'build-info.json'), 'utf8')) as BuildInfo
    expect(oldInfo.buildId).not.toBe(newInfo.buildId)
    await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
    const address = server.address()
    if (!address || typeof address === 'string') throw new Error('Missing test address')
    await page.goto('http://127.0.0.1:' + address.port + '/#settings')
    const about = page.getByRole('region', { name: 'About this build' })
    await expect(about).toContainText('Version v' + oldInfo.version)
    await expect(about.locator('time')).toHaveAttribute('datetime', oldInfo.buildDate)
    await expect(about).toContainText(oldInfo.buildId)
    await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
    await context.setOffline(true)
    await page.reload()
    await expect(about).toContainText(oldInfo.buildId)
    await context.setOffline(false)
    serveNext = true
    await page.evaluate(async () => { await (await navigator.serviceWorker.ready).update() })
    const apply = page.getByRole('button', { name: 'Apply update' })
    await expect(apply).toBeVisible()
    await expect(about).toContainText(oldInfo.buildId)
    await apply.click()
    await expect(about).toContainText(newInfo.buildId)
    await expect(about.locator('time')).toHaveAttribute('datetime', newInfo.buildDate)
  } finally {
    server.closeAllConnections()
    await new Promise<void>(resolve => server.close(() => resolve()))
    await rm(next, { recursive: true, force: true })
  }
})
