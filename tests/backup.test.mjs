import assert from 'node:assert/strict'
import test from 'node:test'
import { decodeBackup, encodeBackup, restoreCompatible, restoreProgress, revisionOf } from '../src/state/backup.ts'
import { advance, emptyProgress, recordAnswer, setExamAnswer, submitExam } from '../src/state/model.ts'

const at = 1745500000000
const progress = {
  ...emptyProgress(),
  attempts: [{ at, conceptId: 'following', revision: 1, kind: 'practice', sessionId: 'run', mode: 'lesson', selected: 0, correct: true }],
  run: {
    id: 'run', title: 'Safe driving', mode: 'lesson', cursor: 0,
    items: [{ conceptId: 'following', revision: 1, kind: 'practice' }], answers: [0],
  },
}

test('backup preserves scored progress and the unfinished session', () => {
  const encoded = encodeBackup(progress, 1, at)
  assert.deepEqual(decodeBackup(encoded, 2), { savedAt: at, progress })
  assert.deepEqual(restoreCompatible(progress, () => 2), { pausedActivityUpdated: true, progress: { ...progress, run: null } })
})

test('a corrupt or newer backup is rejected before a restore', () => {
  assert.throws(() => decodeBackup('{bad', 1), /damaged/)
  assert.throws(() => decodeBackup(encodeBackup(progress, 2, at), 1), /compatible/)
  const invalid = { ...progress, run: { ...progress.run, cursor: 123 } }
  assert.throws(() => decodeBackup(encodeBackup(invalid, 1, at), 1), /damaged/)
  assert.throws(() => decodeBackup(encodeBackup({ ...progress, attempts: [{ ...progress.attempts[0], correct: false }] }, 1, at), 1), /damaged/)
})

function examHistory() {
  const items = Array.from({ length: 25 }, (_, index) => ({ conceptId: `historical-${index}`, revision: 3, kind: 'variant' }))
  return {
    ...emptyProgress(),
    attempts: items.map((item, index) => ({ ...item, sessionId: 'exam', mode: 'exam', selected: index < 22 ? 0 : 1, correct: index < 22, at })),
    completed: [{ id: 'exam', mode: 'exam', form: 'B', total: 25, score: 22, at }],
  }
}

function roundTrip(value) {
  return decodeBackup(encodeBackup(value, 1, at), 2).progress
}

test('submitted historical exams round-trip without requiring the current curriculum', () => {
  const history = examHistory()
  assert.deepEqual(roundTrip(history), history)
  assert.deepEqual(restoreCompatible(history, () => undefined).progress, history)
})

test('incomplete or contradictory submitted exam evidence is rejected', () => {
  const history = examHistory()
  const damaged = [
    { ...history, attempts: [] },
    { ...history, attempts: history.attempts.slice(1) },
    { ...history, attempts: [...history.attempts, history.attempts[0]] },
    { ...history, completed: [{ ...history.completed[0], score: 25 }] },
    { ...history, attempts: history.attempts.map((row, index) => index === 1 ? { ...row, conceptId: history.attempts[0].conceptId } : row) },
    { ...history, attempts: history.attempts.map(row => ({ ...row, mode: 'lesson' })) },
    { ...history, completed: [] },
    { ...history, completed: [{ ...history.completed[0], mode: 'game', form: undefined }] },
  ]
  for (const value of damaged) assert.throws(() => roundTrip(value), /inconsistent study history/)
})

test('paused exams keep editable answers separate from submitted evidence', () => {
  const history = examHistory()
  const run = { id: 'paused', mode: 'exam', form: 'A', title: 'Old exam', cursor: 12,
    items: history.attempts.map(({ conceptId, revision, kind }) => ({ conceptId, revision, kind })),
    answers: Array.from({ length: 25 }, (_, index) => index % 2 ? null : 2) }
  const paused = { ...history, run }
  assert.deepEqual(roundTrip(paused), paused)
  assert.throws(() => roundTrip({ ...paused, attempts: [...history.attempts, { ...history.attempts[0], sessionId: 'paused' }] }), /inconsistent/)
  assert.throws(() => roundTrip({ ...paused, run: { ...run, items: run.items.map((item, index) => index === 1 ? run.items[0] : item) } }), /inconsistent/)
  assert.throws(() => roundTrip({ ...paused, run: { ...run, id: 'exam' } }), /inconsistent/)
})

test('paused study answers must match their saved attempts', () => {
  assert.deepEqual(roundTrip(progress), progress)
  for (const value of [
    { ...progress, attempts: [] },
    { ...progress, attempts: [...progress.attempts, progress.attempts[0]] },
    { ...progress, run: { ...progress.run, answers: [1] } },
    { ...progress, attempts: [{ ...progress.attempts[0], kind: 'recall' }] },
    { ...progress, attempts: [{ ...progress.attempts[0], mode: 'quiz' }] },
  ]) assert.throws(() => roundTrip(value), /inconsistent/)
})

test('completed study scores agree with attempts and retries round-trip', () => {
  const first = { ...progress.attempts[0], mode: 'quiz', selected: 1, correct: false }
  const retry = { ...first, retry: true, kind: 'recall', selected: 0, correct: true }
  const history = { ...emptyProgress(), attempts: [first, retry], completed: [{ id: 'run', mode: 'quiz', score: 1, total: 2, at }] }
  assert.deepEqual(roundTrip(history), history)
  assert.deepEqual(roundTrip({ ...history, completed: [], run: { ...progress.run, mode: 'quiz', cursor: 1,
    items: [progress.run.items[0], { ...progress.run.items[0], retry: true, kind: 'recall' }], answers: [1, 0] } }).attempts, [first, retry])
  assert.throws(() => roundTrip({ ...history, completed: [{ ...history.completed[0], score: 2 }] }), /inconsistent/)
  assert.throws(() => roundTrip({ ...history, attempts: [first] }), /inconsistent/)
})

test('older visual games, answerless games and abandoned study runs remain compatible', () => {
  const abandoned = { ...progress.attempts[0], sessionId: 'abandoned' }
  const visual = { ...progress.attempts[0], sessionId: 'visual', mode: 'game' }
  const legacy = { ...emptyProgress(), attempts: [abandoned, visual], completed: [
    { id: 'visual', mode: 'game', total: 3, score: 2, at },
    { id: 'cards', mode: 'game', total: 6, score: 6, at },
    { id: 'memory', mode: 'game', total: 3, score: 3, at },
  ] }
  assert.deepEqual(roundTrip(legacy), legacy)
})


test('backups round-trip activities produced by the study state transitions', () => {
  let value = { ...emptyProgress(), run: { ...progress.run, mode: 'quiz', answers: [null] } }
  value = recordAnswer(value, 'run', 0, 1, at)
  assert.deepEqual(roundTrip(value), value)
  value = advance(value, 'run', 0, at)
  assert.deepEqual(roundTrip(value), value)
  value = recordAnswer(value, 'run', 1, 0, at)
  value = advance(value, 'run', 1, at)
  assert.deepEqual(roundTrip(value), value)
  const historical = examHistory()
  value = { ...value, run: { id: 'new-exam', mode: 'exam', form: 'C', title: 'Practice exam', cursor: 0,
    items: historical.attempts.map(({ conceptId, revision, kind }) => ({ conceptId, revision, kind })), answers: Array(25).fill(null) } }
  value = setExamAnswer(value, 'new-exam', 0, 0)
  assert.deepEqual(roundTrip(value), value)
  value = { ...value, run: { ...value.run, answers: Array(25).fill(0) } }
  value = submitExam(value, 'new-exam', at)
  assert.deepEqual(roundTrip(value), value)
})

test('a restore is refused when an existing saved record changed after the file was chosen', () => {
  const confirmed = { ...progress, rev: 3 }
  const newer = {
    ...confirmed,
    attempts: [...confirmed.attempts, { ...confirmed.attempts[0], sessionId: 'newer' }],
    rev: 4,
  }
  const untouched = structuredClone(newer)
  assert.throws(() => restoreProgress(newer, { progress: roundTrip(progress), confirmedRev: revisionOf(confirmed) }),
    /Progress changed while the file was open/)
  assert.deepEqual(newer, untouched, 'the refused write must leave the newer record untouched')
})

test('a restore is refused when an empty device gained progress after the file was chosen', () => {
  const empty = emptyProgress()
  const populated = { ...empty, attempts: [progress.attempts[0]], rev: 1 }
  const untouched = structuredClone(populated)
  assert.throws(() => restoreProgress(populated, { progress: roundTrip(progress), confirmedRev: revisionOf(empty) }),
    /Progress changed while the file was open/)
  assert.deepEqual(populated, untouched)
})

test('a restore proceeds when the confirmed record is unchanged', () => {
  const current = { ...progress, rev: 5 }
  const restored = restoreProgress(current, { progress: roundTrip(progress), confirmedRev: revisionOf(current) })
  assert.deepEqual(restored, { ...roundTrip(progress), rev: 6 })
  assert.deepEqual(roundTrip({ ...progress, rev: 9 }), { ...progress, rev: 9 }, 'an optional revision still round-trips')
})

test('cancelling before a file is confirmed performs no write', () => {
  const current = { ...progress, rev: 2 }
  assert.equal(restoreProgress(current, undefined), current)
})

test('an imported backup uses a device-local revision even when the file revision is stale or missing', () => {
  const local = { ...progress, rev: 12 }
  const importedContent = roundTrip(progress)
  for (const fileRev of [undefined, 1, 99]) {
    const file = fileRev === undefined ? importedContent : { ...importedContent, rev: fileRev }
    const imported = restoreProgress(local, { progress: file, confirmedRev: 12 })
    assert.equal(imported.rev, 13, `file revision ${String(fileRev)} must not be trusted`)
    assert.deepEqual({ ...imported, rev: undefined }, { ...importedContent, rev: undefined })

    // A later write advances the device-local revision. Even a file carrying a
    // very high stale revision cannot make the next comparison miss the change.
    const newer = { ...imported, rev: 14, completed: [...imported.completed, { id: 'later', mode: 'game', total: 1, score: 1, at }] }
    const untouched = structuredClone(newer)
    assert.throws(() => restoreProgress(newer, { progress: { ...importedContent, rev: 999 }, confirmedRev: 13 }),
      /Progress changed while the file was open/)
    assert.deepEqual(newer, untouched)
  }
})
