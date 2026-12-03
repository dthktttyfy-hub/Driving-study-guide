import assert from 'node:assert/strict'
import test from 'node:test'
import { decodeBackup, encodeBackup } from '../src/state/backup.ts'
import { advance, advanceTeaching, emptyProgress, recordAnswer } from '../src/state/model.ts'

test('grouped lessons can be restored at every teaching and scoring checkpoint', () => {
  const concepts = ['following', 'fog', 'abs']
  const items = ['teach', 'check'].flatMap(phase => concepts.map(conceptId => ({ conceptId, phase, kind: 'practice', revision: 1 })))
  const at = 1745500000000
  let state = { ...emptyProgress(), run: { id: 'group', mode: 'lesson', title: 'Lesson', items, cursor: 0, answers: items.map(() => null) } }
  function restore() {
    const saved = decodeBackup(encodeBackup(state, 1, at), 1).progress
    assert.deepEqual(saved, state)
    state = saved
  }
  for (let cursor = 0; cursor < items.length; cursor++) {
    restore()
    assert.equal(state.run.cursor, cursor)
    if (items[cursor].phase === 'teach') {
      state = advanceTeaching(state, 'group', cursor, at)
      assert.equal(state.attempts.length, 0)
    } else {
      state = recordAnswer(state, 'group', cursor, cursor === 3 ? 1 : 0, at)
      restore()
      state = advance(state, 'group', cursor, at)
    }
  }
  restore()
  assert.equal(state.run, null)
  assert.equal(state.attempts.length, 3)
  assert.deepEqual(state.completed, [{ id: 'group', mode: 'lesson', at, score: 2, total: 3 }])
})
