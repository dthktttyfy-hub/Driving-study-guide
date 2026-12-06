import { startGroupCheck } from './lesson-flow'
import { expect, test } from '@playwright/test'

test('Learn opens the complete manual and keeps saved progress', async ({ page }) => {
  await page.goto('/#learn')
  const entry = page.getByRole('link', { name: /Read the full manual/ })
  await expect(entry).toBeVisible()
  await entry.click()

  await expect(page.getByRole('heading', { level: 1, name: 'Read the full manual' })).toBeVisible()
  await expect(page.getByText('Revised November 2024').first()).toBeVisible()

  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  const open = page.getByRole('link', { name: 'Open the PDF' })
  await expect(open).toHaveAttribute('target', '_blank')
  await expect(open).toHaveAttribute('href', /manual\/driver-license-manual-2025-english\.pdf#page=1$/)
  const download = page.getByRole('link', { name: 'Download the PDF' })
  await expect(download).toHaveAttribute('download', 'driver-license-manual-2025-english.pdf')
  await expect(page.getByRole('link', { name: 'Official state download' })).toHaveAttribute('href', /sd\.gov/)

  // A top-level navigation under service worker control must serve the PDF,
  // even when the headless browser hands it off to its download manager.
  const received = page.waitForResponse(response => response.request().isNavigationRequest() &&
    new URL(response.url()).pathname === '/manual/driver-license-manual-2025-english.pdf')
  const navigation = page.goto('/manual/driver-license-manual-2025-english.pdf').catch(() => {})
  const response = await received
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toContain('pdf')
  await navigation
})

test('the in-app manual pages match the printed page numbers and the page link', async ({ page }) => {
  await page.goto('/#learn/manual')
  await expect(page.getByText('Front matter · manual page 1 of 72')).toBeVisible()
  await expect(page).toHaveURL(/#learn\/manual\/1$/)
  await expect(page.getByRole('button', { name: 'Previous page' })).toBeDisabled()

  await page.getByRole('button', { name: 'Next page' }).click()
  await expect(page.getByText('Front matter · manual page 2 of 72')).toBeVisible()
  await expect(page).toHaveURL(/#learn\/manual\/2$/)
  await expect(page.locator('.manual-page')).toContainText('South Dakota Codified Law 32-31-6.1')

  await page.getByRole('combobox', { name: 'Manual page' }).selectOption('31')
  await expect(page.getByText('Rules of the Road · manual page 31 of 72')).toBeVisible()
  await expect(page).toHaveURL(/#learn\/manual\/31$/)
  await expect(page.locator('.manual-page')).toContainText('Yielding Right-of-Way')

  await page.getByRole('combobox', { name: 'Manual page' }).selectOption('2')
  await page.getByRole('button', { name: 'Previous page' }).click()
  await expect(page.getByText('Front matter · manual page 1 of 72')).toBeVisible()
  await expect(page).toHaveURL(/#learn\/manual\/1$/)

  // The removed trailing entry and any other out-of-range link resolve to the real last page.
  await page.goto('/#learn/manual/73')
  await expect(page.getByText('Back matter · manual page 72 of 72')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Next page' })).toBeDisabled()
  await expect(page).toHaveURL(/#learn\/manual\/72$/)

  await page.goto('/#learn/manual/999')
  await expect(page.getByText('Back matter · manual page 72 of 72')).toBeVisible()
  await expect(page).toHaveURL(/#learn\/manual\/72$/)

  await page.getByRole('link', { name: 'Back to Learn' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Learn' })).toBeVisible()
})

test('turning from page 12 to 13 keeps the selector, label and link together through a reload', async ({ page }) => {
  await page.goto('/#learn/manual/12')
  await expect(page.getByText(/manual page 12 of 72/)).toBeVisible()
  await page.getByRole('button', { name: 'Next page' }).click()

  await expect(page.getByText(/manual page 13 of 72/)).toBeVisible()
  await expect(page.getByRole('combobox', { name: 'Manual page' })).toHaveValue('13')
  await expect(page).toHaveURL(/#learn\/manual\/13$/)
  await page.reload()
  await expect(page.getByText(/manual page 13 of 72/)).toBeVisible()
  await expect(page.getByRole('combobox', { name: 'Manual page' })).toHaveValue('13')

  // A copied link opens that exact page.
  await page.goto('/#learn/manual/48')
  await expect(page.getByText(/manual page 48 of 72/)).toBeVisible()
  await expect(page).toHaveURL(/#learn\/manual\/48$/)
})

test('Back after several page turns returns to the screen that opened the reader', async ({ page }) => {
  await page.goto('/#learn')
  await page.getByRole('link', { name: 'Read the full manual' }).click()
  await expect(page.getByText(/manual page 1 of 72/)).toBeVisible()

  await page.getByRole('button', { name: 'Next page' }).click()
  await page.getByRole('button', { name: 'Next page' }).click()
  await page.getByRole('button', { name: 'Next page' }).click()
  await expect(page).toHaveURL(/#learn\/manual\/4$/)

  await page.goBack()
  await expect(page.getByRole('heading', { level: 1, name: 'Learn' })).toBeVisible()
  await expect(page).toHaveURL(/#learn$/)
})

test('invalid page links clamp to the printed bounds and keep the URL canonical', async ({ page }) => {
  await page.goto('/#learn/manual/999')
  await expect(page.getByText(/manual page 72 of 72/)).toBeVisible()
  await expect(page).toHaveURL(/#learn\/manual\/72$/)

  await page.goto('/#learn/manual/not-a-page')
  await expect(page.getByText(/manual page 72 of 72/)).toBeVisible()
  await expect(page).toHaveURL(/#learn\/manual\/72$/)

  await page.goto('/#learn/manual/074')
  await expect(page).toHaveURL(/#learn\/manual\/72$/)
  await expect(page.getByRole('combobox', { name: 'Manual page' })).toHaveValue('72')
})

test('keyboard paging keeps focus on the page control', async ({ page }) => {
  await page.goto('/#learn/manual/1')
  const next = page.getByRole('button', { name: 'Next page' })
  await next.focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#learn\/manual\/2$/)
  await expect(next).toBeFocused()

  await page.getByRole('button', { name: 'Previous page' }).focus()
  await page.keyboard.press('Enter')
  await expect(page).toHaveURL(/#learn\/manual\/1$/)
  await expect(page.getByRole('button', { name: 'Previous page' })).toBeDisabled()
})

test('the illustrated pages embed the original layout and stay readable offline at phone width', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)

  await page.goto('/#learn/manual/33')
  const warningSigns = page.locator('.manual-page-scan')
  await expect(warningSigns).toHaveAttribute('alt', /warning signs/i)
  await expect.poll(() => warningSigns.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  await expect(page.locator('.manual-page')).toContainText('Cross Road Ahead')

  await context.setOffline(true)
  await page.reload()
  const offlineSigns = page.locator('.manual-page-scan')
  await expect.poll(() => offlineSigns.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)

  await page.goto('/#learn/manual/68')
  const review = page.locator('.manual-page-scan')
  await expect(review).toHaveAttribute('alt', /three divided-highway sign choices/)
  await expect(review).toHaveAttribute('alt', /sharp-curve chevron/)
  await expect.poll(() => review.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  // The scan comes before the selectable text, in printed reading order.
  await expect(page.locator('.manual-page > img')).toHaveCount(1)
  await expect(page.locator('.manual-page')).toContainText('Test Your Knowledge')
  await expect.poll(async () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1)
  await context.setOffline(false)
})

test('reading the manual preserves the paused study activity', async ({ page, context }) => {
  await page.goto('/')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await page.getByRole('button', { name: 'Start studying' }).click()
  await startGroupCheck(page)
  await page.getByRole('button', { name: 'Stop completely and yield before proceeding' }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Save and exit' }).click()

  await page.goto('/#learn/manual')
  await page.getByRole('button', { name: 'Resume your activity' }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()

  // The page text is part of the offline build, so a learner can keep reading without a network.
  await page.goto('/#learn')
  await page.getByRole('link', { name: /Read the full manual/ }).click()
  await page.getByRole('combobox', { name: 'Manual page' }).selectOption('35')
  await expect(page.locator('.manual-page')).toContainText('Yield Sign')
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText(/manual page 35 of 72/)).toBeVisible()
  await expect(page.locator('.manual-page')).toContainText('Yield Sign')
  await page.getByRole('combobox', { name: 'Manual page' }).selectOption('68')
  await expect(page.locator('.manual-page')).toContainText('Test Your Knowledge')
})
