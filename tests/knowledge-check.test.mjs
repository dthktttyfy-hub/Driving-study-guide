import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const check = JSON.parse(readFileSync(new URL('../src/curriculum/knowledge-check.json', import.meta.url), 'utf8'))
const content = JSON.parse(readFileSync(new URL('../src/curriculum/content.json', import.meta.url), 'utf8'))
const byId = new Map(content.concepts.map(concept => [concept.id, concept]))

test('all ten stored answers match the printed answer key', () => {
  const key = check.answerKey.split(';').map(part => part.trim())
  assert.equal(key.length, 10)
  key.forEach((part, index) => {
    const match = part.match(/^(\d+)\. ([abc])$/)
    assert(match, part)
    assert.equal(Number(match[1]), index + 1)
    assert.equal(['a', 'b', 'c'][check.questions[index].answer], match[2])
  })
})

test('every review question explains its answer from the manual', () => {
  for (const question of check.questions) {
    assert(question.explanation.trim().length > 80, 'question ' + question.n + ' explanation')
    assert(question.concepts.length && question.concepts.every(id => byId.has(id)), 'question ' + question.n + ' concepts')
  }
})

test('the visual question explanations give the distinguishing detail', () => {
  const q4 = check.questions[3]
  assert.match(q4.explanation, /divider that starts near the top/)
  assert.match(q4.explanation, /Divided Highway Ends.*divider near the bottom/)
  assert.match(q4.explanation, /Lane Ends.*right lane ends ahead/)
  assert.match(check.questions[4].explanation, /chevron/)
  const q10 = check.questions[9]
  assert.match(q10.explanation, /following another vehicle/)
  assert.match(q10.explanation, /fog, rain or snow/)
})

test('the two visual questions keep the manual crops in printed order', () => {
  assert.deepEqual(check.questions[3].optionFigures, ['review-divided-begins.png', 'review-divided-ends.png', 'review-road-narrows.png'])
  assert.equal(check.questions[4].figure.file, 'review-chevron.png')
  assert.match(check.questions[4].figure.alt, /black chevron/)
})
