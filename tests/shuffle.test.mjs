import assert from 'node:assert/strict'
import test from 'node:test'
import { shuffled } from '../src/study/shuffle.ts'

test('seeded layouts reproduce saved attempts without changing their source values', () => {
  const source = Object.freeze(['a', 'b', 'c', 'd', 'e', 'f'])
  const first = shuffled(source, 'attempt-a:memory')
  assert.deepEqual(shuffled(source, 'attempt-a:memory'), first)
  assert.deepEqual([...first].sort(), [...source])
  assert.deepEqual(source, ['a', 'b', 'c', 'd', 'e', 'f'])
  assert.deepEqual(shuffled([], 'empty'), [])
  assert.deepEqual(shuffled(['only'], 'single'), ['only'])
})

test('new attempts vary all answer positions and retain matching identities', () => {
  const choices = new Set()
  const boards = new Set()
  const pairs = [{ id: 'a', answer: 'A' }, { id: 'b', answer: 'B' }, { id: 'c', answer: 'C' }]
  for (let index = 0; index < 100; index++) {
    const seed = 'attempt-' + index
    const order = shuffled([0, 1, 2], seed + ':choices:0')
    choices.add(order.join(','))
    assert.equal(order.filter(value => value === 0).length, 1)
    const matches = shuffled(pairs, seed + ':matches')
    boards.add(matches.map(pair => pair.id).join(','))
    for (const pair of matches) assert.strictEqual(pair, pairs.find(source => source.id === pair.id))
  }
  assert.equal(choices.size, 6)
  assert.equal(boards.size, 6)
})
