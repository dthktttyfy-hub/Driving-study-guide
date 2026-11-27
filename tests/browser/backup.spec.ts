import { expect, test } from '@playwright/test'

test('exports and restores a saved lesson into a fresh browser', async ({ page, browser, baseURL }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => false }) })
  await page.goto('/')
  await page.getByRole('button', { name: 'Start studying' }).click()
  await page.getByRole('button', { name: 'Check what I learned' }).click()
  await page.getByRole('button', { name: 'Stop completely and yield before proceeding' }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Settings' }).click()
  const fetching = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Back Up Progress' }).click()
  const file = await fetching
  const path = await file.path()
  const other = await browser.newPage({ baseURL })
  try {
    await other.goto('/#settings')
    await other.getByLabel('Choose a backup file').setInputFiles({ name: 'progress.json', mimeType: 'application/json', buffer: await import('node:fs/promises').then(fs => fs.readFile(path)) })
    await other.getByRole('button', { name: 'Restore saved progress' }).click()
    await expect(other.getByText('Progress restored from the saved backup.')).toBeVisible()
    await other.getByLabel('Choose a backup file').setInputFiles({ name: 'damaged.json', mimeType: 'application/json', buffer: Buffer.from('broken') })
    await expect(other.getByRole('alert')).toContainText('damaged')
    await other.getByRole('link', { name: 'Today', exact: true }).click()
    await other.getByRole('button', { name: 'Resume activity' }).click()
    await expect(other.getByText('Correct!', { exact: true })).toBeVisible()
  } finally { await other.close() }
})
