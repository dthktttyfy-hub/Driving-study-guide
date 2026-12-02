import assert from 'node:assert/strict'
import test from 'node:test'
import { shouldAnimateFlip } from '../src/features/flashcards-motion.ts'

test('only learner-initiated reveals with motion allowed animate the flip', () => {
  assert.equal(shouldAnimateFlip({ resumed: false, reduceMotion: false }), true)
  assert.equal(shouldAnimateFlip({ resumed: true, reduceMotion: false }), false)
  assert.equal(shouldAnimateFlip({ resumed: false, reduceMotion: true }), false)
  assert.equal(shouldAnimateFlip({ resumed: true, reduceMotion: true }), false)
})