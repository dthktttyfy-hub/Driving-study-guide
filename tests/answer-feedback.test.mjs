import assert from 'node:assert/strict'
import test from 'node:test'
import { answerHighlight, answerOutcome } from '../src/study/answer-feedback.ts'

test('answer feedback does not reveal an outcome before an answer', () => {
  assert.equal(answerOutcome(null), null)
  assert.equal(answerHighlight(null, 0), '')
})

test('a miss highlights the wrong selection separately from the correct answer', () => {
  assert.equal(answerOutcome(2), 'incorrect')
  assert.equal(answerHighlight(2, 2), 'incorrect-choice')
  assert.equal(answerHighlight(2, 0), 'correct')
  assert.equal(answerHighlight(2, 1), '')
  assert.equal(answerOutcome(0), 'correct')
  assert.equal(answerHighlight(0, 0), 'correct')
})
