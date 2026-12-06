import { startGroupCheck } from './lesson-flow'
import { expect, test } from '@playwright/test'

test('the yield teaching card shows the sign before any question is asked', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start studying' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('STOP')
  await expect(page.locator('.lesson-card').getByRole('img', { name: 'Red octagon with white STOP lettering' })).toBeVisible()

  await page.getByRole('button', { name: 'Next concept', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('YIELD')
  const sign = page.locator('.lesson-card').getByRole('img', { name: 'Downward-pointing red-and-white triangle' })
  await expect(sign).toBeVisible()
  await expect(page.locator('.answers')).toHaveCount(0)
  await expect.poll(() => sign.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
})

test('an illustrated lesson keeps its figures in the group check and its feedback', async ({ page, context }) => {
  await page.goto('/')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await page.goto('/#learn/chapter/before')
  const row = page.locator('details.route-stop.chapter').filter({ hasText: 'Before You Drive' })
    .locator('li.subsection-row').filter({ has: page.getByRole('heading', { level: 3, name: 'Using Seatbelts', exact: true }) })
  await row.getByRole('button', { name: 'Study', exact: true }).click()

  const belt = page.locator('.lesson-card').getByRole('img', { name: /shoulder harness crossing the chest/ })
  await expect(belt).toBeVisible()
  await expect.poll(() => belt.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)

  // The same figure loads offline, from the installed cache.
  await context.setOffline(true)
  await page.getByRole('link', { name: 'Today', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Resume activity' })).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Resume activity' }).click()
  const offlineBelt = page.locator('.lesson-card').getByRole('img', { name: /shoulder harness crossing the chest/ })
  await expect.poll(() => offlineBelt.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  await context.setOffline(false)
})

test('a visual answer question shows its figure with the options and in review', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start studying' }).click()
  await startGroupCheck(page)

  // The stop sign question shows the figure beside the options.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What does a red octagonal sign require?')
  await expect(page.locator('.lesson-card > img')).toHaveAttribute('alt', 'Red octagon with white STOP lettering')
  await page.getByRole('button', { name: 'Stop completely and yield before proceeding' }).click()
  await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
  await page.getByText('Read the manual passage', { exact: true }).click()
  await expect(page.locator('.manual-figure-review').getByRole('img', { name: 'Red octagon with white STOP lettering' })).toBeVisible()
})
