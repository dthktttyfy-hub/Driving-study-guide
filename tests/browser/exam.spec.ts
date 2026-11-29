import { expect, test } from '@playwright/test'

test('a form saves choices, keeps feedback hidden, and scores after submission', async ({ page }) => {
  await page.goto('/#test')
  await page.getByRole('button', { name: 'Start form A' }).click()
  await page.locator('.answer').first().click()
  await expect(page.getByRole('button', { pressed: true })).toBeVisible()
  await expect(page.getByText('Correct answer', { exact: false })).toHaveCount(0)
  await expect(page.locator('.manual-source')).toHaveCount(0)
  await page.getByRole('button', { name: 'Save and exit' }).click()
  await page.getByRole('link', { name: 'Today', exact: true }).click()
  await page.getByRole('button', { name: 'Resume activity' }).click()
  await expect(page.getByRole('button', { pressed: true })).toBeVisible()
  for (let i = 1; i < 25; i++) {
    await page.getByRole('button', { name: 'Next question' }).click()
    await expect(page.getByText('PRACTICE FORM A · QUESTION ' + (i + 1), { exact: false })).toBeVisible()
    await page.locator('.answer').first().click()
    await expect(page.getByRole('button', { pressed: true })).toBeVisible()
  }
  await page.getByRole('button', { name: 'Submit exam' }).click()
  await expect(page.getByRole('region', { name: 'Practice exam history' })).toBeVisible()
  await page.locator('summary').first().click()
  await expect(page.getByText('Correct answer', { exact: false })).toHaveCount(25)
  await expect(page.locator('.manual-source')).toHaveCount(25)
  await page.getByText('Read the manual passage', { exact: true }).first().click()
  await expect(page.getByRole('link', { name: 'Instruction Permit (Under 18 years of age) · p. 8' })).toBeVisible()
})
