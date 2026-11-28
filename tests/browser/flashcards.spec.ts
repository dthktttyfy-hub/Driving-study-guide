import { expect, test } from '@playwright/test'
import { shuffled } from '../../src/study/shuffle'

test('reveals cited flashcards and lets students retry a mismatched pair', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(crypto, 'randomUUID', { value: () => 'attempt-a' }))
  await page.goto('/#practice/cards')
  await page.getByRole('button', { name: 'Review flashcards' }).click()
  await page.getByRole('button', { name: 'Reveal answer' }).click()
  await expect(page.getByText('At least four seconds', { exact: true })).toBeVisible()
  await expect(page.getByText('South Dakota Driver’s License Manual, p. 51')).toBeVisible()
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await page.getByRole('button', { name: 'Play memory game' }).click()
  const layout = shuffled([0, 1, 2, 3, 4, 5], 'attempt-a:memory')
  const card = (index: number) => page.getByRole('button', { name: 'Face-down card ' + (layout.indexOf(index) + 1), exact: true })
  await card(0).click()
  await card(2).click()
  await expect(page.getByRole('status')).toHaveText('Those cards do not match.')
  await page.getByRole('button', { name: 'Hide cards' }).click()
  await card(0).click()
  await card(1).click()
  await expect(page.getByRole('status')).toHaveText('Match found!')
  await expect(page.getByRole('button', { name: 'Dry-road following gap', exact: true })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'At least four seconds', exact: true })).toBeDisabled()
})
