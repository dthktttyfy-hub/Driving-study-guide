import { expect, test } from '@playwright/test'

test('recognizes a sign and matches it by tap', async ({ page }) => {
  await page.goto('/#practice/signs')
  await page.getByRole('button', { name: 'Recognize signs' }).click()
  await expect(page.getByRole('img', { name: 'Red octagon with white STOP lettering' })).toBeVisible()
  await page.getByRole('button', { name: 'Make a complete stop' }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  await page.goto('/#practice')
  await page.getByRole('link', { name: /Road sign arcade/ }).click()
  await page.getByRole('button', { name: 'Match signs' }).click()
  await page.getByRole('button', { name: 'Red octagon with white STOP lettering' }).click()
  await page.getByRole('button', { name: 'Make a complete stop' }).click()
  await expect(page.getByRole('status')).toHaveText('Match found!')
})
