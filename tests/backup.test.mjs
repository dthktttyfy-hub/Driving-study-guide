import assert from 'node:assert/strict'
import test from 'node:test'
import { decodeBackup, encodeBackup, restoreCompatible } from '../src/state/backup.ts'
import { emptyProgress } from '../src/state/model.ts'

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
