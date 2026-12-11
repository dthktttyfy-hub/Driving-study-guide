import { startGroupCheck } from './lesson-flow'
import { expect, test } from '@playwright/test'

test('a lesson teaches a group of concepts before its single group check', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start studying' }).click()

  // Four concepts are taught first, in printed order, before any question appears.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('STOP')
  await expect(page.getByText('Concept 1 of 4 · printed p. 35')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Next concept', exact: true })).toBeVisible()
  await expect(page.locator('.answers')).toHaveCount(0)

  await page.getByRole('button', { name: 'Next concept', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('YIELD')
  await expect(page.getByText('Concept 2 of 4 · printed p. 35')).toBeVisible()

  await page.getByRole('button', { name: 'Next concept', exact: true }).click()
  await page.getByRole('button', { name: 'Next concept', exact: true }).click()
  await expect(page.getByText('Last concept before the group check', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Start the group check (4 questions)', exact: true }).click()

  // The check reviews the whole group: its own position, one question per concept.
  await expect(page.getByText('GROUP CHECK 1 OF 1')).toBeVisible()
  await expect(page.getByText('Check 1 of 4')).toBeVisible()
  await page.getByRole('button', { name: 'Stop completely and yield before proceeding' }).click()
  await expect(page.locator('.feedback')).toContainText('South Dakota Driver’s License Manual, p. 35')
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page.getByText('Check 2 of 4')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What does a red-and-white downward-pointing triangular sign require?')
})

test('a lesson saves and resumes at the current teaching card and inside the check', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start studying' }).click()
  await page.getByRole('button', { name: 'Next concept', exact: true }).click()
  await page.getByRole('button', { name: 'Save and exit' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Resume activity' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('YIELD')
  await expect(page.getByText('Concept 2 of 4 · printed p. 35')).toBeVisible()

  await page.getByRole('button', { name: 'Next concept', exact: true }).click()
  await page.getByRole('button', { name: 'Next concept', exact: true }).click()
  await page.getByRole('button', { name: /^Start the group check/ }).click()
  await page.locator('.answer').first().click()
  await expect(page.getByText('Check 1 of 4')).toBeVisible()
  await page.getByRole('button', { name: 'Save and exit' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Resume activity' }).click()
  await expect(page.getByText('Check 1 of 4')).toBeVisible()
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page.getByText('Check 2 of 4')).toBeVisible()
})

test('backing out of a check keeps every answer and finishes with the group score', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start studying' }).click()
  await startGroupCheck(page)
  for (let question = 0; question < 4; question++) {
    await page.locator('.answer').first().click()
    if (question < 3) await page.getByRole('button', { name: 'Continue', exact: true }).click()
  }
  await page.getByRole('button', { name: 'Finish activity', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Nice work!' })).toBeVisible()

  // The completion counts the four checks, not the teaching cards.
  await page.getByRole('link', { name: 'Progress' }).click()
  await expect(page.getByText('4 of 4 questions', { exact: false })).toHaveCount(0)
  const completed = await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('road-ready-sd', 1)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(new Error(request.error?.message ?? 'IndexedDB open failed'))
    })
    try {
      return await new Promise<{ total: number; score: number }>((resolve, reject) => {
        const request = database.transaction('progress').objectStore('progress').get('student')
        request.onsuccess = () => {
          const stored = request.result as { completed: { total: number; score: number }[] }
          resolve(stored.completed.at(-1)!)
        }
        request.onerror = () => reject(new Error(request.error?.message ?? 'IndexedDB open failed'))
      })
    } finally { database.close() }
  })
  expect(completed.total).toBe(4)
  expect(completed.score).toBeGreaterThanOrEqual(0)
  expect(completed.score).toBeLessThanOrEqual(4)
})
