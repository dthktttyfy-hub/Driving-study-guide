import assert from 'node:assert/strict'
import test from 'node:test'
import { groupSizes, lessonGroups, phaseInfo, runBlocks } from '../src/study/grouping.ts'

test('groups never leave a one or two concept check behind', () => {
  assert.deepEqual(groupSizes(0), [])
  assert.deepEqual(groupSizes(1), [1])
  assert.deepEqual(groupSizes(2), [2])
  assert.deepEqual(groupSizes(3), [3])
  assert.deepEqual(groupSizes(4), [4])
  assert.deepEqual(groupSizes(5), [5])
  assert.deepEqual(groupSizes(6), [3, 3])
  assert.deepEqual(groupSizes(7), [4, 3])
  assert.deepEqual(groupSizes(8), [4, 4])
  assert.deepEqual(groupSizes(9), [3, 3, 3])
  assert.deepEqual(groupSizes(10), [4, 3, 3])
  assert.deepEqual(groupSizes(11), [4, 4, 3])
  assert.deepEqual(groupSizes(12), [3, 3, 3, 3])
  for (const total of [3, 13, 24, 61]) {
    const sizes = groupSizes(total)
    assert.equal(sizes.reduce((sum, size) => sum + size, 0), total)
    assert(sizes.every(size => size >= 3), 'every group teaches three concepts: ' + sizes)
    assert(Math.max(...sizes) - Math.min(...sizes) <= 1, 'groups are balanced: ' + sizes)
  }
})

test('a short lesson is topped up from related concepts instead of checking one card', () => {
  const concept = id => ({ id })
  const pool = ['a', 'b', 'c', 'd', 'e'].map(concept)
  const group = lessonGroups([concept('a')], pool)[0]
  assert.deepEqual(group.map(entry => entry.id), ['a', 'b', 'c'])
  const two = lessonGroups([concept('d'), concept('e')], pool)[0]
  assert.deepEqual(two.map(entry => entry.id), ['d', 'e', 'a'])
  // A full lesson is left alone.
  const full = lessonGroups(pool.slice(0, 4), pool)[0]
  assert.deepEqual(full.map(entry => entry.id), ['a', 'b', 'c', 'd'])
  // No duplicate teaching when the pool is the same set.
  const exact = lessonGroups([concept('a'), concept('b')], [concept('a'), concept('b')])[0]
  assert.deepEqual(exact.map(entry => entry.id), ['a', 'b'])
})

test('run blocks keep teaching before each group check, and survive a legacy run', () => {
  const items = [
    { phase: 'teach' }, { phase: 'teach' }, { phase: 'teach' },
    { phase: 'check' }, { phase: 'check' }, { phase: 'check' },
    { phase: 'teach' }, { phase: 'teach' }, { phase: 'teach' },
    { phase: 'check' }, { phase: 'check' }, { phase: 'check' },
  ]
  const blocks = runBlocks(items)
  assert.equal(blocks.length, 2)
  assert.equal(blocks[0].teaches.length, 3)
  assert.equal(blocks[0].checks.length, 3)

  const legacy = runBlocks([{}, {}, {}])
  assert.equal(legacy.length, 3, 'a run saved before grouping keeps one check per card')
  assert.equal(phaseInfo([{}, {}, {}], 1), undefined, 'saved lessons and independent practice use their original flow')
})

test('the learner sees the teaching sequence and when the check begins', () => {
  const items = [
    { phase: 'teach' }, { phase: 'teach' }, { phase: 'teach' },
    { phase: 'check' }, { phase: 'check' }, { phase: 'check' },
  ]
  assert.deepEqual(phaseInfo(items, 0), { phase: 'teach', group: 0, groups: 1, position: 1, length: 3, checkNext: false })
  assert.deepEqual(phaseInfo(items, 2), { phase: 'teach', group: 0, groups: 1, position: 3, length: 3, checkNext: true })
  assert.deepEqual(phaseInfo(items, 3), { phase: 'check', group: 0, groups: 1, position: 1, length: 3, checkNext: false })
  assert.deepEqual(phaseInfo(items, 5), { phase: 'check', group: 0, groups: 1, position: 3, length: 3, checkNext: false })
  assert.equal(phaseInfo(items, 9), undefined)
})
