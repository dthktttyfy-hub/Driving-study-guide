import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'

const read = name => JSON.parse(readFileSync(new URL('../src/curriculum/' + name, import.meta.url), 'utf8'))
const data = JSON.parse(readFileSync(new URL('../src/curriculum/content.json', import.meta.url), 'utf8'))
const { source, sections, concepts, forms, version } = data
const evidence = JSON.parse(readFileSync(new URL('../src/curriculum/manual-evidence.json', import.meta.url), 'utf8'))
const figures = JSON.parse(readFileSync(new URL('../src/curriculum/manual-figures.json', import.meta.url), 'utf8'))
const figureDirectory = new URL('../public/manual/', import.meta.url)
const recall = JSON.parse(readFileSync(new URL('../src/curriculum/recall.json', import.meta.url), 'utf8'))
const outline = read('outline.json')
const knowledgeCheck = read('knowledge-check.json')
assert.equal(Object.keys(recall).length, concepts.length)
assert(Number.isInteger(version) && version > 0)
assert.match(source.sha256, /^[a-f0-9]{64}$/)
assert.equal(new URL(source.url).origin, 'https://www.sd.gov')
assert(source.edition.trim())
assert.equal(sections.length, 10)
const sectionIds = new Set(sections.map(s => s.id))
assert.equal(sectionIds.size, sections.length)
const byId = new Map(concepts.map(c => [c.id, c]))
assert.equal(byId.size, concepts.length)
assert.deepEqual(Object.keys(evidence).sort(), [...byId.keys()].sort(), 'Every concept must have manual evidence')
const figureFiles = new Set()
for (const [id, { page, alt, file = id, review, format }] of Object.entries(figures)) {
  assert(byId.has(id), id + ' figure question')
  assert(Number.isInteger(page) && page >= 2 && page <= 67, id + ' figure page')
  assert(typeof alt === 'string' && alt.trim(), id + ' figure description')
  assert.match(file, /^[a-z]+[a-z0-9-]*$/)
  assert(review === undefined || typeof review === 'boolean', id + ' figure timing')
  assert(format === undefined || format === 'jpeg', id + ' figure format')
  const filename = file + (format === 'jpeg' ? '.jpg' : '.png')
  const image = readFileSync(new URL(filename, figureDirectory))
  const magic = format === 'jpeg' ? 'ffd8ff' : '89504e470d0a1a0a'
  assert.equal(image.subarray(0, magic.length / 2).toString('hex'), magic, id + ' figure image')
  figureFiles.add(filename)
}
assert(readFileSync(new URL('driver-license-manual-2025-english.pdf', figureDirectory)).subarray(0, 5).toString() === '%PDF-', 'The pinned manual PDF must ship with the app')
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
  for (const { page, section, excerpts } of passages) {
    assert(Number.isInteger(page) && citedPages.has(page), concept.id + ' passage page')
    assert(typeof section === 'string' && section.trim(), concept.id + ' passage section')
    assert(Array.isArray(excerpts) && excerpts.length && excerpts.every(excerpt => typeof excerpt === 'string' && excerpt.trim()), concept.id + ' passage text')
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
