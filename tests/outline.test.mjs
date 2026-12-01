import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = name => JSON.parse(readFileSync(new URL('../src/curriculum/' + name, import.meta.url), 'utf8'))
const outline = read('outline.json')
const content = read('content.json')
const manual = read('manual-text.json')

const fold = value => value.replace(/[’']/g, "'").toLowerCase()

/** Re-read the table of contents from the pinned manual itself. */
function printedOutline() {
  const lines = [...manual.pages[2].lines, ...manual.pages[3].lines]
  const chapters = []
  let current = null
  for (const line of lines) {
    const text = line.trim()
    if (!text || text === 'Table of Contents') continue
    if (text.includes('.....') ) {
      const body = text.split('....')[0].trim()
      const page = Number(text.split('...').pop().replace(/\D/g, ''))
      if (fold(body) === 'test your knowledge') continue
      current.subsections.push({ title: body, page })
      continue
    }
    current = { title: text, page: null, subsections: [] }
    chapters.push(current)
  }
  for (const chapter of chapters) chapter.page = chapter.subsections[0].page
  return chapters
}

test('Learn follows the printed table of contents exactly', () => {
  const printed = printedOutline()
  assert.equal(printed.length, 10, 'the manual has ten instructional chapters')
  assert.equal(outline.chapters.length, printed.length)
  printed.forEach((expected, index) => {
    const chapter = outline.chapters[index]
    assert.equal(fold(chapter.title), fold(expected.title), 'chapter ' + (index + 1) + ' name')
    assert.equal(chapter.page, expected.page, chapter.id + ' starting page')
    assert.equal(chapter.subsections.length, expected.subsections.length, chapter.id + ' subsection count')
    chapter.subsections.forEach((subsection, at) => {
      assert.equal(fold(subsection.title), fold(expected.subsections[at].title), chapter.id + ' subsection ' + at)
      assert.equal(subsection.page, expected.subsections[at].page, chapter.id + '/' + subsection.id + ' page')
    })
  })
  assert.equal(outline.chapters.reduce((count, chapter) => count + chapter.subsections.length, 0), 63)
  assert.equal(outline.review.page, 68)
  assert.equal(fold(outline.review.title), 'test your knowledge')
})

test('every concept is filed under a named subsection of its own chapter', () => {
  const byChapter = new Map(outline.chapters.map(chapter => [chapter.id, chapter]))
  for (const concept of content.concepts) {
    const chapter = byChapter.get(concept.section)
    assert(chapter, concept.id + ' chapter exists')
    const subsection = chapter.subsections.find(entry => entry.id === concept.subsection)
    assert(subsection, concept.id + ' names a printed subsection')
    // The cited printed page falls inside the chapter's printed range.
    const next = outline.chapters[outline.chapters.indexOf(chapter) + 1]
    const end = (next?.page ?? outline.review.page) - 1
    const pages = concept.pages.split(',').flatMap(piece => {
      const [start, finish = start] = piece.split('-').map(Number)
      return [start, finish]
    })
    assert(Math.min(...pages) <= end, concept.id + ' cites a page inside ' + chapter.id)
  }
})

test('each chapter keeps every printed subsection, covered or documented', () => {
  const covered = new Set(content.concepts.map(concept => concept.subsection))
  const uncovered = outline.chapters.flatMap(chapter => chapter.subsections
    .filter(subsection => !covered.has(subsection.id) && !subsection.reference)
    .map(subsection => chapter.id + '/' + subsection.id))
  // Every printed subsection now teaches something, except the manual introduction.
  assert.deepEqual(uncovered, [], 'every printed subsection has a lesson or is reference material')
  const reference = outline.chapters.flatMap(chapter => chapter.subsections.filter(subsection => subsection.reference))
  assert.deepEqual(reference.map(subsection => subsection.id), ['about-this-manual'], 'only the manual introduction stays reference-only')
  for (const chapter of outline.chapters) {
    assert(chapter.subsections.some(subsection => covered.has(subsection.id)), chapter.id + ' has at least one lesson')
  }
})
