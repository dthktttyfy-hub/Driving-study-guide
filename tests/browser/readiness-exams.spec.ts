import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { seedProgress as seed } from './progress-store'
import { emptyProgress, levelPolicy } from '../../src/state/model'

const curriculum = JSON.parse(readFileSync('src/curriculum/content.json', 'utf8')) as {
  sections: { id: string; title: string }[]
  concepts: { id: string; section: string; revision: number }[]
}

const day = 24 * 60 * 60 * 1000

/** Latest five distinct concepts per section; the first `correctCount` count as right. */
function sectionAttempts(section: string, correctCount: number, at: number) {
  return curriculum.concepts.filter(concept => concept.section === section).slice(0, 5).map((concept, index) => ({
    conceptId: concept.id, revision: concept.revision, kind: 'practice' as const, sessionId: 'seed-' + section,
    mode: 'lesson' as const, selected: index < correctCount ? 0 : 1, correct: index < correctCount, at: at - 1000 * index,
  }))
}

/** One concept per printed section for a baseline or delayed recall run. */
function runAttempts(sessionId: string, mode: 'diagnostic' | 'recall', at: number, correctCount: number) {
  return curriculum.sections.map((section, index) => {
    const concept = curriculum.concepts.find(entry => entry.section === section.id)!
    return {
      conceptId: concept.id, revision: concept.revision, kind: 'practice' as const, sessionId, mode,
      selected: index < correctCount ? 0 : 1, correct: index < correctCount, at: at - 1000 * index,
    }
  })
}

test('two passing full practice exams complete the readiness benchmark', async ({ page }) => {
  const now = Date.now()
  const attempts = [
    ...curriculum.sections.flatMap(section => sectionAttempts(section.id, 5, now)),
    ...runAttempts('baseline', 'diagnostic', now - 4 * day, 5),
    ...runAttempts('recall', 'recall', now - 2 * day, 8),
  ]
  const completed = [
    { id: 'baseline', mode: 'diagnostic' as const, at: now - 4 * day, total: 10, score: 5 },
    { id: 'recall', mode: 'recall' as const, at: now - 2 * day, total: 10, score: 8 },
    { id: 'full-a', mode: 'exam' as const, at: now - 2 * day, total: 25, score: 22, scope: 'full' as const, levelPolicy, sections: {} },
    { id: 'full-b', mode: 'exam' as const, at: now - day, total: 25, score: 23, scope: 'full' as const, levelPolicy, sections: {} },
  ]
  await page.goto('/')
  await seed(page, { ...emptyProgress(), attempts, completed })
  await page.goto('/?seed=' + Date.now() + '#progress')
  await expect(page.getByText('2/2 qualifying practice exams', { exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'You met the readiness benchmark' })).toBeVisible()
})
