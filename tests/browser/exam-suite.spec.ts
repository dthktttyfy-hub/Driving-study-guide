import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { emptyProgress, levelPolicy } from '../../src/state/model'
import type { Progress } from '../../src/state/model'
import { buildPool } from '../../src/study/exam-core'
import { readStoredRun, seedProgress } from './progress-store'

const content = JSON.parse(readFileSync(new URL('../../src/curriculum/content.json', import.meta.url), 'utf8')) as {
  concepts: { id: string; section: string; revision: number; pages: string; practice: { prompt: string; options: string[] }; variant?: { prompt: string; options: string[] } }[]
  forms: Record<'A' | 'B' | 'C', string[]>
  sections: { id: string; title: string }[]
}

type ExamItem = { conceptId: string; kind: 'practice' | 'variant' }
const pool = content.concepts.filter(concept => concept.variant)
const fullExamFixture = (offset = 0) => content.sections.flatMap(({ id }, index) =>
  pool.filter(concept => concept.section === id).slice(offset, offset + (index < 5 ? 3 : 2)))
const conceptsById = new Map(content.concepts.map(concept => [concept.id, concept]))
/** The scored item kind the app maps each objective to. */
const poolKind = new Map(buildPool(content.concepts, content.sections)
  .map(entry => [entry.concept.id, entry.kind]))
const questionFor = (item: ExamItem) => {
  const concept = conceptsById.get(item.conceptId)!
  return item.kind === 'variant' ? concept.variant! : concept.practice
}
type Run = { id: string; title: string; items: ExamItem[]; sectionOf?: string[] }

const storedRun = (page: Page) => readStoredRun(page) as Promise<Run>

/** Click the stored correct option; the shuffled display keeps its text. */
async function answerCorrectly (page: Page, item: ExamItem) {
  await page.getByRole('button', { name: questionFor(item).options[0], exact: true }).click()
  await expect(page.locator('.answer[aria-pressed="true"]')).toHaveCount(1)
}

/** Click any wrong option, for a deliberately imperfect attempt. */
async function answerIncorrectly (page: Page, item: ExamItem) {
  const question = questionFor(item)
  await page.getByRole('button', { name: question.options.find(option => option !== question.options[0])!, exact: true }).click()
  await expect(page.locator('.answer[aria-pressed="true"]')).toHaveCount(1)
}

/** Answer every question of the paused run correctly and submit it. */
async function finishRunCorrectly (page: Page, title: string) {
  const run = await storedRun(page)
  for (let index = 0; index < run.items.length; index++) {
    await answerCorrectly(page, run.items[index])
    if (index < run.items.length - 1) {
      await page.getByRole('button', { name: 'Next question' }).click()
      await expect(page.getByText(title + ' · QUESTION ' + (index + 2), { exact: false })).toBeVisible()
    }
  }
  await page.getByRole('button', { name: 'Submit exam' }).click()
  return run
}

/** A finished full exam summary with its answer rows. */
function finishedFullExam (score: number) {
  const picked = fullExamFixture()
  const id = 'seeded-full-' + score
  const at = Date.now() - 60_000
  const attempts = picked.map((concept, index) => ({
    conceptId: concept.id, revision: concept.revision, kind: 'variant' as const, sessionId: id, mode: 'exam' as const,
    selected: index < score ? 0 : 1, correct: index < score, at: at + index,
  }))
  const sections: Record<string, { correct: number; total: number }> = {}
  picked.forEach((concept, index) => {
    const row = sections[concept.section] ?? { correct: 0, total: 0 }
    row.total += 1
    if (index < score) row.correct += 1
    sections[concept.section] = row
  })
  const completed = { id, mode: 'exam' as const, at, score, total: 25, scope: 'full' as const, levelPolicy, sections }
  return { picked, attempts, completed }
}

/** One finished attempt with its answer rows, ready to seed. */
function finishedAttempt (
  id: string, score: number, picked: typeof pool,
  extra: { scope: 'full' | 'section'; section?: string; at: number },
) {
  const extraAttempts = picked.map((concept, index) => ({
    conceptId: concept.id, revision: concept.revision, kind: 'variant' as const, sessionId: id, mode: 'exam' as const,
    selected: index < score ? 0 : 1, correct: index < score, at: extra.at + index,
  }))
  const sections: Record<string, { correct: number; total: number }> = {}
  picked.forEach((concept, index) => {
    const row = sections[concept.section] ?? { correct: 0, total: 0 }
    row.total += 1
    if (index < score) row.correct += 1
    sections[concept.section] = row
  })
  const completion = {
    id, mode: 'exam' as const, at: extra.at, score, total: picked.length, levelPolicy,
    scope: extra.scope, ...(extra.section ? { section: extra.section } : {}), sections,
  }
  return { attempts: extraAttempts, completion }
}

/** A paused full exam whose answers are already complete. */
function pausedFullExam (score: number): Progress {
  const { picked } = finishedFullExam(score)
  return {
    ...emptyProgress(),
    run: {
      id: 'paused-full-' + score, mode: 'exam', title: 'Full practice exam', scope: 'full', cursor: 0,
      items: picked.map(concept => ({ conceptId: concept.id, revision: concept.revision, kind: 'variant' as const })),
      sectionOf: picked.map(concept => concept.section),
      answers: picked.map((_, index) => index < score ? 0 : 1),
    },
  }
}

test('a full practice exam grades every section, shows the level, and rotates the retake', async ({ page }) => {
  test.slow() // 25 answered questions; the iPhone profile can exceed the default timeout under load
  await page.goto('/#test')
  await expect(page.getByRole('heading', { name: 'Full practice exam' })).toBeVisible()
  await page.getByRole('button', { name: 'Start full practice exam' }).click()
  await expect(page.getByText('Full practice exam · QUESTION 1', { exact: false })).toBeVisible()
  const first = await storedRun(page)
  expect(first.items).toHaveLength(25)
  expect(new Set(first.items.map(item => item.conceptId)).size).toBe(25)
  // Every question is scored by its own reviewed item: the reserved variant or
  // the source-backed practice question.
  expect(first.items.every(item => poolKind.get(item.conceptId) === item.kind)).toBe(true)

  await finishRunCorrectly(page, 'Full practice exam')

  // The results screen: score, level, pass mark, every section and no mistakes to review.
  await expect(page.getByText('TEST COMPLETE')).toBeVisible()
  await expect(page.getByRole('heading', { name: '25 / 25 correct' })).toBeVisible()
  await expect(page.getByText('100% · Full practice exam')).toBeVisible()
  await expect(page.getByText('Master', { exact: true })).toBeVisible()
  await expect(page.getByText('Passed', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Complete accuracy' })).toBeVisible()
  await expect(page.locator('.exam-results .exam-table tbody tr')).toHaveCount(10)
  const asked = await page.locator('.exam-results .exam-table tbody tr').evaluateAll(rows => rows.reduce((sum, row) => sum + Number(row.querySelectorAll('td')[1].textContent), 0))
  expect(asked).toBe(25)

  // "Start another full exam" writes a fresh run that prefers unseen questions.
  await page.getByRole('button', { name: 'Start another full exam' }).click()
  await expect(page.getByText('Full practice exam · QUESTION 1', { exact: false })).toBeVisible()
  const second = await storedRun(page)
  const seen = new Set(first.items.map(item => item.conceptId))
  expect(second.items).toHaveLength(25)
  expect(second.items.every(item => !seen.has(item.conceptId))).toBe(true)
})

test('the full exam pass mark is exactly 20 of 25', async ({ page }) => {
  await page.goto('/')
  await seedProgress(page, pausedFullExam(20))
  await page.goto('/?seed=' + Date.now() + '#test')
  await page.getByRole('button', { name: 'Resume full exam' }).click()
  await page.getByRole('button', { name: 'Submit exam' }).click()
  await expect(page.getByRole('heading', { name: '20 / 25 correct' })).toBeVisible()
  await expect(page.getByText('80% · Full practice exam')).toBeVisible()
  await expect(page.getByText('Proficient', { exact: true })).toBeVisible()
  await expect(page.getByText('Passed', { exact: true })).toBeVisible()

  // A recommended section link opens that section's test.
  const recommend = page.getByRole('link', { name: /^Practise / }).first()
  const recommended = (await recommend.innerText()).replace('Practise ', '')
  await recommend.click()
  await expect(page.getByRole('heading', { name: recommended })).toBeVisible()
  await expect(page.getByRole('button', { name: /Start section test/ })).toBeVisible()

  await seedProgress(page, pausedFullExam(19))
  await page.goto('/?seed=' + Date.now() + '#test')
  await page.getByRole('button', { name: 'Resume full exam' }).click()
  await page.getByRole('button', { name: 'Submit exam' }).click()
  await expect(page.getByRole('heading', { name: '19 / 25 correct' })).toBeVisible()
  await expect(page.getByText('76% · Full practice exam')).toBeVisible()
  await expect(page.getByText('Building Skills', { exact: true })).toBeVisible()
  await expect(page.getByText('Not yet', { exact: true })).toBeVisible()
})

test('a failed save keeps the finished attempt and the next submit succeeds', async ({ page }) => {
  await page.addInitScript(() => {
    // eslint-disable-next-line @typescript-eslint/unbound-method -- the captured method is re-applied with the same receiver below.
    const original = IDBObjectStore.prototype.put
    let failures = 0
    ;(window as unknown as { __failNextWrite?: (count: number) => void }).__failNextWrite = (count: number) => { failures = count }
    IDBObjectStore.prototype.put = function (this: IDBObjectStore, value: unknown, key?: IDBValidKey) {
      if (failures > 0 && this.name === 'progress') {
        failures -= 1
        throw new DOMException('Simulated storage failure', 'QuotaExceededError')
      }
      return original.call(this, value, key)
    }
  })
  await page.goto('/')
  await seedProgress(page, pausedFullExam(20))
  await page.goto('/?seed=' + Date.now() + '#test')
  await page.getByRole('button', { name: 'Resume full exam' }).click()
  await page.evaluate(() => (window as unknown as { __failNextWrite: (count: number) => void }).__failNextWrite(1))
  await page.getByRole('button', { name: 'Submit exam' }).click()
  await expect(page.getByRole('alert')).toContainText('That change could not be saved')
  // The finished answers are still in the run and can be submitted again.
  await expect(page.getByRole('button', { name: 'Submit exam' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Resume full exam' })).toHaveCount(0)
  await page.getByRole('button', { name: 'Submit exam' }).click()
  await expect(page.getByRole('heading', { name: '20 / 25 correct' })).toBeVisible()
})

test('a section test shows its length, scores one section and rotates the retake', async ({ page }) => {
  test.slow() // ten answered questions plus the retake
  await page.goto('/#test')
  const card = page.locator('article.panel').filter({ hasText: 'Rules of the Road' })
  await expect(card.getByText('10 questions')).toBeVisible()
  await card.getByRole('button', { name: 'Start Rules of the Road test' }).click()
  await expect(page.getByText('Section test: Rules of the Road · QUESTION 1', { exact: false })).toBeVisible()
  const first = await storedRun(page)
  expect(first.items).toHaveLength(10)
  expect(new Set(first.items.map(item => item.conceptId)).size).toBe(10)

  await finishRunCorrectly(page, 'Section test: Rules of the Road')
  await expect(page.getByRole('heading', { name: '10 / 10 correct' })).toBeVisible()
  await expect(page.getByText('100% · Section test · Rules of the Road')).toBeVisible()
  await expect(page.getByText('Master', { exact: true })).toBeVisible()
  await expect(page.getByText('Practice result')).toHaveCount(0)
  await expect(page.locator('.exam-results .exam-table tbody tr')).toHaveCount(1)

  await page.getByRole('button', { name: 'Back to Test' }).click()
  await card.getByRole('button', { name: 'Start Rules of the Road test' }).click()
  await expect(page.getByText('Section test: Rules of the Road · QUESTION 1', { exact: false })).toBeVisible()
  const second = await storedRun(page)
  const seen = new Set(first.items.map(item => item.conceptId))
  expect(second.items).toHaveLength(10)
  expect(second.items.every(item => !seen.has(item.conceptId))).toBe(true)
})

test('an imperfect section test recommends its own section and reopens it from the same hash', async ({ page }) => {
  test.slow() // ten answered questions
  await page.goto('/#test/exams/section/rules')
  await page.getByRole('button', { name: 'Start section test (10 questions)' }).click()
  await expect(page.getByText('Section test: Rules of the Road · QUESTION 1', { exact: false })).toBeVisible()
  const run = await storedRun(page)
  for (let index = 0; index < run.items.length; index++) {
    await answerIncorrectly(page, run.items[index])
    if (index < run.items.length - 1) {
      await page.getByRole('button', { name: 'Next question' }).click()
      await expect(page.getByText('Section test: Rules of the Road · QUESTION ' + (index + 2), { exact: false })).toBeVisible()
    }
  }
  await page.getByRole('button', { name: 'Submit exam' }).click()
  await expect(page.getByText('TEST COMPLETE')).toBeVisible()
  await expect(page.getByRole('heading', { name: '0 / 10 correct' })).toBeVisible()
  // The results stay on the section's own deep link, so the link must still
  // reopen the test instead of waiting for a hashchange that never fires.
  const recommend = page.getByRole('link', { name: 'Practise Rules of the Road' })
  await expect(recommend).toBeVisible()
  expect(new URL(page.url()).hash).toBe('#test/exams/section/rules')
  await recommend.click()
  await expect(page.getByRole('heading', { name: 'Rules of the Road' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start section test (10 questions)' })).toBeVisible()
})

test('a scored practice item shows its manual figure for interpretation and in the review', async ({ page }) => {
  const downhill = conceptsById.get('downhill-parking')!
  const uphill = conceptsById.get('uphill-no-curb')!
  await page.goto('/')
  await seedProgress(page, {
    ...emptyProgress(),
    run: {
      id: 'figure-run', mode: 'exam', title: 'Section test: General Driving', scope: 'section', section: 'general', cursor: 0,
      items: [
        { conceptId: downhill.id, revision: downhill.revision, kind: 'practice' },
        { conceptId: uphill.id, revision: uphill.revision, kind: 'practice' },
      ],
      sectionOf: ['general', 'general'],
      answers: [null, null],
    },
  })
  await page.goto('/?seed=' + Date.now() + '#test')
  await page.getByRole('button', { name: 'Resume section test' }).click()
  await expect(page.getByText('Section test: General Driving · QUESTION 1', { exact: false })).toBeVisible()
  // The scored practice item asks about the panel, so the crop shows beside it.
  await expect(page.getByRole('heading', { name: downhill.practice.prompt })).toBeVisible()
  const questionFigure = page.locator('.lesson-card img').first()
  await expect(questionFigure).toHaveAttribute('alt', /Three cars showing how their front wheels face/)
  await expect.poll(() => questionFigure.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)

  await answerCorrectly(page, { conceptId: downhill.id, kind: 'practice' })
  await page.getByRole('button', { name: 'Next question' }).click()
  await answerCorrectly(page, { conceptId: uphill.id, kind: 'practice' })
  await page.getByRole('button', { name: 'Submit exam' }).click()

  // The review resolves the same practice item and repeats its figure.
  await page.locator('summary').first().click()
  const item = page.locator('.exam-review li').filter({ hasText: downhill.practice.prompt })
  await expect(item.locator('img').first()).toHaveAttribute('alt', /Three cars showing how their front wheels face/)
  await expect(item.getByText('Correct answer', { exact: false })).toBeVisible()
  await expect(item.locator('.manual-source')).toBeVisible()
})

test('a section deep link opens the focused picker and can start there by keyboard', async ({ page }) => {
  await page.goto('/#test/exams/section/rules')
  await expect(page.getByRole('heading', { name: 'Rules of the Road' })).toBeVisible()
  await expect(page.getByText('10 questions from this section')).toBeVisible()
  const start = page.getByRole('button', { name: 'Start section test (10 questions)' })
  await start.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByText('Section test: Rules of the Road · QUESTION 1', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Save and exit' }).click()
  await page.goto('/#test/exams/section/rules')
  await expect(page.getByRole('button', { name: 'Resume section test' })).toBeVisible()
  await page.getByRole('button', { name: 'Back to all tests' }).click()
  await expect(page.getByRole('heading', { name: 'Full practice exam' })).toBeVisible()
})

test('starting another section test while one is paused keeps the replacement safeguard', async ({ page }) => {
  await page.goto('/#test')
  await page.getByRole('button', { name: 'Start Rules of the Road test' }).click()
  await page.getByRole('button', { name: 'Save and exit' }).click()

  let message = ''
  page.once('dialog', dialog => { message = dialog.message(); void dialog.dismiss() })
  await page.getByRole('button', { name: 'Start Safe Driving Tips test' }).click()
  expect(message).toContain('Start a different activity?')
  await expect(page.getByRole('button', { name: 'Resume section test' })).toBeVisible()
  await page.getByRole('button', { name: 'Resume section test' }).click()
  await expect(page.getByText('Section test: Rules of the Road · QUESTION 1', { exact: false })).toBeVisible()
})

test('a paused full exam resumes offline from the saved answers', async ({ page, context }) => {
  await page.goto('/')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await page.goto('/#test')
  await page.getByRole('button', { name: 'Start full practice exam' }).click()
  await expect(page.getByText('Full practice exam · QUESTION 1', { exact: false })).toBeVisible()
  const run = await storedRun(page)
  await answerCorrectly(page, run.items[0])
  await page.getByRole('button', { name: 'Next question' }).click()
  await page.getByRole('button', { name: 'Save and exit' }).click()

  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: 'Resume full exam' }).click()
  await expect(page.getByText('Full practice exam · QUESTION 2', { exact: false })).toBeVisible()
  await page.getByRole('button', { name: 'Previous question' }).click()
  await expect(page.locator('.answer[aria-pressed="true"]')).toHaveCount(1)
})

test('a legacy form history opens offline after a reload', async ({ page, context }) => {
  await page.goto('/')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  const now = Date.now()
  const ids = content.forms.A
  const attempts = ids.map((id, index) => ({
    conceptId: id, revision: conceptsById.get(id)!.revision, kind: 'variant' as const, sessionId: 'legacy-offline',
    mode: 'exam' as const, selected: 0, correct: true, at: now - 1000 + index,
  }))
  await seedProgress(page, {
    ...emptyProgress(),
    attempts,
    completed: [{ id: 'legacy-offline', mode: 'exam', at: now - 1000, score: 25, total: 25, form: 'A' }],
  })
  await page.goto('/?seed=' + Date.now() + '#test')
  await expect(page.locator('.exam-attempts summary').first()).toContainText('Practice form A')

  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('.exam-attempts summary').first()).toContainText('Practice form A')
  await page.locator('.exam-attempts summary').first().click()
  await expect(page.locator('.exam-questions > li')).toHaveCount(25)
  await page.locator('.exam-questions .manual-source summary').first().click()
  await expect(page.locator('.exam-questions blockquote').first()).toBeVisible()
})

test('history filters, drill-down and legacy breakdown stay usable', async ({ page }) => {
  await page.goto('/')
  const now = Date.now()
  const rows: Progress['attempts'] = []
  const completed: Progress['completed'] = []
  const full = finishedFullExam(20)
  rows.push(...full.attempts)
  completed.push(full.completed)

  const sectionItems = pool.filter(concept => concept.section === 'rules').slice(0, 10)
  const sectionAttempts = sectionItems.map((concept, index) => ({
    conceptId: concept.id, revision: concept.revision, kind: 'variant' as const, sessionId: 'seeded-section', mode: 'exam' as const,
    selected: index < 9 ? 0 : 1, correct: index < 9, at: now + index,
  }))
  rows.push(...sectionAttempts)
  completed.push({ id: 'seeded-section', mode: 'exam', at: now + 1, score: 9, total: 10, scope: 'section', section: 'rules', levelPolicy, sections: { rules: { correct: 9, total: 10 } } })

  const legacyItems = pool.slice(25, 50)
  const legacyAttempts = legacyItems.map((concept, index) => ({
    conceptId: concept.id, revision: concept.revision, kind: 'variant' as const, sessionId: 'seeded-legacy', mode: 'exam' as const,
    selected: 0, correct: true, at: now + 100 + index,
  }))
  rows.push(...legacyAttempts)
  completed.push({ id: 'seeded-legacy', mode: 'exam', at: now + 100, score: 25, total: 25, form: 'A' })
  // Lesson and game completions must never appear in the test history.
  completed.push({ id: 'seeded-lesson', mode: 'lesson', at: now + 200, score: 3, total: 4 })
  completed.push({ id: 'seeded-game', mode: 'game', at: now + 300, score: 4, total: 5 })

  await seedProgress(page, { ...emptyProgress(), attempts: rows, completed })
  await page.goto('/?seed=' + Date.now() + '#test')
  await expect(page.getByRole('region', { name: 'Practice exam history' })).toBeVisible()
  await expect(page.locator('.exam-attempts > li')).toHaveCount(3)
  await expect(page.locator('.exam-attempts')).not.toContainText('3 / 4')
  await expect(page.locator('.exam-chart')).toHaveAttribute('aria-label', /3\) 25\/25$/)
  await expect(page.locator('.exam-chart')).toBeVisible()
  const filter = page.locator('.exam-filter select')
  await filter.selectOption('full')
  await expect(page.locator('.exam-attempts > li')).toHaveCount(1)
  await expect(page.locator('.exam-attempts')).toContainText('20 / 25 · 80% · Proficient')
  await filter.selectOption('section:rules')
  await expect(page.locator('.exam-attempts > li')).toHaveCount(1)
  await expect(page.locator('.exam-attempts')).toContainText('Section test · Rules of the Road')
  await filter.selectOption('legacy')
  await expect(page.locator('.exam-attempts > li')).toHaveCount(1)
  await expect(page.locator('.exam-attempts')).toContainText('Practice form A')
  await filter.selectOption('all')
  await expect(page.locator('.exam-attempts > li')).toHaveCount(3)

  // Drill into the legacy form: counts are rebuilt from the saved answers.
  const legacy = page.locator('.exam-attempts > li').filter({ hasText: 'Practice form A' })
  await legacy.locator('summary').first().click()
  await expect(legacy).toContainText('Correct answers of the questions asked in each section')
  await expect(legacy.locator('table tbody tr').first()).toBeVisible()
  await expect(legacy.locator('.exam-questions').getByText('Correct answer', { exact: false })).toHaveCount(25)
  await legacy.getByText('Read the manual passage', { exact: true }).first().click()
  await expect(legacy.locator('.manual-source blockquote').first()).toBeVisible()
})

test('two full exams and two section tests chart distinct, comparable histories', async ({ page }) => {
  await page.goto('/')
  const base = Date.now() - 500_000
  const first = finishedAttempt('hist-full-1', 18, fullExamFixture(), { scope: 'full', at: base })
  const second = finishedAttempt('hist-full-2', 21, fullExamFixture(3), { scope: 'full', at: base + 1000 })
  const rules = finishedAttempt('hist-rules', 7, pool.filter(concept => concept.section === 'rules').slice(0, 10), { scope: 'section', section: 'rules', at: base + 2000 })
  const safe = finishedAttempt('hist-safe', 8, pool.filter(concept => concept.section === 'safe').slice(0, 10), { scope: 'section', section: 'safe', at: base + 3000 })
  await seedProgress(page, {
    ...emptyProgress(),
    attempts: [...first.attempts, ...second.attempts, ...rules.attempts, ...safe.attempts],
    completed: [first.completion, second.completion, rules.completion, safe.completion],
  })
  await page.goto('/?seed=' + Date.now() + '#test')

  // Chronological trend, latest, personal best and the change against the previous attempt.
  await expect(page.locator('.exam-attempts > li')).toHaveCount(4)
  await expect(page.locator('.exam-chart')).toHaveAttribute('aria-label', 'Scores over time: 1) 18/25, 2) 21/25, 3) 7/10, 4) 8/10')
  const stats = page.locator('.exam-stats')
  await expect(stats).toContainText('8 / 10')
  await expect(stats).toContainText('21 / 25')
  // The latest attempt is a safe-section test and the one before it is a rules
  // test, so the All-tests change must not compare across scopes.
  await expect(stats).toContainText('First attempt')

  // Full exams and each section filter separately.
  const filter = page.locator('.exam-filter select')
  await filter.selectOption('full')
  await expect(page.locator('.exam-attempts > li')).toHaveCount(2)
  // Within one scope the change compares the two comparable full exams.
  await expect(stats).toContainText('up 12 pts')
  await filter.selectOption('section:rules')
  await expect(page.locator('.exam-attempts > li')).toHaveCount(1)
  await expect(page.locator('.exam-attempts')).toContainText('7 / 10')
  await filter.selectOption('section:safe')
  await expect(page.locator('.exam-attempts > li')).toHaveCount(1)
  await filter.selectOption('all')

  // The drill-down opens that attempt's section breakdown and questions.
  const best = page.locator('.exam-attempts > li').filter({ hasText: '21 / 25' })
  await best.locator('summary').first().click()
  await expect(best).toContainText('Correct answers of the questions asked in each section')
  await expect(best.locator('.exam-questions > li')).toHaveCount(25)
  await expect(best.getByText('Correct answer', { exact: false }).first()).toBeVisible()
})

test('an attempt whose question was revised states the detail is unavailable', async ({ page }) => {
  await page.goto('/')
  const concept = pool[0]
  const id = 'revised-attempt'
  const at = Date.now() - 1000
  await seedProgress(page, {
    ...emptyProgress(),
    attempts: [{ conceptId: concept.id, revision: concept.revision + 1, kind: 'variant' as const, sessionId: id, mode: 'exam' as const, selected: 0, correct: true, at }],
    completed: [{ id, mode: 'exam' as const, at, score: 1, total: 1, scope: 'section' as const, section: concept.section, levelPolicy, sections: { [concept.section]: { correct: 1, total: 1 } } }],
  })
  await page.goto('/?seed=' + Date.now() + '#test')
  await page.locator('.exam-attempts summary').first().click()
  await expect(page.locator('.exam-questions')).toContainText('This question has since been revised, so its historical detail is not shown.')
})

test('a long attempt history renders completely', async ({ page }) => {
  await page.goto('/')
  const attempts: Progress['attempts'] = []
  const completed: Progress['completed'] = []
  for (let index = 0; index < 30; index++) {
    const concept = pool[index % pool.length]
    const id = 'long-' + index
    const at = Date.now() - (30 - index) * 60_000
    attempts.push({ conceptId: concept.id, revision: concept.revision, kind: 'variant', sessionId: id, mode: 'exam', selected: index % 2 ? 1 : 0, correct: index % 2 === 0, at })
    completed.push({ id, mode: 'exam', at, score: index % 2 ? 0 : 1, total: 1, scope: 'section', section: concept.section, levelPolicy, sections: { [concept.section]: { correct: index % 2 ? 0 : 1, total: 1 } } })
  }
  await seedProgress(page, { ...emptyProgress(), attempts, completed })
  await page.goto('/?seed=' + Date.now() + '#test')
  await expect(page.locator('.exam-attempts > li')).toHaveCount(30)
  await expect(page.locator('.exam-chart')).toHaveAttribute('aria-label', /Scores over time: 1\) 1\/1, 2\) 0\/1, 3\) 1\/1/)
  await expect(page.locator('.exam-chart')).toHaveAttribute('aria-label', /30\) 0\/1$/)
  // The thirtieth bar must sit inside the chart, not clip off the viewBox.
  const lastBar = await page.locator('.exam-chart rect').last().evaluate(rect => {
    if (!(rect instanceof SVGRectElement)) throw new Error('Expected the last chart bar to be an SVG rect')
    return {
      right: rect.x.baseVal.value + rect.width.baseVal.value,
      viewBox: rect.ownerSVGElement!.viewBox.baseVal.width,
    }
  })
  expect(lastBar.right).toBeLessThanOrEqual(lastBar.viewBox + 0.5)
})

test('exam history survives a backup and restore into a fresh browser', async ({ page, browser, baseURL }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => false }) })
  await page.goto('/')
  const full = finishedFullExam(24)
  await seedProgress(page, { ...emptyProgress(), attempts: full.attempts, completed: [full.completed] })
  await page.goto('/?seed=' + Date.now() + '#test')
  await page.getByRole('link', { name: 'Settings' }).click()
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Back Up Progress' }).click()
  const file = await downloading
  const path = await file.path()

  const other = await browser.newPage({ baseURL })
  try {
    await other.goto('/#settings')
    const buffer = await import('node:fs/promises').then(fs => fs.readFile(path))
    await other.getByLabel('Choose a backup file').setInputFiles({ name: 'progress.json', mimeType: 'application/json', buffer })
    await other.getByRole('button', { name: 'Restore saved progress' }).click()
    await expect(other.getByText('Progress restored from the saved backup.')).toBeVisible()
    await other.goto('/#test')
    await expect(other.getByRole('region', { name: 'Practice exam history' })).toBeVisible()
    await expect(other.locator('.exam-attempts summary').first()).toContainText('24 / 25')
    await expect(other.locator('.exam-attempts summary').first()).toContainText('Proficient')
    await other.locator('.exam-attempts summary').first().click()
    await expect(other.locator('.exam-attempts table tbody tr').first()).toBeVisible()
  } finally { await other.close() }
})
