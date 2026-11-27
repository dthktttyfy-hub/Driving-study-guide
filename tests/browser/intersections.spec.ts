import { expect, test } from '@playwright/test'

test('shows the right-of-way outcome with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#practice/intersections')
  await page.getByRole('button', { name: 'The car on your right' }).click()
  await expect(page.getByRole('img', { name: /Top-down four-way stop/ })).toHaveAttribute('data-play', 'true')
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Next challenge' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('You want to turn left on steady green. What do you do?')
})
