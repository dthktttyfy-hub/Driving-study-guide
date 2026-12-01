import { startGroupCheck } from './lesson-flow'
import { expect, test } from '@playwright/test'

test('a missed alcohol lesson leads to unambiguous due recall and cited feedback', async ({ page }) => {
  await page.goto('/#learn')
  await page.locator('section.route-stop').filter({ has: page.getByRole('heading', { name: 'Be in Shape to Drive', exact: true }) })
    .getByRole('button', { name: 'Study chapter', exact: true }).click()

  // The chapter lesson teaches fatigue, distraction, aggression and alcohol before checking them.
  await expect(page.getByText('Lesson 1 of 4')).toBeVisible()
  await startGroupCheck(page)

  for (const answer of ['Stop in a safe place and rest', 'Before driving', 'Give them space to pass safely']) {
    await page.getByRole('button', { name: answer, exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Continue', exact: true }).click()
  }

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Can alcohol affect your driving below 0.08% BAC?')
  await page.getByRole('button', { name: 'Impairment starts only at 0.08% BAC', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Incorrect', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Finish activity', exact: true }).click()

  await page.getByRole('link', { name: 'Today', exact: true }).click()
  await page.getByRole('button', { name: 'Review due', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What does being below 0.08% BAC mean for alcohol impairment?')
  await expect(page.getByRole('button', { name: 'Impairment starts only at 0.08% BAC', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Alcohol affects driving only when the driver is sleepy', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Impairment can occur below 0.08% BAC', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
  await expect(page.locator('.feedback')).toContainText('Alcohol can impair judgment and driving below the usual 0.08% BAC threshold.')
  await expect(page.locator('.feedback')).toContainText('South Dakota Driver’s License Manual, p. 20')
  await page.getByRole('button', { name: 'Finish activity', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Review due', exact: true })).toHaveCount(0)
})
