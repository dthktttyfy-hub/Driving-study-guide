import assert from 'node:assert/strict'
import test from 'node:test'
import { learningRewards, studyStreak } from '../src/study/rewards.ts'
import { emptyProgress, levelPolicy } from '../src/state/model.ts'

const at = (year, month, date) => new Date(year, month - 1, date, 12).getTime()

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

test('repeated and out-of-order dates keep the current streak intact', () => {
  const dates = [at(2026, 11, 10), at(2026, 11, 8), at(2026, 11, 9), at(2026, 11, 10), at(2026, 11, 8)]
  assert.deepEqual(studyStreak(dates, at(2026, 11, 10)), { current: 3, best: 3 })
})

test('the longest run wins regardless of input order', () => {
  const longest = [1, 2, 3, 4, 5].map(date => at(2026, 11, date))
  const newest = [20, 21].map(date => at(2026, 11, date))
  assert.deepEqual(studyStreak([...newest, ...longest], at(2026, 11, 21)), { current: 2, best: 5 })
  assert.deepEqual(studyStreak([...longest, ...newest].reverse(), at(2026, 11, 21)), { current: 2, best: 5 })
})

test('yesterday keeps a streak alive and two missing days reset it', () => {
  const dates = [at(2026, 11, 1), at(2026, 11, 2), at(2026, 11, 3)]
  assert.deepEqual(studyStreak(dates, at(2026, 11, 4)), { current: 3, best: 3 })
  assert.deepEqual(studyStreak(dates, at(2026, 11, 5)), { current: 0, best: 3 })
})

test('leap day joins the run across February', () => {
  const dates = [at(2028, 2, 28), at(2028, 2, 29), at(2028, 3, 1)]
  assert.deepEqual(studyStreak(dates, at(2028, 3, 1)), { current: 3, best: 3 })
})

test('daylight-saving transitions count every local calendar day once', () => {
  const spring = [at(2026, 3, 7), at(2026, 3, 8), at(2026, 3, 9)]
  assert.deepEqual(studyStreak(spring, at(2026, 3, 9)), { current: 3, best: 3 })
  const fall = [at(2026, 10, 31), at(2026, 11, 1), at(2026, 11, 2)]
  assert.deepEqual(studyStreak(fall, at(2026, 11, 2)), { current: 3, best: 3 })
})

test('an empty set has no streak', () => {
  assert.deepEqual(studyStreak([], at(2026, 11, 1)), { current: 0, best: 0 })
})

test('a large consecutive set counts every day exactly once', () => {
  const start = new Date(2020, 0, 1, 12)
  const dates = Array.from({ length: 4000 }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    return date.getTime()
  })
  assert.deepEqual(studyStreak(dates, dates.at(-1)), { current: 4000, best: 4000 })
})

test('the practice podium badge and readiness share the same qualifying exam', () => {
  const podium = progress => learningRewards(progress).badges.find(badge => badge.title === 'Practice podium').earned
  const completion = (overrides = {}) => ({ id: 'podium', mode: 'exam', at: at(2026, 11, 24), score: 22, total: 25, levelPolicy, ...overrides })
  assert.equal(podium({ ...emptyProgress(), completed: [{ ...completion(), scope: 'full' }] }), true)
  assert.equal(podium({ ...emptyProgress(), completed: [{ ...completion(), scope: 'full', score: 21 }] }), false)
  assert.equal(podium({ ...emptyProgress(), completed: [{ ...completion(), form: 'A' }] }), true)
  assert.equal(podium({ ...emptyProgress(), completed: [{ ...completion(), form: 'A', score: 21 }] }), false)
  assert.equal(podium({ ...emptyProgress(), completed: [{ ...completion(), scope: 'section', section: 'rules', total: 10, score: 10 }] }), false)
})
