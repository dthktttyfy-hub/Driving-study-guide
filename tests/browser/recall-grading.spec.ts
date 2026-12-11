import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { emptyProgress } from '../../src/state/model'
import type { Progress } from '../../src/state/model'

async function seed(page: Page, progress: Progress) {
  await page.evaluate(async value => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('road-ready-sd', 1)
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains('progress')) request.result.createObjectStore('progress')
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(new Error(request.error?.message ?? 'IndexedDB open failed'))
    })
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction('progress', 'readwrite')
      transaction.objectStore('progress').put(value, 'student')
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(new Error(transaction.error?.message ?? 'IndexedDB write failed'))
    })
    database.close()
    const channel = new BroadcastChannel('road-ready-progress')
    channel.postMessage('changed')
    channel.close()
  }, progress)
}

async function seedAndReload(page: Page, progress: Progress, route = '/#today') {
  await page.goto('/')
  await seed(page, progress)
  const [path, hash = ''] = route.split('#')
  await page.goto(path + '?seed=' + Date.now() + '#' + hash)
}

const dueAttempt = (conceptId: string, revision: number, at: number) => ({
  conceptId, revision, kind: 'practice' as const, sessionId: 'seed-' + conceptId,
  mode: 'quiz' as const, selected: 0, correct: true, at,
})

test('a due visibility recall asks for 500 feet, grades it, and keeps credit across a reload', async ({ page }) => {
  // A correct quiz four days ago makes the review due (first interval is one day).
  await seedAndReload(page, { ...emptyProgress(), attempts: [dueAttempt('rural-parking', 2, Date.now() - 4 * 86400000)] })

  await page.getByRole('button', { name: 'Review due', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('How far away must a vehicle parked on a rural highway be visible?')
  await expect(page.getByRole('button', { name: 'At least 500 feet in either direction', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'At least 15 feet in either direction', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'At least 500 feet in either direction', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
  await expect(page.locator('.feedback')).toContainText('South Dakota Driver’s License Manual, p. 43')

  await page.reload()
  await page.getByRole('button', { name: 'Resume activity', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('How far away must a vehicle parked on a rural highway be visible?')
  await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'At least 500 feet in either direction', exact: true })).toBeDisabled()
})

test('the 15-foot road width cannot be answered as the visibility distance', async ({ page }) => {
  await seedAndReload(page, { ...emptyProgress(), attempts: [dueAttempt('rural-parking', 2, Date.now() - 4 * 86400000)] })

  await page.getByRole('button', { name: 'Review due', exact: true }).click()
  await page.getByRole('button', { name: 'At least 15 feet in either direction', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Incorrect', exact: true })).toBeVisible()
  await expect(page.locator('.feedback')).toContainText('At least 500 feet in either direction')
})

test('a paused run saved before the recall revision change is replaced with the revised curriculum', async ({ page }) => {
  const staleRun = {
    id: 'stale-run', title: 'General Driving', mode: 'lesson' as const, cursor: 0,
    items: [{ conceptId: 'rural-parking', revision: 1, kind: 'practice' as const, phase: 'teach' as const }],
    answers: [null],
  }
  await seedAndReload(page, { ...emptyProgress(), run: staleRun })

  await expect(page.getByText('The curriculum changed a question in your paused activity.', { exact: false })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Resume activity', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Start studying', exact: true })).toBeVisible()

  await page.reload()
  await expect(page.getByText('The curriculum changed a question in your paused activity.', { exact: false })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Resume activity', exact: true })).toHaveCount(0)
})
