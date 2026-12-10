import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
import type { Activity } from '../../src/state/activity'
import type { Attempt } from '../../src/state/model'

type Snapshot = { attempts: Attempt[]; activities: Record<string, Activity> }

async function snapshot(page: Page): Promise<Snapshot> {
  return page.evaluate(async () => {
    const request = indexedDB.open('road-ready-sd', 1)
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(new Error(request.error?.message ?? 'IndexedDB open failed'))
    })
    const result = await new Promise<unknown>((resolve, reject) => {
      const read = database.transaction('progress').objectStore('progress').get('student')
      read.onsuccess = () => resolve(read.result)
      read.onerror = () => reject(new Error(read.error?.message ?? 'IndexedDB read failed'))
    })
    database.close()
    return result as Snapshot
  })
}

test('visual challenges resume feedback, stable choices and subsequent questions without duplicate attempts', async ({ page }) => {
  await page.goto('/#practice/intersections')
  await expect(page.locator('.answers button')).toHaveCount(3)
  const answers = await page.locator('.answers button').allTextContents()
  await page.getByRole('button', { name: 'At an all-way stop, yield to the driver on your right when you arrive at the same time', exact: true }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  const saved = await snapshot(page)
  await page.getByRole('button', { name: 'Back to Practice', exact: true }).click()
  await page.getByRole('link', { name: /Intersection decisions/ }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  await expect(page.locator('.answers button')).toHaveText(answers)
  await page.reload()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  expect((await snapshot(page)).attempts).toEqual(saved.attempts)
  await page.getByRole('button', { name: 'Next challenge', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('turn left')
  await page.reload()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('turn left')
  const resumed = await snapshot(page)
  expect(resumed.activities['challenge:Intersection decisions'].id).toBe(saved.activities['challenge:Intersection decisions'].id)
  expect(resumed.attempts).toHaveLength(1)
})

test('sign matching resumes its selected and matched cards in the same positions', async ({ page }) => {
  await page.goto('/#practice/signs')
  await page.getByRole('button', { name: 'Match signs', exact: true }).click()
  await page.getByRole('button', { name: 'Red octagon with white STOP lettering', exact: true }).click()
  await page.getByRole('button', { name: 'Make a complete stop', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Make a complete stop', exact: true })).toBeDisabled()
  await page.getByRole('button', { name: 'Downward-pointing red-and-white triangle', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Downward-pointing red-and-white triangle', exact: true })).toHaveAttribute('aria-pressed', 'true')
  const layout = await page.locator('[aria-label="Matches"] button').allTextContents()
  await page.reload()
  await page.getByRole('button', { name: 'Resume sign matching', exact: true }).click()
  await expect(page.locator('[aria-label="Matches"] button')).toHaveText(layout)
  await expect(page.getByRole('button', { name: 'Make a complete stop', exact: true })).toBeDisabled()
  await expect(page.getByRole('button', { name: 'Downward-pointing red-and-white triangle', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Let conflicting traffic go first', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Let conflicting traffic go first', exact: true })).toBeDisabled()
  expect((await snapshot(page)).activities['matching:Match the road signs'].matched).toHaveLength(2)
})

test('flashcards and memory checkpoints survive reload and backup into a fresh installation', async ({ page, browser, baseURL }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { value: () => false }))
  await page.goto('/#practice/cards')
  await page.getByRole('button', { name: 'Review flashcards', exact: true }).click()
  await page.getByRole('button', { name: 'Reveal answer', exact: true }).click()
  await page.getByRole('button', { name: 'Next card', exact: true }).click()
  await page.getByRole('button', { name: 'Reveal answer', exact: true }).click()
  await expect(page.locator('.recall-card strong')).toHaveText('Low beams')
  await page.reload()
  await page.getByRole('button', { name: 'Resume flashcards', exact: true }).click()
  await expect(page.locator('.recall-card strong')).toHaveText('Low beams')
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await page.getByRole('button', { name: 'Play memory game', exact: true }).click()
  await page.getByRole('button', { name: 'Face-down card 1', exact: true }).click()
  await expect(page.locator('.memory-board button').first()).toHaveAttribute('data-visible', 'true')
  const saved = await snapshot(page)
  const layout = await page.locator('.memory-board button').allTextContents()
  await page.getByRole('link', { name: 'Settings', exact: true }).click()
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Back Up Progress', exact: true }).click()
  const backup = await downloading
  const buffer = await readFile(await backup.path())
  const other = await browser.newPage({ baseURL })
  try {
    await other.goto('/#settings')
    await other.getByLabel('Choose a backup file').setInputFiles({ name: 'games.json', mimeType: 'application/json', buffer })
    await other.getByRole('button', { name: 'Restore saved progress', exact: true }).click()
    await expect(other.getByText('Progress restored from the saved backup.', { exact: true })).toBeVisible()
    await other.goto('/#practice/cards')
    await other.getByRole('button', { name: 'Resume memory game', exact: true }).click()
    await expect(other.locator('.memory-board button')).toHaveText(layout)
    expect((await snapshot(other)).activities).toEqual(saved.activities)
    await other.getByRole('button', { name: 'Back', exact: true }).click()
    await other.getByRole('button', { name: 'Resume flashcards', exact: true }).click()
    await expect(other.locator('.recall-card strong')).toHaveText('Low beams')
  } finally { await other.close() }
})

test('another tab restarting a game gives the old view an explicit recovery path', async ({ page, context }) => {
  await page.goto('/#practice/intersections')
  await expect(page.getByRole('heading', { level: 1 })).toContainText('four-way stop')
  const other = await context.newPage()
  await other.goto('/#practice/intersections')
  other.once('dialog', dialog => dialog.accept())
  await other.getByRole('button', { name: 'Start over', exact: true }).click()
  await expect(page.getByRole('alert').filter({ hasText: 'changed in another tab' })).toBeVisible()
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await page.getByRole('link', { name: /Intersection decisions/ }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('four-way stop')
  expect((await snapshot(page)).attempts).toHaveLength(0)
})
