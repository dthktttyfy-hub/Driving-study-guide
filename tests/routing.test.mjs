import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { formatRoute, parseRoute, practiceFeatureIds, screenIds, sectionIds } from '../src/routing.ts'
import { manualWindow } from '../src/study/manual.ts'

const outline = JSON.parse(readFileSync(new URL('../src/curriculum/outline.json', import.meta.url), 'utf8'))
const curriculum = JSON.parse(readFileSync(new URL('../src/curriculum/content.json', import.meta.url), 'utf8'))

test('the section ids mirror the printed curriculum', () => {
  assert.deepEqual([...sectionIds], outline.chapters.map(chapter => chapter.id))
  assert.deepEqual([...sectionIds], curriculum.sections.map(section => section.id))
})

test('every route in the inventory round-trips through parse and format', () => {
  const inventory = [
    ...screenIds.map(id => '#' + id),
    ...practiceFeatureIds.map(id => '#practice/' + id),
    ...outline.chapters.map(chapter => '#learn/chapter/' + chapter.id),
    ...outline.chapters.map(chapter => '#test/exams/section/' + chapter.id),
    '#practice/story/trip',
    '#learn/manual',
    '#learn/manual/' + manualWindow.first,
    '#learn/manual/35',
    '#learn/manual/' + manualWindow.pageCount,
    '#learn/knowledge-check',
  ]
  for (const hash of inventory) assert.equal(formatRoute(parseRoute(hash)), hash, hash)
})

test('unknown routes normalize to the nearest valid route', () => {
  const cases = [
    ['', '#today'],
    ['#', '#today'],
    ['#unknown', '#today'],
    ['#today/extra', '#today'],
    ['#practice/does-not-exist', '#practice'],
    ['#practice/story/extra', '#practice/story'],
    ['#practice/story/trip/extra', '#practice/story/trip'],
    ['#learn/chapter/', '#learn'],
    ['#learn/chapter/bogus', '#learn'],
    ['#learn/manual/0', '#learn/manual/' + manualWindow.first],
    ['#learn/manual/999', '#learn/manual/' + manualWindow.pageCount],
    ['#learn/manual/abc', '#learn/manual'],
    ['#test/exams/section/bogus', '#test'],
    ['#test/whatever', '#test'],
    ['#settings/backup', '#settings'],
  ]
  for (const [hash, expected] of cases) assert.equal(formatRoute(parseRoute(hash)), expected, JSON.stringify(hash))
})

test('parseRoute picks out the meaningful route parts', () => {
  assert.deepEqual(parseRoute('#practice/story/trip'), { screen: 'practice', feature: 'story', trip: true })
  assert.deepEqual(parseRoute('#test/exams/section/rules'), { screen: 'test', examSection: 'rules' })
  assert.deepEqual(parseRoute('#learn/manual/35'), { screen: 'learn', manual: true, manualPage: 35 })
  assert.deepEqual(parseRoute('#learn/knowledge-check'), { screen: 'learn', knowledgeCheck: true })
  assert.deepEqual(parseRoute('#learn/chapter/rules'), { screen: 'learn', chapterId: 'rules' })
  assert.deepEqual(parseRoute('#today'), { screen: 'today' })
})
