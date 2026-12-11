import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { readStoredRun as storedRun } from './progress-store'


const formCard = (page: Page, form: string) => page.locator('article.panel').filter({ hasText: 'Practice form ' + form })

test('a form saves choices, keeps feedback hidden, and scores after submission', async ({ page }) => {
  await page.goto('/#test')
  const freshCards = page.locator('article.panel')
  await expect(freshCards.getByRole('button', { name: 'Start form A' })).toBeVisible()
  await expect(page.getByText('In progress')).toHaveCount(0)

  await page.getByRole('button', { name: 'Start form A' }).click()
  await page.locator('.answer').first().click()
  await expect(page.getByRole('button', { pressed: true })).toBeVisible()
  await expect(page.getByText('Correct answer', { exact: false })).toHaveCount(0)
  await expect(page.locator('.manual-source')).toHaveCount(0)
  await page.getByRole('button', { name: 'Save and exit' }).click()
  await page.getByRole('link', { name: 'Today', exact: true }).click()
  await page.getByRole('button', { name: 'Resume activity' }).click()
  await expect(page.getByRole('button', { pressed: true })).toBeVisible()
  for (let i = 1; i < 25; i++) {
    await page.getByRole('button', { name: 'Next question' }).click()
    await expect(page.getByText('PRACTICE FORM A · QUESTION ' + (i + 1), { exact: false })).toBeVisible()
    await page.locator('.answer').first().click()
    await expect(page.getByRole('button', { pressed: true })).toBeVisible()
  }
  await page.getByRole('button', { name: 'Submit exam' }).click()

  // The results screen grades the attempt and offers the full review.
  await expect(page.getByText('TEST COMPLETE')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'By section' })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Practise next' })).toBeVisible()
  await page.locator('summary').first().click()
  await expect(page.locator('.exam-review').getByText('Correct answer', { exact: false })).toHaveCount(25)
  await expect(page.locator('.exam-review .manual-source')).toHaveCount(25)
  await page.getByText('Read the manual passage', { exact: true }).first().click()
  await expect(page.getByRole('link', { name: 'Instruction Permit (Under 18 years of age) · p. 8' })).toBeVisible()

  // Back on the Test tab the attempt is part of a durable history.
  await page.getByRole('button', { name: 'Back to Test' }).click()
  await expect(page.getByRole('region', { name: 'Practice exam history' })).toBeVisible()
  await expect(page.locator('.exam-history summary').first()).toContainText('Practice form A')

  // A finished exam never appears resumable.
  await expect(formCard(page, 'A').getByRole('button', { name: 'Start form A' })).toBeVisible()
  await expect(page.getByText('In progress')).toHaveCount(0)
})

test('a paused form shows its saved position and resumes in one tap', async ({ page }) => {
  await page.goto('/#test')
  await page.getByRole('button', { name: 'Start form B' }).click()
  await page.locator('.answer').first().click()
  await page.getByRole('button', { name: 'Next question' }).click()
  await expect(page.getByText('PRACTICE FORM B · QUESTION 2', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Save and exit' }).click()

  await page.reload()
  await expect(formCard(page, 'B').getByText(/In progress · Form B · Question 2 of 25 · 1 answered/)).toBeVisible()
  await expect(formCard(page, 'B').getByRole('button', { name: 'Resume form B' })).toBeVisible()
  await expect(formCard(page, 'A').getByRole('button', { name: 'Start form A' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Resume from Today' })).toHaveCount(0)

  const before = await storedRun(page) as { id: string; cursor: number; answers: (number | null)[] }
  await formCard(page, 'B').getByRole('button', { name: 'Resume form B' }).click()
  await expect(page.getByText('PRACTICE FORM B · QUESTION 2', { exact: false })).toBeVisible()
  await expect(page.getByText('Correct answer', { exact: false })).toHaveCount(0)

  const after = await storedRun(page) as { id: string; cursor: number; answers: (number | null)[] }
  expect(after.id).toBe(before.id)
  expect(after.cursor).toBe(before.cursor)
  expect(after.answers).toEqual(before.answers)

  // The saved choice on the first question is still pressed.
  await page.getByRole('button', { name: 'Previous question' }).click()
  await expect(page.getByText('PRACTICE FORM B · QUESTION 1', { exact: false })).toBeVisible()
  await expect(page.getByRole('button', { pressed: true })).toBeVisible()
})

test('a stale paused exam never appears resumable', async ({ page }) => {
  await page.goto('/#test')
  await page.getByRole('button', { name: 'Start form C' }).click()
  await page.locator('.answer').first().click()
  await page.getByRole('button', { name: 'Save and exit' }).click()

  await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('road-ready-sd', 1)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(new Error(request.error?.message ?? 'IndexedDB open failed'))
    })
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction('progress', 'readwrite')
      const store = transaction.objectStore('progress')
      const get = store.get('student')
      get.onsuccess = () => {
        const value = get.result as { run: { items: { revision: number }[] } }
        value.run.items[0].revision = 999
        store.put(value, 'student')
      }
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(new Error(transaction.error?.message ?? 'IndexedDB write failed'))
    })
    database.close()
  })

  await page.reload()
  await expect(formCard(page, 'C').getByRole('button', { name: 'Start form C' })).toBeVisible()
  await expect(page.getByText('In progress')).toHaveCount(0)
  await page.getByRole('link', { name: 'Today', exact: true }).click()
  await expect(page.getByText('The curriculum changed a question in your paused activity.')).toBeVisible()
})

test('starting a different form while one is paused keeps the replacement safeguard', async ({ page }) => {
  await page.goto('/#test')
  await page.getByRole('button', { name: 'Start form B' }).click()
  await page.getByRole('button', { name: 'Save and exit' }).click()

  let message = ''
  page.once('dialog', dialog => { message = dialog.message(); void dialog.accept() })
  await page.getByRole('button', { name: 'Start form A' }).click()
  expect(message).toContain('Start a different activity?')
  await expect(page.getByText('PRACTICE FORM A · QUESTION 1', { exact: false })).toBeVisible()
})
