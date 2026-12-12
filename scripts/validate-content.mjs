import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'

const read = name => JSON.parse(readFileSync(new URL('../src/curriculum/' + name, import.meta.url), 'utf8'))
const data = JSON.parse(readFileSync(new URL('../src/curriculum/content.json', import.meta.url), 'utf8'))
const { source, sections, concepts, forms, version } = data
const evidence = JSON.parse(readFileSync(new URL('../src/curriculum/manual-evidence.json', import.meta.url), 'utf8'))
// The checked text derivative of the pinned PDF (#139). The file carries one
// `===== PAGE n =====` marker per printed page, so a quotation must occur on
// the page its passage cites, not merely somewhere in the manual. Figure
// transcriptions and app explanations are labelled as such and are exempt.
const manualSource = readFileSync(new URL('../src/curriculum/manual-source.txt', import.meta.url), 'utf8')
const normalizeManual = value => value.toLowerCase()
  .replace(/ﬁ/g, 'fi').replace(/ﬂ/g, 'fl').replace(/ﬀ/g, 'ff').replace(/ﬃ/g, 'ffi').replace(/ﬄ/g, 'ffl')
  .replace(/[^a-z0-9]/g, '')
const manualPages = new Map()
{
  const parts = manualSource.split(/^===== PAGE (\d+) =====\n/gm)
  for (let index = 1; index < parts.length; index += 2) manualPages.set(Number(parts[index]), normalizeManual(parts[index + 1]))
}
assert.equal(manualPages.size, 72, 'one page marker per printed page')
for (let page = 1; page <= 72; page++) assert(manualPages.has(page), 'page marker ' + page)
const figures = JSON.parse(readFileSync(new URL('../src/curriculum/manual-figures.json', import.meta.url), 'utf8'))
const figureDirectory = new URL('../public/manual/', import.meta.url)
const recall = JSON.parse(readFileSync(new URL('../src/curriculum/recall.json', import.meta.url), 'utf8'))
const outline = read('outline.json')
const knowledgeCheck = read('knowledge-check.json')
assert.equal(Object.keys(recall).length, concepts.length)
assert(Number.isInteger(version) && version > 0)
assert.match(source.sha256, /^[a-f0-9]{64}$/)
assert.match(source.textSha256, /^[a-f0-9]{64}$/, 'the checked text derivative records its hash')
assert.equal(new URL(source.url).origin, 'https://www.sd.gov')
assert(source.edition.trim())
assert.equal(sections.length, 10)
const sectionIds = new Set(sections.map(s => s.id))
assert.equal(sectionIds.size, sections.length)
const byId = new Map(concepts.map(c => [c.id, c]))
assert.equal(byId.size, concepts.length)
assert.deepEqual(Object.keys(evidence).sort(), [...byId.keys()].sort(), 'Every concept must have manual evidence')
const figureFiles = new Set()
for (const [id, figure] of Object.entries(figures)) {
  const { page, alt, file = id, review, question, format, crop, placement, placements: several } = figure
  assert(Number.isInteger(page) && page >= 2 && page <= 67, id + ' figure page')
  assert(typeof alt === 'string' && alt.trim(), id + ' figure description')
  assert.match(file, /^[a-z]+[a-z0-9-]*$/)
  assert(review === undefined || typeof review === 'boolean', id + ' figure timing')
  assert(question === undefined || typeof question === 'boolean', id + ' figure question timing')
  assert(format === undefined || format === 'jpeg', id + ' figure format')
  if (crop !== undefined) {
    assert(Array.isArray(crop) && crop.length === 4 && crop.every(Number.isFinite), id + ' figure crop')
    const [x, y, width, height] = crop
    assert(x >= 0 && y >= 0 && width > 0 && height > 0 && x + width <= 612 && y + height <= 792, id + ' figure crop bounds')
  }
  if (placement !== undefined) assert.match(placement, /^\d+\.\d+$/, id + ' figure placement')
  if (several !== undefined) {
    assert(Array.isArray(several) && several.length > 1 && several.every(entry => /^\d+\.\d+$/.test(entry)), id + ' figure placements')
  }
  const filename = file + (format === 'jpeg' ? '.jpg' : '.png')
  const image = readFileSync(new URL(filename, figureDirectory))
  const magic = format === 'jpeg' ? 'ffd8ff' : '89504e470d0a1a0a'
  assert.equal(image.subarray(0, magic.length / 2).toString('hex'), magic, id + ' figure image')
  figureFiles.add(filename)
}

// The versioned placement inventory maps every image printed in the pinned PDF
// to a lesson and a scored item, or records why it is reference only.
const placements = read('manual-placements.json')
assert.equal(placements.pdf.file, 'driver-license-manual-2025-english.pdf')
assert.equal(placements.pdf.sha256, source.sha256)
assert.equal(placements.placements.length, 147, 'the pinned PDF prints 147 image placements')
const placementIds = new Set()
const review = knowledgeCheck.questions
let instructional = 0
let reference = 0
for (const entry of placements.placements) {
  assert.match(entry.id, /^\d+\.\d+$/, entry.id + ' placement id')
  assert(!placementIds.has(entry.id), entry.id + ' placement id is unique')
  placementIds.add(entry.id)
  assert(Number.isInteger(entry.page) && entry.page >= 1 && entry.page <= 72, entry.id + ' placement page')
  assert(Number.isInteger(entry.index) && entry.index >= 1, entry.id + ' placement order')
  assert(Array.isArray(entry.bbox) && entry.bbox.length === 4 && entry.bbox.every(Number.isFinite), entry.id + ' placement bbox')
  const [px0, py0, px1, py1] = entry.bbox
  assert(px0 >= 0 && py0 >= 0 && px1 <= 612 && py1 <= 792 && px1 > px0 && py1 > py0, entry.id + ' placement bbox bounds')
  if (entry.status === 'reference') {
    reference++
    assert(entry.asset === null && entry.concept === null && entry.item === null, entry.id + ' reference has no links')
    assert(typeof entry.rationale === 'string' && entry.rationale.trim().length > 20, entry.id + ' reference rationale')
    continue
  }
  assert.equal(entry.status, 'instructional', entry.id + ' status')
  instructional++
  const concept = byId.get(entry.concept)
  assert(concept, entry.id + ' names a real concept')
  if (entry.item === 'review') {
    const question = review[entry.question - 1]
    assert(question, entry.id + ' review question number')
    assert(question.concepts.includes(entry.concept), entry.id + ' review question teaches the concept')
    const files = question.optionFigures ?? (question.figure ? [question.figure.file] : [])
    assert(files.includes(entry.asset + '.png'), entry.id + ' review asset is printed with the question')
  } else {
    assert(['practice', 'recall', 'variant'].includes(entry.item), entry.id + ' item kind')
    assert(figures[entry.asset], entry.id + ' names a real figure')
    const figure = figures[entry.asset]
    const links = figure.placement ? [figure.placement] : figure.placements ?? []
    assert(links.includes(entry.id), entry.id + ' figure links back to the placement')
    if (entry.item === 'variant') assert(concept.variant, entry.id + ' concept has a variant')
    if (entry.item === 'recall') assert(recall[entry.concept], entry.id + ' concept has a recall prompt')
    const correct = entry.item === 'recall'
      ? (typeof recall[entry.concept] === 'string' ? concept.practice.options[0] : recall[entry.concept].options[0])
      : entry.item === 'variant' ? concept.variant.options[0] : concept.practice.options[0]
    assert(!figure.alt.toLowerCase().includes(correct.toLowerCase()), entry.id + ' caption must not reveal the answer')
  }
}
assert.equal(instructional, 141, '141 placements are instructional')
assert.equal(reference, 6, 'six placements are reference only')
for (const [id, figure] of Object.entries(figures)) {
  for (const placementId of figure.placement ? [figure.placement] : figure.placements ?? []) {
    const placement = placements.placements.find(entry => entry.id === placementId)
    assert(placement && placement.asset === id, id + ' figure placement ' + placementId)
  }
}
const manualPdf = readFileSync(new URL('driver-license-manual-2025-english.pdf', figureDirectory))
assert.equal(manualPdf.subarray(0, 5).toString(), '%PDF-', 'The pinned manual PDF must ship with the app')
assert.equal(createHash('sha256').update(manualPdf).digest('hex'), source.sha256, 'the bundled PDF matches its recorded hash')
assert.equal(createHash('sha256').update(Buffer.from(manualSource, 'utf8')).digest('hex'), source.textSha256, 'the text derivative matches its recorded hash')
const prompts = new Set()
for (const concept of concepts) {
  assert.match(concept.id, /^[a-z]+[a-z0-9-]*$/)
  assert(sectionIds.has(concept.section))
  assert(concept.title.trim() && concept.lesson.trim() && Number.isInteger(concept.revision) && concept.revision > 0)
  assert.match(concept.pages, /^\d+(-\d+)?(,\d+(-\d+)?)*$/)
  const citedPages = new Set()
  for (const piece of concept.pages.split(',')) {
    const [start, end = start] = piece.split('-').map(Number)
    assert(start >= 2 && start <= end && end <= 67, concept.id)
    for (let page = start; page <= end; page++) citedPages.add(page)
  }
  const passages = evidence[concept.id]
  assert(Array.isArray(passages) && passages.length > 0, concept.id + ' passages')
  for (const { page, section, excerpts, source, updated } of passages) {
    assert(Number.isInteger(page) && citedPages.has(page), concept.id + ' passage page')
    assert(typeof section === 'string' && section.trim(), concept.id + ' passage section')
    assert(Array.isArray(excerpts) && excerpts.length, concept.id + ' passage text')
    if (source !== undefined) {
      assert(typeof source === 'string' && /^https:\/\/(www\.sd\.gov|sdlegislature\.gov)\//.test(source), concept.id + ' passage source')
      assert(typeof updated === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(updated), concept.id + ' passage source date')
    }
    const pageText = manualPages.get(page)
    for (const excerpt of excerpts) {
      if (typeof excerpt === 'string') {
        assert(excerpt.trim(), concept.id + ' excerpt')
        assert(pageText.includes(normalizeManual(excerpt)), concept.id + ' excerpt is printed on cited p. ' + page + ': ' + excerpt.slice(0, 50))
      } else {
        assert(excerpt && (excerpt.kind === 'transcription' || excerpt.kind === 'explanation'), concept.id + ' excerpt kind')
        assert(typeof excerpt.text === 'string' && excerpt.text.trim(), concept.id + ' excerpt text')
      }
    }
  }
  const entry = recall[concept.id]
  assert(typeof entry === 'string' || (entry !== null && typeof entry === 'object' && typeof entry.prompt === 'string'), concept.id + ' recall prompt')
  const recallItem = typeof entry === 'string' ? { prompt: entry, options: concept.practice.options } : { prompt: entry.prompt, options: entry.options }
  for (const item of [concept.practice, recallItem, ...(concept.variant ? [concept.variant] : [])]) {
    const { prompt, options } = item
    assert(prompt.trim() && !prompts.has(prompt), concept.id + ' prompt')
    assert(Array.isArray(options) && options.length === 3 && options.every(option => option.trim()) && new Set(options).size === 3)
    prompts.add(prompt)
  }
}
for (const section of sections) assert(concepts.filter(c => c.section === section.id).length >= 5, section.id)

// The printed outline (pp. 3-4) is the navigation authority for Learn.
assert.deepEqual(outline.chapters.map(chapter => chapter.id), sections.map(section => section.id), 'Chapters follow printed order')
assert.equal(outline.review.page, 68)
const subsectionIds = new Set()
for (const chapter of outline.chapters) {
  const section = sections.find(candidate => candidate.id === chapter.id)
  assert.equal(chapter.title, section.title, chapter.id + ' chapter title')
  assert.equal(chapter.page, chapter.subsections[0].page, chapter.id + ' chapter page')
  let previousPage = chapter.page
  for (const subsection of chapter.subsections) {
    assert.match(subsection.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/, chapter.id + ' subsection id')
    assert(!subsectionIds.has(subsection.id), subsection.id + ' is unique')
    subsectionIds.add(subsection.id)
    assert(subsection.title.trim(), subsection.id + ' title')
    assert(Number.isInteger(subsection.page) && subsection.page >= previousPage, subsection.id + ' printed page order')
    previousPage = subsection.page
  }
  assert(chapter.subsections.length >= 3, chapter.id + ' has named subsections')
}
for (const concept of concepts) {
  const chapter = outline.chapters.find(candidate => candidate.id === concept.section)
  assert(chapter.subsections.some(subsection => subsection.id === concept.subsection), concept.id + ' subsection belongs to its chapter')
}
const reviews = knowledgeCheck.questions
assert.equal(knowledgeCheck.page, 68)
assert.equal(reviews.length, 10)
const formConcepts = new Set(Object.values(forms).flat())
reviews.forEach((question, index) => {
  assert.equal(question.n, index + 1)
  assert(question.prompt.trim())
  assert([0, 1, 2].includes(question.answer), 'review answer ' + question.n)
  assert.equal(question.options.length, 3, 'review options ' + question.n)
  assert.equal(new Set(question.options).size, 3, 'review options ' + question.n)
  if (question.optionFigures) assert.equal(question.optionFigures.length, question.options.length, 'review option figures ' + question.n)
  if (question.figure) assert(question.figure.alt.trim(), 'review figure description ' + question.n)
  for (const filename of question.optionFigures ?? (question.figure ? [question.figure.file] : [])) {
    assert.match(filename, /^review-[a-z-]+\.png$/)
    const image = readFileSync(new URL(filename, figureDirectory))
    assert.equal(image.subarray(0, 8).toString('hex'), '89504e470d0a1a0a', filename)
    figureFiles.add(filename)
  }
  assert(question.concepts.length && question.concepts.every(id => byId.has(id)), 'review concept ' + question.n)
  assert(typeof question.explanation === 'string' && question.explanation.trim(), 'review explanation ' + question.n)
  assert(question.concepts.some(id => formConcepts.has(id)), 'review question ' + question.n + ' is exercised by an exam form')
})
assert.deepEqual(readdirSync(figureDirectory).filter(name => /\.(png|jpg)$/.test(name)).sort(), [...figureFiles].sort(), 'Every bundled figure must have a source mapping')
assert.deepEqual(Object.keys(forms), ['A', 'B', 'C'])
const assigned = new Set()
for (const [name, ids] of Object.entries(forms)) {
  assert.equal(ids.length, 25, name)
  for (const id of ids) {
    assert(byId.get(id)?.variant && !assigned.has(id), id)
    assigned.add(id)
  }
  const covered = new Set(ids.map(id => byId.get(id).section))
  assert.equal(covered.size, sections.length, name)
}
assert(prompts.size >= 150)

// The coverage inventory is the reviewable map from printed subsection to lesson.
const coverage = read('coverage.json')
assert.equal(coverage.totals.concepts, concepts.length, 'coverage counts every concept')
assert.equal(coverage.chapters.length, outline.chapters.length)
const coveredObjectives = new Set()
const objectiveIds = new Set()
for (const chapter of coverage.chapters) {
  const printed = outline.chapters.find(candidate => candidate.id === chapter.id)
  assert(printed, chapter.id + ' is a printed chapter')
  assert.equal(chapter.subsections.length, printed.subsections.length, chapter.id + ' coverage subsections')
  chapter.subsections.forEach((subsection, index) => {
    const expected = printed.subsections[index]
    assert.equal(subsection.id, expected.id, chapter.id + ' subsection order')
    assert.equal(subsection.title, expected.title, subsection.id + ' title')
    assert.equal(subsection.page, expected.page, subsection.id + ' page')
    assert(['covered', 'reference', 'partial', 'missing'].includes(subsection.status), subsection.id + ' status')
    for (const objective of subsection.objectives) {
      assert(!objectiveIds.has(objective.id), objective.id + ' objective id is unique')
      objectiveIds.add(objective.id)
      assert(['covered', 'reference', 'partial', 'missing'].includes(objective.status), objective.id + ' objective status')
      assert(String(objective.page).trim(), objective.id + ' page')
      assert(objective.title.trim(), objective.id + ' title')
      if (objective.status === 'covered') {
        assert(byId.has(objective.concept), objective.id + ' names a real concept')
        assert(!coveredObjectives.has(objective.concept), objective.concept + ' is recorded once')
        coveredObjectives.add(objective.concept)
        assert(objective.instruction && objective.practice, objective.id + ' has instruction and practice')
        assert.equal(objective.evidence >= 1, true, objective.id + ' cites manual evidence')
        assert(objective.recall === true, objective.id + ' has a recall prompt')
        if (objective.figure !== null) assert(figures[objective.figure], objective.id + ' figure')
      } else {
        assert(objective.rationale && objective.rationale.trim(), objective.id + ' documents why it is not covered')
        assert(objective.concept === null, objective.id + ' has no concept')
      }
    }
  })
}
assert.deepEqual([...coveredObjectives].sort(), [...byId.keys()].sort(), 'every concept appears once in the inventory')
assert.equal(coverage.totals.subsectionsMissing, 0, 'no printed subsection is silently missing')
assert.equal(coverage.totals.subsectionsWithLesson + coverage.totals.subsectionsReference, coverage.totals.subsectionsTotal)
assert.equal(coverage.review.questions.length, reviews.length, 'every p. 68 review question is cross-checked')
coverage.review.questions.forEach((entry, index) => {
  assert.equal(entry.question, index + 1)
  assert(byId.has(entry.concept), 'review question ' + entry.question + ' names a concept')
  assert(coveredObjectives.has(entry.concept), 'review question ' + entry.question + ' is taught and practised')
  assert(entry.instruction.includes('lesson') && entry.practice.includes('p. 68'))
})
console.log(`Validated ${concepts.length} cited concepts, ${prompts.size} distinct prompts, ${Object.keys(forms).length} disjoint 25-item forms, and ${coveredObjectives.size} inventory objectives.`)
