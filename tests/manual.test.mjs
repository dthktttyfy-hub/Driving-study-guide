import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { chapterForPage, chapterRange, clampPage, manualWindow } from '../src/study/manual.ts'


const data = JSON.parse(readFileSync(new URL('../src/curriculum/content.json', import.meta.url), 'utf8'))
const chapters = data.sections
const text = JSON.parse(readFileSync(new URL('../src/curriculum/manual-text.json', import.meta.url), 'utf8'))
const pdf = readFileSync(new URL('../public/manual/driver-license-manual-2025-english.pdf', import.meta.url))

test('the bundled manual is the exact edition pinned in the curriculum', () => {
  assert.equal(createHash('sha256').update(pdf).digest('hex'), data.source.sha256)
  assert.equal(pdf.subarray(0, 5).toString(), '%PDF-')
  assert.equal(text.edition, data.source.edition)
})

test('the extracted manual covers every printed page learners can cite', () => {
  assert.equal(text.pages.length, 73)
  assert.deepEqual(text.pages.map(entry => entry.page), text.pages.map((_, index) => index + 1))
  // Pages 1 and 17 carry no text layer in the PDF itself; the reader points to the PDF for them.
  const imageOnly = text.pages.filter(entry => entry.page <= manualWindow.last && !entry.lines.length).map(entry => entry.page)
  assert.deepEqual(imageOnly, [1, 17])
  for (let page = 2; page <= manualWindow.last; page++) {
    if (imageOnly.includes(page)) continue
    assert(text.pages[page - 1].lines.length > 0, 'page ' + page + ' has text')
  }
  // Spot-check that the text is the manual itself, not a summary.
  assert(text.pages[1].lines.join(' ').includes('South Dakota Codified Law 32-31-6.1'))
  assert(text.pages[30].lines.join(' ').includes('Yielding Right-of-Way'))
})

test('the reader labels pages by their printed chapter', () => {
  assert.equal(chapterForPage(2, chapters), 'Front matter')
  assert.equal(chapterForPage(5, chapters), 'The Driver’s License')
  assert.equal(chapterForPage(17, chapters), 'The Driver’s License')
  assert.equal(chapterForPage(18, chapters), 'Be in Shape to Drive')
  assert.equal(chapterForPage(31, chapters), 'Rules of the Road')
  assert.equal(chapterForPage(47, chapters), 'General Driving')
  assert.equal(chapterForPage(68, chapters), 'Test your knowledge')
  assert.equal(chapterForPage(70, chapters), 'Back matter')
})

test('the reader clamps page jumps to the printed manual', () => {
  assert.equal(clampPage(0, 73), 1)
  assert.equal(clampPage(99, 73), 73)
  assert.equal(clampPage(Number.NaN, 73), 1)
  assert.equal(clampPage(31.4, 73), 31)
})

test('every chapter maps to its printed table-of-contents range', () => {
  assert.deepEqual(chapterRange('license', chapters), [5, 17])
  assert.deepEqual(chapterRange('special', chapters), [66, 67])
  assert.throws(() => chapterRange('missing', chapters))
})
