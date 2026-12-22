import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import { startGroupCheck } from './lesson-flow'
import { expect, test, type Page } from '@playwright/test'

const types: Record<string, string> = { html: 'text/html', js: 'text/javascript', css: 'text/css', png: 'image/png', webp: 'image/webp', webmanifest: 'application/manifest+json' }
const oldScript = '/assets/index-previousrelease.js'

/**
 * A host part way through a deployment. The worker is already the new one while
 * `stale` requests for one file still get the answer an edge gave before the
 * deployment: the previous start page, or the start page in place of a file the
 * edge does not have yet (Cloudflare Pages answers 200 with index.html).
 */
async function host(file: 'start page' | 'script', stale: number) {
  const dist = resolve('dist')
  const current = await readFile(resolve(dist, 'index.html'), 'utf8')
  const script = current.match(/\/assets\/index-[^"]+\.js/)![0]
  const previous = current.replace(script, oldScript)
  const lazy = JSON.parse((await readFile(resolve(dist, 'sw.js'), 'utf8')).match(/const PRECACHE = (.*)/)![1]) as string[]
  const chunk = '/' + lazy.find(path => /^assets\/Arcade-.*\.js$/.test(path))!
  const state = { stale, finished: false, shellDownloads: 0 }
  const server = createServer((req, res) => {
    void (async () => {
      const path = new URL(req.url ?? '/', 'http://127.0.0.1').pathname
      const send = (type: string, body: string | Buffer) => { res.writeHead(200, { 'Content-Type': type, 'Cache-Control': 'public, max-age=0, must-revalidate' }).end(body) }
      const old = () => !state.finished && state.stale > 0
      if (path === '/') { send('text/html', file === 'start page' && old() ? previous : current); return }
      if (path === '/index.html') {
        state.shellDownloads += 1
        const answer = file === 'start page' && old() ? previous : current
        if (file === 'start page') state.stale -= 1
        send('text/html', answer); return
      }
      if (path === oldScript) {
        // The previous release's files disappear once the deployment is complete.
        if (state.finished) send('text/html', current)
        else send(types.js, await readFile(resolve(dist, '.' + script)))
        return
      }
      if (file === 'script' && path === chunk && old()) { state.stale -= 1; send('text/html', current); return }
      const target = resolve(dist, '.' + path)
      if (!target.startsWith(dist + sep)) { res.writeHead(404).end(); return }
      try { send(types[target.split('.').at(-1)!] || 'application/octet-stream', await readFile(target)) } catch { send('text/html', current) }
    })()
  })
  await new Promise<void>(ready => server.listen(0, '127.0.0.1', ready))
  const address = server.address()
  if (!address || typeof address === 'string') throw new Error('Missing test address')
  return {
    url: 'http://127.0.0.1:' + address.port, script, chunk,
    shellDownloads: () => state.shellDownloads,
    finish: () => { state.finished = true },
    close: () => { server.closeAllConnections(); return new Promise<void>(done => server.close(() => done())) },
  }
}

const cached = (page: Page, path: string) => page.evaluate(async file => {
  const key = (await caches.keys()).find(name => name.startsWith('road-ready-sd-'))
  const hit = key && await (await caches.open(key)).match(file, { ignoreVary: true })
  return hit ? { type: hit.headers.get('content-type'), text: await hit.text() } : null
}, path)

async function answerQuestion(page: Page) {
  await page.getByRole('button', { name: 'Start studying' }).click()
  await startGroupCheck(page)
  await page.getByRole('button', { name: 'Stop completely and yield before proceeding' }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
}

test('a first visit during a deployment never saves the previous start page', async ({ page, context }) => {
  const site = await host('start page', 2)
  try {
    await page.goto(site.url)
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    expect((await cached(page, '/index.html'))?.text).toContain(site.script)
    await answerQuestion(page)
    site.finish()
    await page.reload()
    await expect(page.getByRole('button', { name: 'Resume activity' })).toBeVisible()
    await context.setOffline(true)
    const relaunched = await context.newPage()
    await relaunched.goto(site.url)
    await relaunched.getByRole('button', { name: 'Resume activity' }).click()
    await expect(relaunched.getByText('Correct!', { exact: true })).toBeVisible()
  } finally { await site.close() }
})

test('a file the host does not have yet is fetched again, not saved as the start page', async ({ page, context }) => {
  const site = await host('script', 2)
  try {
    await page.goto(site.url)
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    expect((await cached(page, site.chunk))?.type).toContain('javascript')
    await context.setOffline(true)
    const relaunched = await context.newPage()
    await relaunched.goto(site.url + '/#practice/arcade')
    await expect(relaunched.getByRole('heading', { level: 1 })).toHaveText('Practice Arcade')
  } finally { await site.close() }
})

test('a host that stays on the previous start page leaves the app online-only until it recovers', async ({ page }) => {
  const site = await host('start page', 1000)
  try {
    await page.goto(site.url)
    // The install gives up without taking control; studying carries on online.
    await expect.poll(site.shellDownloads, { timeout: 25000 }).toBe(5)
    await expect.poll(() => page.evaluate(async () => {
      const registration = await navigator.serviceWorker.getRegistration()
      return !registration || !(registration.installing ?? registration.waiting ?? registration.active)
    })).toBe(true)
    expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(false)
    await answerQuestion(page)
    site.finish()
    await page.reload()
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    expect((await cached(page, '/index.html'))?.text).toContain(site.script)
    await expect(page.getByRole('button', { name: 'Resume activity' })).toBeVisible()
  } finally { await site.close() }
})
