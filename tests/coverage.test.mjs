import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = name => JSON.parse(readFileSync(new URL('../src/curriculum/' + name, import.meta.url), 'utf8'))
const coverage = read('coverage.json')
const content = read('content.json')
const outline = read('outline.json')
const figures = read('manual-figures.json')

const subsections = coverage.chapters.flatMap(chapter => chapter.subsections.map(subsection => ({ ...subsection, chapter: chapter.id })))
const objectives = subsections.flatMap(subsection => subsection.objectives)

test('the inventory has one objective for every concept and no double counting', () => {
  const covered = objectives.filter(objective => objective.status === 'covered').map(objective => objective.concept)
  assert.equal(new Set(covered).size, covered.length, 'no concept is recorded twice')
  assert.deepEqual([...covered].sort(), content.concepts.map(concept => concept.id).sort())
  assert.equal(objectives.length, content.concepts.length + objectives.filter(objective => objective.status !== 'covered').length)
})

test('the inventory covers every printed subsection in printed order', () => {
  const printed = outline.chapters.flatMap(chapter => chapter.subsections.map(subsection => subsection.id))
  assert.deepEqual(subsections.map(subsection => subsection.id), printed)
  assert.equal(coverage.totals.subsectionsMissing, 0)
  assert.equal(coverage.totals.subsectionsWithLesson + coverage.totals.subsectionsReference, printed.length)
})

test('coverage status follows the data rather than the labels', () => {
  const bySubsection = new Map()
  for (const concept of content.concepts) bySubsection.set(concept.subsection, (bySubsection.get(concept.subsection) ?? 0) + 1)
  for (const subsection of subsections) {
    const count = bySubsection.get(subsection.id) ?? 0
    const expected = count > 0 ? 'covered' : (outline.chapters.flatMap(c => c.subsections).find(s => s.id === subsection.id)?.reference ? 'reference' : 'missing')
    assert.equal(subsection.status, expected, subsection.id + ' status follows the concept count')
    assert.equal(subsection.objectives.filter(objective => objective.status === 'covered').length, count, subsection.id + ' objective count')
  }
})

test('a reference objective states why and where the learner reads it', () => {
  for (const objective of objectives.filter(entry => entry.status === 'reference')) {
    assert(objective.rationale.trim(), objective.id + ' rationale')
    assert.equal(objective.concept, null)
    const page = Number(String(objective.page).split(/[-,]/)[0])
    assert(page >= 2 && page <= 68, objective.id + ' printable destination')
    assert(objective.practice.includes('manual'), objective.id + ' learner destination')
  }
})

test('the manual review on p. 68 is taught and practised for every question', () => {
  const covered = new Set(objectives.filter(objective => objective.status === 'covered').map(objective => objective.concept))
  assert.equal(coverage.review.questions.length, 10)
  for (const entry of coverage.review.questions) {
    assert(covered.has(entry.concept), 'review question ' + entry.question + ' is covered')
    assert(entry.practice.includes('p. 68'))
  }
})

test('the report can show the baseline and the added coverage', () => {
  assert.equal(coverage.baseline.concepts, 117)
  assert.equal(coverage.baseline.subsectionsWithLesson, 54)
  assert.equal(coverage.totals.concepts, content.concepts.length)
  assert(coverage.totals.subsectionsWithLesson > coverage.baseline.subsectionsWithLesson)
  assert.equal(coverage.totals.figures, Object.keys(figures).length)
})
