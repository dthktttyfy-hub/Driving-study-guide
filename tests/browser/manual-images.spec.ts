import { readFileSync } from 'node:fs'
import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { displayOptions } from '../../src/curriculum/resolve'
import { emptyProgress } from '../../src/state/model'
import type { Progress } from '../../src/state/model'
import { seedProgress } from './progress-store'
import { startGroupCheck } from './lesson-flow'

const content: { concepts: { id: string; section: string; subsection: string; revision: number }[] } = JSON.parse(readFileSync('src/curriculum/content.json', 'utf8'))
const recall = JSON.parse(readFileSync('src/curriculum/recall.json', 'utf8'))
const concept = (id: string) => content.concepts.find(entry => entry.id === id)!

type SeedItem = { conceptId: string; kind: 'practice' | 'recall' | 'variant'; phase?: 'teach' | 'check' }

function seededRun (id: string, items: SeedItem[], mode: 'lesson' | 'quiz' = 'lesson'): Progress {
  return {
    ...emptyProgress(),
    run: {
      id,
      mode,
      title: 'Traffic Signs',
      chapter: 'Rules of the Road',
      subsection: 'Traffic Signs',
      items: items.map(item => ({
        conceptId: item.conceptId,
        revision: concept(item.conceptId).revision,
        kind: item.kind,
        ...(item.phase ? { phase: item.phase } : {}),
      })),
      answers: items.map(() => null),
      cursor: 0,
    },
  }
}

async function resume (page: Page, progress: Progress) {
  await page.goto('/')
  await seedProgress(page, progress)
  await page.goto('/?seed=' + Date.now())
  await page.getByRole('button', { name: 'Resume activity' }).click()
}

test('a newly taught sign shows its manual figure in the lesson and the scored check', async ({ page }) => {
  await resume(page, seededRun('browser-sign-lesson', [
    { conceptId: 'side-road-sign', kind: 'practice', phase: 'teach' },
    { conceptId: 'side-road-sign', kind: 'practice', phase: 'check' },
  ]))

  // The teaching card shows the manual's crop of the side-road sign.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Side road ahead')
  const lessonFigure = page.locator('.lesson-card').getByRole('img', { name: /branch line to the right/ })
  await expect(lessonFigure).toBeVisible()
  await expect.poll(() => lessonFigure.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)

  // The scored check shows the same crop with the question, and a same-family
  // distractor is graded wrong against the manual's answer.
  await startGroupCheck(page)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What junction does this sign warn you about?')
  await expect(page.locator('.lesson-card').getByRole('img', { name: /branch line to the right/ })).toBeVisible()
  await page.getByRole('button', { name: 'A side road enters from the left' }).click()
  await expect(page.getByRole('heading', { name: 'Incorrect' })).toBeVisible()
  await expect(page.locator('.answer-correction')).toContainText('A side road enters from the right')
  await page.getByRole('button', { name: 'Finish activity' }).click()
  await expect(page.getByRole('heading', { name: 'Nice work!' })).toBeVisible()
})

test('a new sign is reached through the Learn chapter and answered in the group check', async ({ page }) => {
  // Study the signs printed ahead of the new crop so the chapter's next lesson
  // starts on it; the lesson and the scored check are then reached through the UI.
  const signs = content.concepts.filter(entry => entry.section === 'rules' && entry.subsection === 'traffic-signs')
  const target = signs.findIndex(entry => entry.id === 'side-road-sign')
  const at = Date.now()
  const attempts = signs.slice(0, target).map((entry, index) => ({
    conceptId: entry.id, revision: entry.revision, kind: 'practice' as const, sessionId: 'seed-traffic-signs',
    mode: 'lesson' as const, selected: 0, correct: true, at: at - index * 1000,
  }))
  await page.goto('/')
  await seedProgress(page, { ...emptyProgress(), attempts })
  await page.goto('/?seed=' + Date.now() + '#learn/chapter/rules')
  const row = page.locator('details.route-stop.chapter').filter({ hasText: 'Rules of the Road' })
    .locator('li.subsection-row').filter({ has: page.getByRole('heading', { level: 3, name: 'Traffic Signs', exact: true }) })
  await row.getByRole('button', { name: 'Study', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Side road ahead')
  await expect(page.locator('.lesson-card').getByRole('img', { name: /branch line to the right/ })).toBeVisible()
  await startGroupCheck(page)
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What junction does this sign warn you about?')
  await page.getByRole('button', { name: 'A side road enters from the right' }).click()
  await expect(page.getByRole('heading', { name: 'Correct!' })).toBeVisible()
})

test('a many-figure concept shows both figures while teaching and the item figure in the check', async ({ page }) => {
  await resume(page, seededRun('browser-many-figures', [
    { conceptId: 'equal-arrival', kind: 'practice', phase: 'teach' },
    { conceptId: 'equal-arrival', kind: 'practice', phase: 'check' },
  ]))
  const card = page.locator('.lesson-card')
  await expect(card.getByRole('img', { name: /arrows marking the example movement/ })).toBeVisible()
  await expect(card.getByRole('img', { name: /red arrow marks the vertical movement/ })).toBeVisible()

  await startGroupCheck(page)
  const question = page.locator('.lesson-card')
  await expect(question.getByRole('img', { name: /arrows marking the example movement/ })).toBeVisible()
  await expect(question.getByRole('img', { name: /red arrow marks the vertical movement/ })).toHaveCount(0)
})

test('the diverging diamond question links to a full-size manual diagram', async ({ page }) => {
  await resume(page, seededRun('browser-ddi-figure', [{ conceptId: 'ddi-path', kind: 'practice' }], 'quiz'))
  const figure = page.getByRole('img', { name: /paths crossing between two signalized intersections/ })
  await expect(figure).toBeVisible()
  const enlarged = page.getByRole('link', { name: 'Open full-size figure (new tab)' })
  await expect(enlarged).toHaveAttribute('href', /\/manual\/ddi-path\.png$/)
  await enlarged.focus()
  const [fullSize] = await Promise.all([
    page.waitForEvent('popup'),
    enlarged.press('Enter'),
  ])
  await expect(fullSize).toHaveURL(/\/manual\/ddi-path\.png$/)
})

test('a split panel is answered from its own diagram', async ({ page }) => {
  await resume(page, seededRun('browser-split-panel', [{ conceptId: 'marking-solid-broken', kind: 'practice' }], 'quiz'))
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The diagram shows one solid and one broken yellow line. Which driver may pass?')
  await expect(page.locator('.lesson-card').getByRole('img', { name: /one solid and one dashed yellow center line/ })).toBeVisible()
  await page.getByRole('button', { name: 'Only the driver on the broken-line side' }).click()
  await expect(page.getByRole('heading', { name: 'Correct!' })).toBeVisible()
})

test('the shuffled answer mapping keeps the correct choice graded', async ({ page }) => {
  const sideRoad = concept('side-road-sign')
  for (const runId of ['browser-shuffle-a', 'browser-shuffle-b']) {
    await resume(page, seededRun(runId, [{ conceptId: 'side-road-sign', kind: 'practice' }], 'quiz'))
    const expected = displayOptions(sideRoad as never, recall, 'practice', runId)
    const answers = page.locator('.answers button')
    await expect(answers).toHaveCount(3)
    for (const [position, option] of expected.entries()) await expect(answers.nth(position)).toContainText(option.text)
    const correct = expected.findIndex(option => option.index === 0)
    await answers.nth(correct).click()
    await expect(page.getByRole('heading', { name: 'Correct!' })).toBeVisible()
  }
})

test('a run saved before the grouped lessons still resumes and keeps its figures', async ({ page }) => {
  // The legacy run shape has no phase on its items, like runs saved before grouping landed.
  await resume(page, seededRun('browser-legacy-run', [
    { conceptId: 'seat-belt', kind: 'practice' },
    { conceptId: 'tire-checks', kind: 'practice' },
  ]))
  // The first card teaches the seat belt concept with its manual figure.
  const card = page.locator('.lesson-card')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Wear the belt correctly')
  await expect(card.getByRole('img', { name: /shoulder harness crossing the chest/ })).toBeVisible()
  await page.getByRole('button', { name: 'Check what I learned' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/lap portion/)
  await expect(page.locator('.lesson-card').getByRole('img', { name: /shoulder harness crossing the chest/ })).toBeVisible()
  await page.getByRole('button', { name: 'Low across the hips' }).click()
  await expect(page.getByRole('heading', { name: 'Correct!' })).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  // The saved run continues into its second concept.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Two tire checks')
})

test('a visual question can be answered from the keyboard', async ({ page }) => {
  await resume(page, seededRun('browser-keyboard', [{ conceptId: 'side-road-sign', kind: 'practice' }], 'quiz'))
  await page.getByRole('heading', { level: 1 }).waitFor()
  await page.keyboard.press('Tab')
  const focused = await page.evaluate(() => document.activeElement?.textContent ?? '')
  expect(focused.trim().length).toBeGreaterThan(0)
  const correct = displayOptions(concept('side-road-sign') as never, recall, 'practice', 'browser-keyboard')
    .find(option => option.index === 0)!.text
  await page.keyboard.press('Enter')
  await expect(page.getByRole('heading', { name: focused.trim() === correct ? 'Correct!' : 'Incorrect' })).toBeVisible()
})

test('a scored figure reloads offline at phone width', async ({ page, context }) => {
  await page.goto('/#settings')
  await expect(page.getByText('Ready for offline study on this installation.')).toBeVisible({ timeout: 25_000 })
  await resume(page, seededRun('browser-offline', [
    { conceptId: 'side-road-sign', kind: 'practice', phase: 'teach' },
    { conceptId: 'side-road-sign', kind: 'practice', phase: 'check' },
  ]))
  await startGroupCheck(page)
  await expect(page.locator('.lesson-card').getByRole('img', { name: /branch line to the right/ })).toBeVisible()
  await page.getByRole('button', { name: 'A side road enters from the right' }).click()
  await expect(page.getByRole('heading', { name: 'Correct!' })).toBeVisible()
  await page.getByRole('button', { name: 'Save and exit' }).click()
  await context.setOffline(true)
  const relaunched = await context.newPage()
  await relaunched.goto('/')
  await relaunched.getByRole('button', { name: 'Resume activity' }).click()
  await expect(relaunched.getByRole('heading', { name: 'Correct!' })).toBeVisible()
  const offlineFigure = relaunched.locator('.lesson-card').getByRole('img', { name: /branch line to the right/ })
  await expect.poll(() => offlineFigure.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  await context.setOffline(false)
})
