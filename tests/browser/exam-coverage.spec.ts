import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { emptyProgress } from '../../src/state/model'
import type { Progress } from '../../src/state/model'

const content = JSON.parse(readFileSync(new URL('../../src/curriculum/content.json', import.meta.url), 'utf8')) as {
  forms: Record<string, string[]>
}
const visualQuestion = content.forms.A.indexOf('divided-highway-begins') + 1
const centerLineQuestion = content.forms.B.indexOf('center-lines') + 1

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

test('the form A visual objective shows its manual crop through a pause and in the post-submit review', async ({ page }) => {
  await page.goto('/#test')
  await page.getByRole('button', { name: 'Start form A' }).click()

  // Answer every item in order; the printed-review objective keeps its figure.
  for (let question = 1; question <= 25; question++) {
    await expect(page.getByText('PRACTICE FORM A · QUESTION ' + question, { exact: false })).toBeVisible()
    if (question === visualQuestion) {
      const figure = page.locator('.lesson-card img').first()
      await expect(figure).toHaveAttribute('alt', /curving away from a black divider/)
      await expect.poll(() => figure.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
      await page.getByRole('button', { name: 'A divided highway begins', exact: true }).click()
    } else {
      await page.locator('.answer').first().click()
    }
    await expect(page.locator('.answer[aria-pressed="true"]')).toHaveCount(1)
    await expect(page.getByText('Correct answer', { exact: false })).toHaveCount(0)
    await expect(page.locator('.manual-source')).toHaveCount(0)
    if (question === visualQuestion) {
      await page.getByRole('button', { name: 'Save and exit' }).click()
      await page.getByRole('link', { name: 'Today', exact: true }).click()
      await page.getByRole('button', { name: 'Resume activity' }).click()
      await expect(page.getByText('PRACTICE FORM A · QUESTION ' + visualQuestion, { exact: false })).toBeVisible()
      const resumed = page.locator('.lesson-card img').first()
      await expect(resumed).toHaveAttribute('alt', /curving away from a black divider/)
      await expect.poll(() => resumed.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
      await expect(page.getByRole('button', { name: 'A divided highway begins', exact: true })).toHaveAttribute('aria-pressed', 'true')
    }
    if (question < 25) await page.getByRole('button', { name: 'Next question' }).click()
  }

  await page.getByRole('button', { name: 'Submit exam' }).click()
  await expect(page.getByText('TEST COMPLETE')).toBeVisible()
  await page.locator('summary').first().click()
  const item = page.locator('.exam-review li').filter({ hasText: 'You pass a yellow diamond with two arrows curving away' })
  await expect(item.locator('img').first()).toHaveAttribute('alt', /curving away from a black divider/)
  await expect(item.getByText('Correct answer', { exact: false })).toBeVisible()
  await expect(item.locator('.manual-source')).toBeVisible()
  await item.getByText('Read the manual passage', { exact: true }).click()
  await expect(item.getByRole('link', { name: /p\. 33/ }).first()).toBeVisible()
})

test('a form B center-line objective is part of the form and grades after shuffle', async ({ page }) => {
  await page.goto('/#test')
  await page.getByRole('button', { name: 'Start form B' }).click()
  await page.getByLabel('Go to question').selectOption(String(centerLineQuestion - 1))
  await expect(page.getByText('PRACTICE FORM B · QUESTION ' + centerLineQuestion, { exact: false })).toBeVisible()
  await expect(page.getByRole('img', { name: /Two-way road with one solid and one broken yellow center marking/ })).toBeVisible()
  await page.getByRole('button', { name: 'Yes, when it is safe and the way is clear', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Yes, when it is safe and the way is clear', exact: true })).toHaveAttribute('aria-pressed', 'true')
  await expect(page.getByText('Correct answer', { exact: false })).toHaveCount(0)
  await page.getByRole('button', { name: 'Save and exit' }).click()
  await page.getByRole('link', { name: 'Today', exact: true }).click()
  await page.getByRole('button', { name: 'Resume activity' }).click()
  await expect(page.getByText('PRACTICE FORM B · QUESTION ' + centerLineQuestion, { exact: false })).toBeVisible()
})

test('a paused exam created before the form change still resumes', async ({ page }) => {
  const run = {
    id: 'old-form-run', title: 'Practice form A', mode: 'exam' as const, form: 'A' as const, cursor: 0,
    items: [{ conceptId: 'flash-yellow', revision: 1, kind: 'variant' as const }],
    answers: [null],
  }
  await page.goto('/')
  await seed(page, { ...emptyProgress(), run })
  await page.goto('/?seed=' + Date.now() + '#today')
  await page.getByRole('button', { name: 'Resume activity', exact: true }).click()
  await expect(page.getByText('PRACTICE FORM A · QUESTION 1', { exact: false })).toBeVisible()
  await expect(page.getByRole('img', { name: /flashing round yellow light/ })).toBeVisible()
  await page.locator('.answer').first().click()
  await expect(page.locator('.answer[aria-pressed="true"]')).toHaveCount(1)
})
