import assert from 'node:assert/strict'
import { chromium, webkit, devices } from '@playwright/test'

const url = new URL(process.argv[2])
const pages = url.protocol === 'https:' && url.hostname.endsWith('.pages.dev')
const localPreview = url.protocol === 'http:' && url.hostname === '127.0.0.1'
if (!pages && !localPreview) throw new Error('Expected a Cloudflare Pages HTTPS URL or a local preview on 127.0.0.1')
for (const [name, type, device] of [['Chromium', chromium, devices['Desktop Chrome']], ['iPhone WebKit', webkit, devices['iPhone 13']]]) {
  const browser = await type.launch()
  try {
    const context = await browser.newContext(device)
    const page = await context.newPage()
    const response = await page.request.get(url.href)
    const policy = response.headers()['content-security-policy'] ?? ''
    assert.match(policy, /frame-ancestors 'none'/, 'the hosted response needs frame-ancestors none')
    assert.match(policy, /script-src 'self'/, 'the hosted response needs script-src self')
    await page.goto(url.href)
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    await page.getByRole('button', { name: 'Start studying' }).click()
    const advance = page.getByRole('button', { name: /^(Next concept|Start the group check)/ })
    for (let step = 0; step < 4; step++) {
      const label = await advance.innerText()
      await advance.click()
      if (label.startsWith('Start the group check')) break
    }
    await page.getByRole('button', { name: 'Stop completely and yield before proceeding' }).click()
    await page.getByText('Correct!', { exact: true }).waitFor()
    await page.reload()
    // Wait for the saved activity, not the heading: the placeholder shown while
    // progress loads has a heading too, and going offline then tests nothing.
    await page.getByRole('button', { name: 'Resume activity' }).waitFor()
    await context.setOffline(true)
    const relaunched = await context.newPage()
    await relaunched.goto(url.href)
    try {
      await relaunched.getByRole('button', { name: 'Resume activity' }).click()
    } catch (error) {
      console.error(`${name}: the offline page shows ${JSON.stringify((await relaunched.locator('body').innerText()).slice(0, 300))}`)
      throw error
    }
    await relaunched.getByText('Correct!', { exact: true }).waitFor()
    console.log(`${name}: hosted controlled reload and offline relaunch preserved the saved answer at ${url.origin}`)
  } finally {
    await browser.close()
  }
}
