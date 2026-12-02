import { expect, test } from '@playwright/test'

test('opens a quiz and records constructive feedback', async ({ page }) => {
  await page.goto('/#practice/quiz')
  await page.getByRole('button', { name: 'Start quick quiz' }).click()
  await expect(page.getByText('Concept 1 of 4')).toBeVisible()
  await page.getByRole('button', { name: '16', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Incorrect' })).toBeVisible()
  await expect(page.getByText('Your answer')).toBeVisible()
  await page.getByRole('button', { name: 'Save and exit' }).click()
  await page.getByRole('link', { name: 'Today' }).click()
  await page.getByRole('button', { name: 'Resume activity' }).click()
  await expect(page.getByRole('heading', { name: 'Incorrect' })).toBeVisible()
})
