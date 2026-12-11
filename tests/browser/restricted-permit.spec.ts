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

test('a due restricted-hours review keys the overnight supervision rule', async ({ page }) => {
  await seedAndReload(page, {
    ...emptyProgress(),
    attempts: [{
      conceptId: 'restricted-hours', revision: 1, kind: 'practice', sessionId: 'seed-hours',
      mode: 'quiz', selected: 0, correct: true, at: Date.now() - 4 * 86400000,
    }],
  })

  await page.getByRole('button', { name: 'Review due', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('You hold a restricted minor’s permit. What does the manual require between 10 p.m. and 6 a.m.?')
  await expect(page.getByRole('button', { name: 'A parent or legal guardian must occupy the seat beside you, except on the listed direct routes', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'A parent or legal guardian must occupy the seat beside you, except on the listed direct routes', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
  await expect(page.locator('.feedback')).toContainText('South Dakota Driver’s License Manual, p. 8')
})

test('a run paused before the school-bus revision change is replaced with the revised curriculum', async ({ page }) => {
  const staleRun = {
    id: 'stale-bus-run', title: 'Rules for School Buses', mode: 'lesson' as const, cursor: 0,
    items: [{ conceptId: 'school-bus', revision: 1, kind: 'practice' as const, phase: 'teach' as const }],
    answers: [null],
  }
  await seedAndReload(page, { ...emptyProgress(), run: staleRun })

  await expect(page.getByText('The curriculum changed a question in your paused activity.', { exact: false })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Resume activity', exact: true })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Start studying', exact: true })).toBeVisible()
})
