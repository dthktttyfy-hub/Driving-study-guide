import assert from 'node:assert/strict'
import test from 'node:test'
import { day, scheduleReview } from '../src/study/review.ts'
import { advance, emptyProgress, recordAnswer } from '../src/state/model.ts'

test('spaces correct reviews and ignores early successes and retries', () => {
  const a = (at, correct = true, retry = false) => ({ at, correct, retry, mode: 'quiz' })
  const start = 100
  const first = a(start)
  const one = a(start + day)
  const three = a(start + 4 * day)
  assert.deepEqual(scheduleReview([first, a(start + 1)]), { due: start + day, step: 0, missed: false })
  assert.deepEqual(scheduleReview([first, one, three]), { due: start + 11 * day, step: 2, missed: false })
  assert.deepEqual(scheduleReview([first, one, a(start + 4 * day, false), a(start + 4 * day + 1, true, true)]), { due: start + 4 * day, step: -1, missed: true })
})

test('adds one alternate question after a miss and tracks its retry status', () => {
  const initial = { ...emptyProgress(), run: { id: 'a', title: 'Quiz', mode: 'quiz', cursor: 0, items: [{ conceptId: 'stairs', kind: 'practice', revision: 1 }], answers: [null] } }
  let progress = advance(recordAnswer(initial, 'a', 0, 1, 1), 'a', 0, 2)
  assert.deepEqual(progress.run.items[1], { conceptId: 'stairs', kind: 'recall', revision: 1, retry: true })
  progress = advance(recordAnswer(progress, 'a', 1, 0, 3), 'a', 1, 4)
  assert.equal(progress.run, null)
  assert.equal(progress.attempts[1].retry, true)
})
