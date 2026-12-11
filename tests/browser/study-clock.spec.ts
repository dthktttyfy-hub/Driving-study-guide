import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { readFileSync } from 'node:fs'

const curriculum = JSON.parse(readFileSync('src/curriculum/content.json', 'utf8')) as { sections: { id: string }[]; concepts: { id: string; section: string; revision: number }[] }
import { emptyProgress } from '../../src/state/model'
import type { Progress } from '../../src/state/model'

const day = 24 * 60 * 60 * 1000
const noon = new Date(2026, 10, 24, 12).getTime()

async function seed(page: Page, progress: Progress) {
  await page.evaluate(async value => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('road-ready-sd', 1)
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

function baseline(at: number): Progress {
  const concepts = curriculum.sections.map(section => curriculum.concepts.find(concept => concept.section === section.id)!)
  return {
    ...emptyProgress(),
    attempts: concepts.map(concept => ({ conceptId: concept.id, revision: concept.revision, kind: 'practice', sessionId: 'baseline', mode: 'diagnostic', selected: 0, correct: true, at })),
    completed: [{ id: 'baseline', mode: 'diagnostic', at, total: 10, score: 10 }],
  }
}

test('recall becomes eligible at its deadline while Progress stays open', async ({ page }) => {
  await page.clock.install({ time: noon })
  await page.goto('/#progress')
  await expect(page.getByRole('heading', { name: 'Progress', exact: true })).toBeVisible()
  const progress = baseline(noon - day + 5000)
  progress.completed.push(
    { id: 'exam-a', mode: 'exam', form: 'A', at: noon - 14 * day + 3000, total: 25, score: 25 },
    { id: 'exam-b', mode: 'exam', form: 'B', at: noon - 13 * day, total: 25, score: 25 },
  )
  await seed(page, progress)
  await expect(page.getByText('2/2 qualifying practice exams', { exact: true })).toBeVisible()
  await expect(page.getByText('Come back at least 24 hours after your baseline to check recall.')).toBeVisible()
  await page.clock.fastForward(6000)
  await expect(page.getByText('1/2 qualifying practice exams', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Take the delayed recall check' })).toBeVisible()
})

test('foreground refresh updates recall and preserves an exam choice', async ({ page }) => {
  await page.clock.install({ time: noon })
  await page.goto('/#progress')
  await expect(page.getByRole('heading', { name: 'Progress', exact: true })).toBeVisible()
  await seed(page, baseline(noon))
  await expect(page.getByText('Come back at least 24 hours after your baseline to check recall.')).toBeVisible()
  await page.clock.setSystemTime(noon + day + 1000)
  await page.evaluate(() => document.dispatchEvent(new Event('visibilitychange')))
  await expect(page.getByRole('button', { name: 'Take the delayed recall check' })).toBeVisible()
  await page.getByRole('link', { name: 'Test', exact: true }).click()
  await page.getByRole('button', { name: 'Start form A' }).click()
  const choice = page.locator('.answer').first()
  await choice.click()
  const text = await choice.textContent()
  await page.clock.setSystemTime(noon + 2 * day)
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(page.getByRole('button', { pressed: true })).toHaveText(text!)
  await expect(page.getByText('PRACTICE FORM A · QUESTION 1', { exact: false })).toBeVisible()
})

test('Today and quiz menu refresh review deadlines, daily eligibility and streak dates', async ({ page }) => {
  const beforeMidnight = new Date(2026, 10, 24, 23, 59, 55).getTime()
  await page.clock.install({ time: beforeMidnight })
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Start studying' })).toBeVisible()
  const concept = curriculum.concepts[0]
  await seed(page, {
    ...emptyProgress(),
    attempts: [{ conceptId: concept.id, revision: concept.revision, kind: 'practice', sessionId: 'one', mode: 'lesson', selected: 0, correct: true, at: beforeMidnight - day + 3000 }],
    completed: [{ id: 'daily', mode: 'daily', at: beforeMidnight - day, score: 4, total: 4 }, { id: 'today', mode: 'daily', at: beforeMidnight - 1000, score: 4, total: 4 }],
  })
  await expect(page.getByText('Complete for today', { exact: true })).toBeVisible()
  await expect(page.getByText('2 day streak', { exact: true })).toBeVisible()
  await page.clock.fastForward(3500)
  await expect(page.getByRole('button', { name: 'Review due', exact: true })).toBeVisible()
  await page.clock.fastForward(2000)
  await expect(page.getByRole('button', { name: 'Play daily challenge' })).toBeVisible()
  await page.clock.setSystemTime(beforeMidnight + 2 * day)
  await page.evaluate(() => window.dispatchEvent(new Event('pageshow')))
  await expect(page.getByText('0 day streak', { exact: true })).toBeVisible()
  await page.goto('/#practice/quiz')
  await seed(page, {
    ...emptyProgress(),
    attempts: [{ conceptId: concept.id, revision: concept.revision, kind: 'practice', sessionId: 'two', mode: 'lesson', selected: 0, correct: true, at: beforeMidnight + day + 3000 }],
  })
  await expect(page.getByRole('button', { name: 'Review due concepts' })).toHaveCount(0)
  await page.clock.fastForward(4000)
  await expect(page.getByRole('button', { name: 'Review due concepts' })).toBeVisible()
})
