import assert from 'node:assert/strict'
import test from 'node:test'
import { changeActivity, completeActivity, newActivity, saveActivity } from '../src/state/activity.ts'
import { decodeBackup, encodeBackup, restoreCompatible } from '../src/state/backup.ts'
import { emptyProgress } from '../src/state/model.ts'

const items = [{ conceptId: 'following', revision: 1, kind: 'practice' }, { conceptId: 'fog', revision: 1, kind: 'practice' }]
const keys = { challenge: 'challenge:Intersection decisions', matching: 'matching:Match the road signs', memory: 'memory', flashcards: 'flashcards' }
const roundTrip = progress => decodeBackup(encodeBackup(progress, 1, 1745500000000), 1).progress

test('each saved activity keeps its position and layout seed through backup', () => {
  for (const kind of ['challenge', 'matching', 'memory', 'flashcards']) {
    const activity = newActivity(kind, items, 2)
    const progress = saveActivity(emptyProgress(), keys[kind], activity)
    assert.deepEqual(roundTrip(progress), progress)
    assert.deepEqual(restoreCompatible(progress, () => 1).progress, progress)
    const migrated = restoreCompatible(progress, () => 2)
    assert.equal(migrated.pausedActivityUpdated, true)
    assert.deepEqual(migrated.progress.activities, {})
  }
  assert.deepEqual(roundTrip(emptyProgress()), emptyProgress())
})

test('activity transactions reject stale versions and replaced attempts', () => {
  const activity = newActivity('flashcards', items, 2)
  const initial = saveActivity(emptyProgress(), 'flashcards', activity)
  const next = changeActivity(initial, 'flashcards', activity, (current, progress) => saveActivity(progress, 'flashcards', { ...current, flipped: true }))
  assert.equal(next.activities.flashcards.version, 1)
  assert.throws(() => changeActivity(next, 'flashcards', activity, progress => progress), /changed in another tab/)
  const replacement = saveActivity(initial, 'flashcards', newActivity('flashcards', items, 2))
  assert.throws(() => changeActivity(replacement, 'flashcards', activity, progress => progress), /changed in another tab/)
})

test('completing, replaying and backing up an activity never duplicates a completion', () => {
  const activity = { ...newActivity('flashcards', items, 2), index: 2, score: 2 }
  const progress = completeActivity(emptyProgress(), 'flashcards', activity, 1745500000000)
  const repeated = completeActivity(progress, 'flashcards', activity, 1745500000001)
  assert.equal(repeated.completed.length, 1)
  assert.deepEqual(roundTrip(repeated), repeated)
  const replay = saveActivity(repeated, 'flashcards', newActivity('flashcards', items, 2))
  assert.deepEqual(roundTrip(replay), replay)
})

test('malformed checkpoints and conflicting challenge evidence are rejected', () => {
  const activity = newActivity('challenge', items, 2)
  const initial = saveActivity(emptyProgress(), keys.challenge, activity)
  for (const patch of [{ index: 3 }, { matched: ['unknown'] }, { revealed: [0, 0] }, { index: 2, answer: 0 }, { items: [items[0], items[0]] }, { index: 1 }]) {
    assert.throws(() => roundTrip(saveActivity(initial, keys.challenge, { ...activity, ...patch })), /damaged|inconsistent/)
  }
  const answered = { ...activity, answer: 0, score: 1 }
  const saved = saveActivity({ ...initial, attempts: [{ ...items[0], sessionId: activity.id, mode: 'game', selected: 0, correct: true, at: 1745500000000 }] }, keys.challenge, answered)
  assert.deepEqual(roundTrip(saved), saved)
  assert.throws(() => roundTrip(saveActivity(saved, keys.challenge, { ...answered, answer: 1 })), /damaged|inconsistent/)
})
