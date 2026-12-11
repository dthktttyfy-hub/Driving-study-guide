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

async function seedReview(page: Page) {
  await page.goto('/')
  await seed(page, {
    ...emptyProgress(),
    attempts: [{
      conceptId: 'parked-crash', revision: 2, kind: 'practice', sessionId: 'seed-parked',
      mode: 'quiz', selected: 0, correct: true, at: Date.now() - 4 * 86400000,
    }],
  })
  await page.goto('/?seed=' + Date.now() + '#today')
  await page.getByRole('button', { name: 'Review due', exact: true }).click()
}

const reviewStem = 'You must leave a note after damaging an unattended vehicle. Which information does the manual require?'
const practiceStem = 'You damage an unattended vehicle and cannot find the owner. What does the manual require?'

test('a due parked-crash review keys the full note and cites the p. 60 procedure', async ({ page }) => {
  await seedReview(page)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(reviewStem)
  await page.getByRole('button', { name: 'Your name, address, phone number, driver license number, license plate number, and the date, time and damage', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
  await expect(page.locator('.feedback')).toContainText('South Dakota Driver’s License Manual, p. 60')
  await expect(page.locator('.feedback')).toContainText('contact the nearest law enforcement agency')
})

test('the note-only answer cannot earn the sequence in review or its retry', async ({ page }) => {
  await seedReview(page)
  await page.getByRole('button', { name: 'Your name and phone number only', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Incorrect', exact: true })).toBeVisible()
  await expect(page.locator('.feedback')).toContainText('must contact the nearest law enforcement agency')
  await page.getByRole('button', { name: 'Continue', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(practiceStem)
  await page.getByRole('button', { name: 'Leave a note with your contact information and drive on', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Incorrect', exact: true })).toBeVisible()
  await expect(page.locator('.feedback')).toContainText('nearest law enforcement agency')
})
