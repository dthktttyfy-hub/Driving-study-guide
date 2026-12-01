import { startGroupCheck } from './lesson-flow'
import { expect, test } from '@playwright/test'

test('a first correct answer awards XP on Progress', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start studying' }).click()
  await startGroupCheck(page)
  await page.getByRole('button', { name: 'Stop completely and yield before proceeding' }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Progress' }).click()
  await expect(page.getByText('10 XP')).toBeVisible()
  await expect(page.getByText('Earned', { exact: true })).toHaveCount(1)
})
