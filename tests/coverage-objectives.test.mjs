import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = name => JSON.parse(readFileSync(new URL('../src/curriculum/' + name, import.meta.url), 'utf8'))
const coverage = read('coverage.json')
const content = read('content.json')
const byId = new Map(content.concepts.map(concept => [concept.id, concept]))
const subsections = coverage.chapters.flatMap(chapter => chapter.subsections.map(subsection => ({ ...subsection, chapter: chapter.id })))

// The distinct objectives the v0.12.0 audit added (#142). A test that removes
// one of them under its otherwise well-covered heading fails here.
const required = {
  'financial-responsibility': 'points-thresholds',
  'alcohol-other-drugs-and-driving': 'implied-consent',
  'speed-management': 'flooded-road',
  'vehicle-malfunctions': 'engine-power-loss',
  'winter-driving-safety-tips': 'postpone-travel',
}

test('each audited distinct objective stays recorded under its printed heading', () => {
  for (const [subsectionId, conceptId] of Object.entries(required)) {
    const subsection = subsections.find(entry => entry.id === subsectionId)
    assert(subsection, subsectionId + ' is a printed subsection')
    assert(subsection.objectives.some(objective => objective.concept === conceptId), conceptId + ' is recorded in ' + subsectionId)
    assert(subsection.objectives.length > 1, subsectionId + ' has more than one objective, so a heading alone is not enough')
  }
})

test('each audited objective has a lesson, scored items, a page and a source', () => {
  for (const conceptId of Object.values(required)) {
    const concept = byId.get(conceptId)
    assert(concept, conceptId + ' exists')
    assert(concept.lesson.trim().length > 40, conceptId + ' lesson')
    assert(concept.practice.prompt.trim() && concept.practice.options.length === 3, conceptId + ' practice')
    assert(concept.variant && concept.variant.prompt.trim(), conceptId + ' scored variant')
    assert.match(concept.pages, /^\d+/, conceptId + ' cites a printed page')
  }
})

test('the recorded totals follow the dataset', () => {
  assert.equal(coverage.totals.concepts, content.concepts.length)
  assert.equal(coverage.totals.subsectionsMissing, 0)
  assert.equal(coverage.totals.subsectionsWithLesson + coverage.totals.subsectionsReference, coverage.totals.subsectionsTotal)
})
