import { startGroupCheck } from './lesson-flow'
import { expect, test } from '@playwright/test'

test('Learn opens the complete manual and keeps saved progress', async ({ page }) => {
  await page.goto('/#learn')
  const entry = page.getByRole('link', { name: /Read the full manual/ })
  await expect(entry).toBeVisible()
  await entry.click()

  await expect(page.getByRole('heading', { level: 1, name: 'Read the full manual' })).toBeVisible()
  await expect(page.getByText('Revised November 2024').first()).toBeVisible()

  const open = page.getByRole('link', { name: 'Open the PDF' })
  await expect(open).toHaveAttribute('target', '_blank')
  await expect(open).toHaveAttribute('href', /manual\/driver-license-manual-2025-english\.pdf$/)
  const download = page.getByRole('link', { name: 'Download the PDF' })
  await expect(download).toHaveAttribute('download', 'driver-license-manual-2025-english.pdf')
  await expect(page.getByRole('link', { name: 'Official state download' })).toHaveAttribute('href', /sd\.gov/)

  const response = await page.request.get('/manual/driver-license-manual-2025-english.pdf')
  expect(response.status()).toBe(200)
  expect(response.headers()['content-type']).toContain('pdf')
  expect((await response.body()).subarray(0, 5).toString()).toBe('%PDF-')
})

test('the in-app manual pages match the printed page numbers', async ({ page }) => {
  await page.goto('/#learn/manual')
  await expect(page.getByText('Front matter · printed page 1 of 68')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Previous page' })).toBeDisabled()

  await page.getByRole('button', { name: 'Next page' }).click()
  await expect(page.getByText('Front matter · printed page 2 of 68')).toBeVisible()
  await expect(page.locator('.manual-page')).toContainText('South Dakota Codified Law 32-31-6.1')

  await page.getByRole('combobox', { name: 'Manual page' }).selectOption('31')
  await expect(page.getByText('Rules of the Road · printed page 31 of 68')).toBeVisible()
  await expect(page.locator('.manual-page')).toContainText('Yielding Right-of-Way')

  await page.getByRole('combobox', { name: 'Manual page' }).selectOption('2')
  await page.getByRole('button', { name: 'Previous page' }).click()
  await expect(page.getByText('Front matter · printed page 1 of 68')).toBeVisible()

  await page.getByRole('link', { name: 'Back to Learn' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Learn' })).toBeVisible()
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
  await expect(page.getByText('Front matter · printed page 1 of 68')).toBeVisible()
  await page.getByRole('combobox', { name: 'Manual page' }).selectOption('68')
  await expect(page.locator('.manual-page')).toContainText('Test Your Knowledge')
})
