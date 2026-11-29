import { expect, test } from '@playwright/test'

test('learn a concept, see manual feedback, and resume', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start studying' }).click()
  await page.getByRole('button', { name: 'Check what I learned' }).click()
  await page.getByRole('button', { name: 'Stop completely and yield before proceeding' }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  await expect(page.getByText('South Dakota Driver’s License Manual, p. 35')).toBeVisible()
  await page.getByText('Read the manual passage', { exact: true }).click()
  await expect(page.getByRole('link', { name: 'Stop Sign · p. 35' })).toHaveAttribute('href', /sd\.gov.*#page=35$/)
  await expect(page.locator('.manual-source blockquote')).toContainText('You must stop behind the stop line or crosswalk')
  await page.getByRole('button', { name: 'Save and exit' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Resume activity' }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('YIELD')
})
