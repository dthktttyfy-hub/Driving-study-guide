import { startGroupCheck } from './lesson-flow'
import { expect, test } from '@playwright/test'

test('the installed app shell and saved lesson work offline', async ({ page, context }) => {
  await page.goto('/')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await page.getByRole('button', { name: 'Start studying' }).click()
  await startGroupCheck(page)
  await page.getByRole('button', { name: 'Stop completely and yield before proceeding' }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: 'Resume activity' }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  await page.getByText('Read the manual passage', { exact: true }).click()
  await expect(page.locator('.manual-source blockquote')).toContainText('You must stop behind the stop line or crosswalk')
  const figure = page.locator('.manual-source').getByRole('img', { name: 'Red octagon with white STOP lettering' })
  await expect.poll(() => figure.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What does a red-and-white downward-pointing triangular sign require?')
})

test('Story Mode and a manual source open offline on first use', async ({ page, context }) => {
  // Load online once so the service worker installs and precaches every chunk.
  await page.goto('/')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)

  // Offline: Story Mode is a feature view that loads on demand (#128).
  await context.setOffline(true)
  await page.goto('/#practice/story')
  await expect(page.getByRole('heading', { name: 'The South Dakota route' })).toBeVisible()
  await page.getByText('Driver skills', { exact: true }).scrollIntoViewIfNeeded()

  // Offline: the first manual citation pulls the lazy evidence bank too.
  await page.goto('/#today')
  await page.getByRole('button', { name: 'Start studying' }).click()
  await startGroupCheck(page)
  await page.getByRole('button', { name: 'Stop completely and yield before proceeding' }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  await page.getByText('Read the manual passage', { exact: true }).click()
  await expect(page.locator('.manual-source blockquote')).toContainText('You must stop behind the stop line or crosswalk')
})
