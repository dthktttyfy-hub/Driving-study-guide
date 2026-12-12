import { expect, test } from '@playwright/test'
import { readFile } from 'node:fs/promises'

test('plays the library trip with a wrong hotspot, a saved checkpoint, a debrief and one route patch', async ({ page, context }) => {
  const crosswalkPrompt = 'Nora spots movement between the parked cars. What should you look at first?'
  const wrongHotspot = 'Tap Empty parked car'
  const correctHotspot = 'Tap Person stepping out between the parked cars'
  const junctionAnswer = 'The car on your right'
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: () => false }))
  await page.goto('/#practice')
  await page.getByRole('link', { name: /Story Mode/ }).click()
  await expect(page.getByText('About 4 minutes').first()).toBeVisible()
  await expect(page.getByText('Finish the trip to the library to unlock this stop.')).toBeVisible()
  await page.getByRole('button', { name: 'Start trip', exact: true }).click()
  await expect(page.getByRole('heading', { name: crosswalkPrompt })).toBeVisible()

  const wrong = page.getByRole('button', { name: wrongHotspot, exact: true })
  await wrong.click()
  await expect(wrong).toBeDisabled()
  await expect(page.getByRole('heading', { name: 'Incorrect' })).toBeVisible()
  await expect(page.getByText(/The clue:/)).toBeVisible()
  await expect(page.getByText(/pedestrians can walk out between these vehicles/)).toBeVisible()
  await expect(page.getByText('Correct answer', { exact: true })).toBeVisible()
  await expect(page.locator('.feedback')).toBeFocused()
  await page.getByRole('button', { name: 'Try again', exact: true }).click()
  await expect(wrong).toBeEnabled()

  const correct = page.getByRole('button', { name: correctHotspot, exact: true })
  await correct.click()
  await expect(page.getByRole('heading', { name: 'Correct!' })).toBeVisible()

  await page.getByRole('link', { name: 'Settings', exact: true }).click()
  await expect(page.getByText('Ready for offline study on this installation.')).toBeVisible()
  await context.setOffline(true)
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Back Up Progress' }).click()
  const buffer = await readFile(await (await download).path())
  const input = page.getByLabel('Choose a backup file')

  type BackupJson = { progress: { campaign: { checkpoint: { decisionId: string } } } }
  const invalid = JSON.parse(buffer.toString()) as BackupJson
  invalid.progress.campaign.checkpoint.decisionId = 'unknown-decision'
  await input.setInputFiles({ name: 'damaged.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(invalid)) })
  await expect(page.getByRole('alert')).toContainText('damaged or inconsistent')

  await input.setInputFiles({ name: 'trip.json', mimeType: 'application/json', buffer })
  await page.getByRole('button', { name: 'Replace progress with backup' }).click()
  await expect(page.getByText('Progress restored from the saved backup.')).toBeVisible()
  await page.goto('/#practice/story/trip')
  await page.reload()
  await expect(page.getByRole('heading', { name: crosswalkPrompt })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Correct!' })).toBeVisible()
  await expect(page.getByRole('button', { name: correctHotspot, exact: true })).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('button', { name: 'Next decision', exact: true }).click()
  await page.getByRole('button', { name: junctionAnswer, exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Correct!' })).toBeVisible()
  await page.getByRole('button', { name: 'Next decision', exact: true }).click()
  await page.getByRole('button', { name: 'Tap Look behind the vehicle before getting in', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Correct!' })).toBeVisible()
  await page.getByRole('button', { name: 'Finish trip', exact: true }).click()

  await expect(page.getByText('Next destination', { exact: true })).toBeVisible()
  await expect(page.getByText('Prairie highway', { exact: true })).toBeVisible()
  await expect(page.getByText('Library route patch', { exact: true })).toHaveCount(1)
  await page.getByRole('button', { name: 'Add route patch', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Library route patch' })).toBeVisible()
  await page.getByRole('button', { name: 'Skip reveal' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'The South Dakota route' })).toBeVisible()
  await expect(page.locator('.story-map-art svg')).toHaveAttribute('data-stage', 'prairie')
  await expect(page.getByText('Available now', { exact: true })).toBeVisible()
  await expect(page.getByText('Library route patch', { exact: true })).toHaveCount(1)
})

test('a wrong prediction stays on the same junction and can be retried', async ({ page }) => {
  await page.goto('/#practice/story')
  await page.getByRole('button', { name: 'Start trip', exact: true }).click()
  await page.getByRole('button', { name: 'Tap Person stepping out between the parked cars', exact: true }).click()
  await page.getByRole('button', { name: 'Next decision', exact: true }).click()
  const wrong = page.getByRole('button', { name: 'Your car', exact: true })
  await wrong.click()
  await expect(wrong).toHaveClass(/incorrect-choice/)
  await expect(page.getByRole('heading', { name: 'Incorrect' })).toBeVisible()
  await expect(page.locator('.story-clue')).toContainText('all-way stop')
  await page.getByRole('button', { name: 'Try again', exact: true }).click()
  await expect(wrong).toBeEnabled()
  await page.getByRole('button', { name: 'The car on your right', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Correct!' })).toBeVisible()
  await page.getByRole('button', { name: 'Next decision', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'You are at the driver door before getting in. What do you check first?' })).toBeVisible()
})