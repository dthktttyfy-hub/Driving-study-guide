import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { chapterForPage, chapterRange, clampPage, manualPageImages, manualWindow } from '../src/study/manual.ts'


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
  // Independent count from the PDF itself: one /Type /Page object per page.
  const pdfPages = [...pdf.toString('latin1').matchAll(/\/Type\s*\/Page\b/g)].length
  assert.equal(text.pages.length, pdfPages)
  assert.equal(text.pages.length, manualWindow.pageCount)
  assert.deepEqual(text.pages.map(entry => entry.page), text.pages.map((_, index) => index + 1))
  // Pages 1 and 17 carry no text layer in the PDF itself; the reader shows the
  // original page image for them.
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

test('the original page images exist for the pages whose layout carries meaning', () => {
  for (const page of [1, 17, 33, 68]) {
    assert(manualPageImages[page], 'page ' + page + ' has a description')
    const image = readFileSync(new URL('../public/manual/pages/page-' + page + '.jpg', import.meta.url))
    assert.equal(image.subarray(0, 3).toString('hex'), 'ffd8ff', 'page ' + page + ' is a JPEG')
  }
  // Question 4's three choices and question 5's chevron are named for page 68,
  // and the warning-sign list for page 33.
  assert.match(manualPageImages[68], /three divided-highway sign choices/)
  assert.match(manualPageImages[68], /sharp-curve chevron/)
  assert.match(manualPageImages[33], /warning signs/)
  assert.equal(Object.keys(manualPageImages).length, 4)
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
  assert.equal(clampPage(0, 72), 1)
  assert.equal(clampPage(99, 72), 72)
  assert.equal(clampPage(Number.NaN, 72), 1)
  assert.equal(clampPage(31.4, 72), 31)
})

test('every chapter maps to its printed table-of-contents range', () => {
  assert.deepEqual(chapterRange('license', chapters), [5, 17])
  assert.deepEqual(chapterRange('special', chapters), [66, 67])
  assert.throws(() => chapterRange('missing', chapters))
})
