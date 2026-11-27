import { expect, test } from '@playwright/test'

test('hazards work by hotspot or by descriptive answer', async ({ page }) => {
  await page.goto('/#practice/hazards')
  await page.getByRole('button', { name: 'Tap Person stepping into crosswalk', exact: true }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Next challenge' }).click()
  await page.getByRole('button', { name: 'Standing water across your lane', exact: true }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
})
