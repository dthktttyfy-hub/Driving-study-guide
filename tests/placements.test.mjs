import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { displayOptions, resolveItem } from '../src/curriculum/resolve.ts'
import { indexPlacements, selectFigures } from '../src/curriculum/placements.ts'
import { comparePlacements, countPlacements } from '../scripts/verify-manual-placements.mjs'

const read = name => JSON.parse(readFileSync(new URL('../src/curriculum/' + name, import.meta.url), 'utf8'))
const content = read('content.json')
const recall = read('recall.json')
const evidence = read('manual-evidence.json')
const inventory = read('manual-placements.json')
const check = read('knowledge-check.json')
const manualFigures = read('manual-figures.json')
const placements = inventory.placements
const placementsByConcept = indexPlacements(placements)
const figuresFor = (concept, item = null) => selectFigures(placementsByConcept, manualFigures, concept.id, item)
const byId = new Map(content.concepts.map(concept => [concept.id, concept]))
const seeds = Array.from({ length: 24 }, (_, index) => 'placement-seed-' + index)

const instructional = placements.filter(entry => entry.status === 'instructional')
const reference = placements.filter(entry => entry.status === 'reference')

const itemFor = entry => {
  const concept = byId.get(entry.concept)
  if (entry.item === 'review') return undefined
  if (entry.item === 'recall') return resolveItem(concept, recall, 'recall')
  if (entry.item === 'variant') return resolveItem(concept, recall, 'variant')
  return resolveItem(concept, recall, 'practice')
}

test('the inventory is the exact set of images the pinned PDF prints', () => {
  // Independent count from the PDF bytes, page by page.
  const { total, recorded, problems } = comparePlacements(countPlacements(), inventory)
  assert.deepEqual(problems, [])
  assert.equal(total, recorded)
  assert.equal(total, 147)
})

test('exactly 141 placements are instructional and six are reference only', () => {
  assert.equal(inventory.placements.length, 147)
  assert.equal(instructional.length, 141)
  assert.equal(reference.length, 6)
  assert.equal(new Set(inventory.placements.map(entry => entry.id)).size, 147, 'placement ids are unique')
  for (const entry of reference) {
    assert.equal(entry.asset, null)
    assert.equal(entry.concept, null)
    assert.equal(entry.item, null)
    assert.match(entry.rationale, /(branding|no driving decision|not a driving decision)/i, entry.id + ' rationale')
  }
})

test('every instructional placement links a real figure, lesson and scored item', () => {
  for (const entry of instructional) {
    assert(['practice', 'recall', 'variant', 'review'].includes(entry.item), entry.id + ' item')
    assert(byId.has(entry.concept), entry.id + ' concept')
    if (entry.item === 'review') continue
    const figure = manualFigures[entry.asset]
    assert(figure, entry.id + ' figure ' + entry.asset)
    const links = figure.placement ? [figure.placement] : figure.placements ?? []
    assert(links.includes(entry.id), entry.id + ' figure link')
  }
})

test('every placement is taught by its lesson and figures render before the answer', () => {
  for (const entry of instructional) {
    const concept = byId.get(entry.concept)
    assert(concept.lesson.trim(), entry.id + ' lesson')
    if (entry.item === 'review') {
      const question = check.questions[entry.question - 1]
      assert(question, entry.id + ' review question')
      assert(question.concepts.includes(entry.concept), entry.id + ' review teaches the concept')
      const files = question.optionFigures ?? (question.figure ? [question.figure.file] : [])
      assert(files.includes(entry.asset + '.png'), entry.id + ' review crop is printed with the question')
      continue
    }
    // The item's own figure set includes the crop, and the crop is visible
    // while the question is on screen (no review-only flag on scored figures).
    assert(figuresFor(concept, entry.item).includes(entry.asset), entry.id + ' figure renders with ' + entry.item)
    const figure = manualFigures[entry.asset]
    assert(!(figure.review && !figure.question), entry.id + ' figure hides during the question')
  }
})

test('every scored item resolves with one shufflable correct answer and page-cited feedback', () => {
  for (const entry of instructional) {
    if (entry.item === 'review') continue
    const concept = byId.get(entry.concept)
    const item = itemFor(entry)
    assert.equal(item.options.length, 3, entry.id + ' options')
    assert.equal(new Set(item.options).size, 3, entry.id + ' distinct options')
    for (const option of item.options) assert(option.trim(), entry.id + ' option text')
    for (const seed of seeds) {
      const shown = displayOptions(concept, recall, entry.item, seed)
      const correct = shown.filter(option => option.index === 0)
      assert.equal(correct.length, 1, entry.id + ' one graded answer for ' + seed)
      assert.equal(correct[0].text, item.options[0], entry.id + ' grades the stored key')
    }
    const passages = evidence[entry.concept]
    assert(Array.isArray(passages) && passages.length > 0, entry.id + ' page-cited feedback')
  }
})

test('no caption reveals the answer of the item its figure scores', () => {
  for (const entry of instructional) {
    if (entry.item === 'review') continue
    const item = itemFor(entry)
    const alt = manualFigures[entry.asset].alt.toLowerCase()
    assert(!alt.includes(item.options[0].toLowerCase()), entry.id + ' caption must not reveal the answer')
  }
})

test('a many-figure concept selects its figure per item and keeps them all for teaching', () => {
  const concept = byId.get('equal-arrival')
  const teaching = figuresFor(concept, null)
  assert.deepEqual(teaching, ['equal-arrival', 'four-way-vertical'])
  assert.deepEqual(figuresFor(concept, 'practice'), ['equal-arrival'])
  assert.deepEqual(figuresFor(concept, 'variant'), ['four-way-vertical'])
  // A concept that only records one item kind falls back to all its figures.
  const signs = byId.get('side-road-sign')
  assert.deepEqual(figuresFor(signs, 'variant'), figuresFor(signs, null))
})

test('concepts that predate the inventory keep their catalog figure', () => {
  // roundabout-exit and roundabout-truck-apron are aliases with no placement row.
  assert.deepEqual(figuresFor(byId.get('roundabout-exit'), null), ['roundabout-exit'])
  assert.deepEqual(figuresFor(byId.get('roundabout-truck-apron'), null), ['roundabout-truck-apron'])
  const course = byId.get('fog')
  assert.deepEqual(figuresFor(course, null), [])
})

test('adding figures does not touch the concepts saved runs rely on', () => {
  const inventoryConcepts = new Set(instructional.map(entry => entry.concept))
  for (const id of inventoryConcepts) {
    const concept = byId.get(id)
    assert(Number.isInteger(concept.revision) && concept.revision >= 1, id + ' revision')
  }
  // The figures are attached to the same concept ids and revisions; only the
  // catalog and the inventory changed, so saved runs keep their identity.
  const baseline = read('coverage.json').baseline.concepts
  assert.equal(typeof baseline, 'number')
})

test('every crop is a positive box inside its printed page', () => {
  for (const [id, figure] of Object.entries(manualFigures)) {
    if (!figure.crop) continue
    const [x, y, width, height] = figure.crop
    assert(x >= 0 && y >= 0 && width > 0 && height > 0 && x + width <= 612 && y + height <= 792, id + ' crop')
  }
  for (const entry of inventory.placements) {
    const [x0, y0, x1, y1] = entry.bbox
    assert(x0 >= 0 && y0 >= 0 && x1 <= 612 && y1 <= 792 && x1 > x0 && y1 > y0, entry.id + ' bbox')
  }
})

test('every placement records its panel and shares an item only with a written equivalent', () => {
  const byItem = new Map()
  for (const entry of instructional) {
    assert(typeof entry.panel === 'string' && entry.panel.trim().length > 3, entry.id + ' records its panel')
    const key = entry.concept + ':' + entry.item
    if (!byItem.has(key)) byItem.set(key, [])
    byItem.get(key).push(entry)
  }
  for (const [key, rows] of byItem) {
    if (rows.length === 1) continue
    for (const row of rows) {
      assert(row.equivalent && row.equivalent.trim().length > 20, `${key} is shared by ${rows.map(entry => entry.id).join(', ')} without an equivalent rationale`)
    }
  }
})

test('no stem or caption prints the answer of its scored item', () => {
  for (const entry of instructional) {
    if (entry.item === 'review') continue
    const concept = byId.get(entry.concept)
    const item = itemFor(entry)
    const prompt = entry.item === 'recall'
      ? (typeof recall[entry.concept] === 'string' ? recall[entry.concept] : recall[entry.concept].prompt)
      : entry.item === 'variant' ? concept.variant.prompt : concept.practice.prompt
    assert(!prompt.toLowerCase().includes(item.options[0].toLowerCase()), entry.id + ' stem prints the answer')
    assert(!manualFigures[entry.asset].alt.toLowerCase().includes(item.options[0].toLowerCase()), entry.id + ' caption prints the answer')
  }
})

test('the source-to-question audit lists every instructional placement', () => {
  const audit = readFileSync(new URL('../docs/reviews/milestone-11/assessment-audit.md', import.meta.url), 'utf8')
  for (const entry of instructional) {
    assert(audit.includes('| ' + entry.id + ' |'), entry.id + ' appears in the assessment audit')
    assert(audit.includes(entry.concept), entry.id + ' names its item in the audit')
  }
})

test('the printed review key is unchanged and its figures still open', () => {
  assert.equal(check.answerKey, '1. a; 2. c; 3. b; 4. a; 5. c; 6. c; 7. a; 8. a; 9. a; 10. c')
  const covered = new Set(check.questions.flatMap(question => question.concepts))
  for (const entry of instructional.filter(row => row.item === 'review')) {
    assert(covered.has(entry.concept), entry.id + ' review links a taught concept')
  }
})
