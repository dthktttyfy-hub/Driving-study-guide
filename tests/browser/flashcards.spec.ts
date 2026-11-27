import { expect, test } from '@playwright/test'

test('reveals cited flashcards and lets students retry a mismatched pair', async ({ page }) => {
  await page.goto('/#practice/cards')
  await page.getByRole('button', { name: 'Review flashcards' }).click()
  await page.getByRole('button', { name: 'Reveal answer' }).click()
  await expect(page.getByText('At least four seconds', { exact: true })).toBeVisible()
  await expect(page.getByText('South Dakota Driver’s License Manual, p. 51')).toBeVisible()
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await page.getByRole('button', { name: 'Play memory game' }).click()
  await page.getByRole('button', { name: 'Face-down card 1' }).click()
  await page.getByRole('button', { name: 'Face-down card 2' }).click()
  await expect(page.getByRole('status')).toHaveText('Those cards do not match.')
  await page.getByRole('button', { name: 'Hide cards' }).click()
  await page.getByRole('button', { name: 'Face-down card 1' }).click()
  await page.getByRole('button', { name: 'Face-down card 4' }).click()
  await expect(page.getByRole('status')).toHaveText('Match found!')
})
