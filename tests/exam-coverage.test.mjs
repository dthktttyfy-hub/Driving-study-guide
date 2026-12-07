import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { displayOptions, resolveItem } from '../src/curriculum/resolve.ts'

const content = JSON.parse(readFileSync(new URL('../src/curriculum/content.json', import.meta.url), 'utf8'))
const check = JSON.parse(readFileSync(new URL('../src/curriculum/knowledge-check.json', import.meta.url), 'utf8'))
const byId = new Map(content.concepts.map(concept => [concept.id, concept]))
const sections = content.sections.map(section => section.id)

// The expected keyed answer and printed teaching page for every p. 68 objective,
// derived from the printed review and the manual independently of the forms.
const objectives = {
  alcohol: { page: '20', key: 'Choose a sober ride' },
  'center-lines': { page: '36', key: 'Yes, when it is safe and the way is clear' },
  'equal-arrival': { page: '31', key: 'The car on your right' },
  'divided-highway-begins': { page: '33', key: 'A divided highway begins' },
  'sharp-curve-sign': { page: '33', key: 'A sharp curve' },
  'regulatory-signs': { page: '35', key: 'A regulatory sign' },
  'midblock-pedestrian': { page: '61', key: 'Stop and let the person cross safely' },
  motorcycle: { page: '62', key: 'Give it space and treat the whole lane as occupied' },
  bicycle: { page: '61-62', key: 'Wait until you can pass with adequate space' },
  'night-beams': { page: '54-55,66', key: 'Low beams' },
}

test('every printed review objective is exercised by an exam form', () => {
  for (const [index, question] of check.questions.entries()) {
    const conceptId = question.concepts[0]
    const form = Object.entries(content.forms).find(([, ids]) => ids.includes(conceptId))
    assert(form, 'question ' + (index + 1) + ' (' + conceptId + ') appears in a form')
    assert(objectives[conceptId], 'question ' + (index + 1) + ' has an expected key')
  }
})

test('each mapped objective keeps its manual page and expected keyed variant', () => {
  for (const [id, expected] of Object.entries(objectives)) {
    const concept = byId.get(id)
    assert.equal(concept.pages, expected.page, id + ' printed page')
    const variant = resolveItem(concept, {}, 'variant')
    assert.equal(variant.options[0], expected.key, id + ' keyed variant')
    assert.equal(new Set(variant.options).size, 3, id + ' distinct options')
  }
})

test('the forms stay three distinct 25-item sets with chapter balance', () => {
  const seen = new Set()
  for (const [form, ids] of Object.entries(content.forms)) {
    assert.equal(ids.length, 25, form + ' length')
    assert.equal(new Set(ids).size, 25, form + ' uniqueness')
    for (const id of ids) {
      assert(!seen.has(id), id + ' appears in one form only')
      seen.add(id)
      assert(byId.get(id)?.variant, id + ' has a variant')
    }
    const covered = new Set(ids.map(id => byId.get(id).section))
    assert.deepEqual([...covered].sort(), [...sections].sort(), form + ' covers every section')
    for (const section of sections) {
      const count = ids.filter(id => byId.get(id).section === section).length
      assert(count >= 2, form + ' ' + section + ' balance')
    }
  }
  assert.equal(seen.size, 75)
})

test('no exam stem or figure label reveals its keyed answer', () => {
  for (const ids of Object.values(content.forms)) {
    for (const id of ids) {
      const concept = byId.get(id)
      const variant = resolveItem(concept, {}, 'variant')
      const figures = JSON.parse(readFileSync(new URL('../src/curriculum/manual-figures.json', import.meta.url), 'utf8'))
      const label = figures[id]?.alt ?? ''
      assert(!variant.prompt.includes(variant.options[0]), id + ' prompt hides the key')
      assert(!label.includes(variant.options[0]), id + ' figure label hides the key')
      for (const seed of ['exam-seed-1', 'exam-seed-2']) {
        const shown = displayOptions(concept, {}, 'variant', seed)
        assert.equal(shown.find(option => option.text === variant.options[0])?.index, 0, id + ' keyed option grades correctly after shuffle')
      }
    }
  }
})
