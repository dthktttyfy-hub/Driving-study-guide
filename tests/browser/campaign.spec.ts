import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('resumes a Story Mode decision from an offline Files backup and unlocks the next route', async ({ page, context }) => {
  const crosswalkPrompt = 'What should you do for a pedestrian in your crosswalk?'
  const crosswalkAnswer = 'Yield and stop if needed'
  const junctionAnswer = 'The driver with a vehicle to their right'
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: () => false }))
  await page.goto('/#practice')
  await page.getByRole('link', { name: /Story Mode/ }).click()
  await expect(page.getByText('Finish the trip to the library to unlock this stop.')).toBeVisible()
  await page.getByRole('button', { name: 'Start trip', exact: true }).click()
  await page.getByRole('button', { name: crosswalkAnswer, exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Correct!' })).toBeVisible()

  await page.getByRole('link', { name: 'Settings', exact: true }).click()
  await expect(page.getByText('Ready for offline study on this installation.')).toBeVisible()
  await context.setOffline(true)
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Back Up Progress' }).click()
  const buffer = await readFile((await (await download).path())!)
  const invalid = JSON.parse(buffer.toString())
  invalid.progress.campaign.checkpoint.decisionId = 'unknown-decision'
  const input = page.getByLabel('Choose a backup file')
  await input.setInputFiles({ name: 'damaged.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(invalid)) })
  await expect(page.getByRole('alert')).toContainText('damaged or inconsistent')

  await page.goto('/#practice/story')
  await page.getByRole('button', { name: 'Resume trip', exact: true }).click()
  await expect(page.getByRole('heading', { name: crosswalkPrompt })).toBeVisible()
  await page.getByRole('button', { name: 'Next decision' }).click()
  await page.getByRole('button', { name: junctionAnswer, exact: true }).click()
  await expect(page.getByRole('button', { name: 'Finish trip' })).toBeVisible()

  await page.getByRole('link', { name: 'Settings', exact: true }).click()
  await input.setInputFiles({ name: 'trip.json', mimeType: 'application/json', buffer })
  await page.getByRole('button', { name: 'Replace progress with backup' }).click()
  await expect(page.getByText('Progress restored from the saved backup.')).toBeVisible()
  await page.goto('/#practice/story')
  await page.reload()
  await page.getByRole('button', { name: 'Resume trip', exact: true }).click()
  await expect(page.getByRole('heading', { name: crosswalkPrompt })).toBeVisible()
  await expect(page.getByRole('button', { name: crosswalkAnswer, exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Next decision' }).click()
  await page.getByRole('button', { name: junctionAnswer, exact: true }).click()
  await page.getByRole('button', { name: 'Finish trip' }).click()
  await expect(page.getByText('Available now', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Replay trip', exact: true })).toBeVisible()
  await expect(page.getByText('Library route patch', { exact: true })).toHaveCount(1)
})
