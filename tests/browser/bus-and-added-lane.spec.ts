import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { emptyProgress } from '../../src/state/model'

// #144: the added-lane recall prompt and the school-bus evidence card, as a learner sees them.

async function seedDueReview(page: Page, conceptId: string, revision: number) {
  const progress = {
    ...emptyProgress(),
    attempts: [{
      conceptId, revision, kind: 'practice' as const, sessionId: 'seed-' + conceptId,
      mode: 'quiz' as const, selected: 0, correct: true, at: Date.now() - 4 * 86400000,
    }],
  }
  await page.goto('/')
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
  }, progress)
  await page.goto('/?seed=' + Date.now() + '#today')
  await page.getByRole('button', { name: 'Review due', exact: true }).click()
}

test('the added-lane recall describes a lane beginning on the left and still scores Stay in their lane', async ({ page }) => {
  await seedDueReview(page, 'added-lane-sign', 3)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The added lane sign shows a new travel lane beginning on the left and continuing beside your lane. What should drivers in your lane do?')
  await expect(page.getByRole('button', { name: 'Merge left immediately', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Stop and yield', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Stay in their lane', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
  await expect(page.locator('.feedback')).toContainText('p. 33')
})

test('the school-bus evidence card keeps the printed quote and states the lane-count rule', async ({ page }) => {
  await seedDueReview(page, 'school-bus', 3)
  await page.getByRole('button', { name: 'Proceed slowly, watching for children', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
  await page.locator('.feedback').getByText('Read the manual passage', { exact: true }).click()
  const card = page.locator('.feedback .manual-source blockquote')
  await expect(card).toContainText('You must always stop for a school bus that has its red lights flashing or its stop arm extended at all times unless the roadway is separated by a physical barrier.')
  await expect(card).toContainText('App explanation: SDCL 32-32-6 as amended in 2025: drivers approaching a stopped school bus from behind must stop when its red lights are flashing.')
  await expect(card).toContainText('only on a highway providing two or more lanes of travel in each direction; a physical barrier alone does not create this exception.')
  await expect(card).toContainText('at least 15 feet from the school bus')
  await expect(card).toContainText('a lane designated only for turning is not a lane of travel')
})
