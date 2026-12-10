import assert from 'node:assert/strict'
import test from 'node:test'
import { looksIntact } from '../src/state/integrity.ts'
import { emptyProgress } from '../src/state/model.ts'

const realRun = {
  id: 'run-1', mode: 'lesson', title: 'Rules of the Road', cursor: 1,
  items: [{ conceptId: 'stop-sign', revision: 1, kind: 'practice', phase: 'check' }],
  answers: [0, null],
}

test('the load-time guard accepts empty and realistic records', () => {
  assert.equal(looksIntact(emptyProgress()), true)
  assert.equal(looksIntact({ ...emptyProgress(), run: realRun }), true)
  assert.equal(looksIntact({ ...emptyProgress() }), true)
})

test('the load-time guard rejects malformed records', () => {
  assert.equal(looksIntact(undefined), false)
  assert.equal(looksIntact(null), false)
  assert.equal(looksIntact('oops'), false)
  assert.equal(looksIntact([1, 2]), false)
  assert.equal(looksIntact({ schema: 2, attempts: [], completed: [], run: null }), false)
  assert.equal(looksIntact({ schema: 1, attempts: 'oops', completed: [], run: null }), false)
  assert.equal(looksIntact({ schema: 1, attempts: [], completed: {}, run: null }), false)
  assert.equal(looksIntact({ schema: 1, attempts: [], completed: [], run: 'oops' }), false)
  assert.equal(looksIntact({ schema: 1, attempts: [], completed: [], run: { items: null, answers: [] } }), false)
  assert.equal(looksIntact({ schema: 1, attempts: [], completed: [], run: { items: [], answers: 'x' } }), false)
})
