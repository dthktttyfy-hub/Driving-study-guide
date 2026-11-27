import assert from 'node:assert/strict'
import test from 'node:test'
import { emptyProgress } from '../src/state/model.ts'
import { evaluateReadiness, examEvidence } from '../src/study/readiness.ts'
import { day } from '../src/study/review.ts'

const now = new Date(2026, 10, 24, 12).getTime()
const exam = (form, days, score) => ({ id: form + days, mode: 'exam', form, at: now - days * day, total: 25, score })

test('qualifying scores use different forms and dates and honor the cooldown', () => {
  assert.equal(examEvidence([exam('A', 2, 22), exam('B', 1, 23)], now), 2)
  assert.equal(examEvidence([exam('A', 2, 22), exam('B', 2, 23)], now), 1)
  assert.equal(examEvidence([exam('A', 2, 22), exam('B', 1, 21)], now), 1)
  assert.equal(examEvidence([exam('A', 6, 11), exam('A', 2, 22), exam('B', 1, 23)], now), 1)
  assert.equal(examEvidence([exam('A', 14, 22), exam('B', 15, 23)], now), 1)
})

test('readiness requires current concepts, distinct mastery, and delayed checks', () => {
  const sections = Array.from({ length: 10 }, (_, i) => ({ id: 's' + i, title: 'Section ' + i }))
  const concepts = sections.flatMap(({ id: section }) => ['a', 'b', 'c', 'd', 'e'].map(letter => ({ id: section + letter, section, revision: 1 })))
  const scored = (conceptId, mode, sessionId, at, correct) => ({ conceptId, revision: 1, kind: 'practice', mode, sessionId, at, correct, selected: correct ? 0 : 1 })
  const baseline = { id: 'baseline', mode: 'diagnostic', at: now - 4 * day, score: 5, total: 10 }
  const recall = { id: 'recall', mode: 'recall', at: now - 2 * day, score: 8, total: 10 }
  const firstIds = sections.map(section => section.id + 'a')
  const attempts = [...firstIds.map((id, i) => scored(id, 'diagnostic', baseline.id, baseline.at, i < 5)),
    ...firstIds.map((id, i) => scored(id, 'recall', recall.id, recall.at, i < 8)),
    ...concepts.map((concept, i) => scored(concept.id, 'quiz', 'quiz', now, i % 5 < 4))]
  const completed = [baseline, recall, exam('A', 2, 22), exam('B', 1, 22)]
  const progress = { ...emptyProgress(), attempts, completed }
  assert.equal(evaluateReadiness(progress, concepts, sections, now).ready, true)
  assert.equal(evaluateReadiness(progress, concepts.map(c => c.id === 's9a' ? { ...c, revision: 2 } : c), sections, now).ready, false)
  assert.equal(evaluateReadiness({ ...progress, completed: [baseline, { ...recall, at: baseline.at + 123 }, ...completed.slice(2)] }, concepts, sections, now).ready, false)
  assert.equal(evaluateReadiness({ ...progress, attempts: attempts.filter(a => a.conceptId !== 's3d') }, concepts, sections, now).ready, false)
})
