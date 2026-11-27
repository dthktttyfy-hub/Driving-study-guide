import assert from 'node:assert/strict'
import test from 'node:test'
import { learningRewards, studyStreak } from '../src/study/rewards.ts'
import { emptyProgress } from '../src/state/model.ts'

test('retries and repeated same-day answers do not inflate XP', () => {
  const start = new Date(2026, 1, 1, 12).getTime()
  const data = { ...emptyProgress(), attempts: [
    { at: start, conceptId: 'following', revision: 1, correct: false, kind: 'practice', mode: 'quiz' },
    { at: start + 1, conceptId: 'following', revision: 1, correct: true, kind: 'recall', mode: 'quiz', retry: true },
    { at: start + 2, conceptId: 'following', revision: 1, correct: true, kind: 'practice', mode: 'quiz' },
    { at: start + 3, conceptId: 'following', revision: 1, correct: true, kind: 'practice', mode: 'quiz' },
  ] }
  assert.equal(learningRewards(data).xp, 10)
  data.attempts.push({ at: start + 2 * 86400000, conceptId: 'following', revision: 1, correct: true, kind: 'recall', mode: 'review' })
  assert.equal(learningRewards(data).xp, 15)
})

test('streak counts unique local study dates and keeps yesterday alive', () => {
  const stamp = date => new Date(2026, 10, date, 12).getTime()
  assert.deepEqual(studyStreak([stamp(1), stamp(2), stamp(2), stamp(3)], stamp(4)), { current: 3, best: 3 })
  assert.deepEqual(studyStreak([stamp(1), stamp(2), stamp(3)], stamp(5)), { current: 0, best: 3 })
})
