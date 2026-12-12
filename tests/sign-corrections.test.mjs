import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { resolveItem } from '../src/curriculum/resolve.ts'

const read = name => JSON.parse(readFileSync(new URL('../src/curriculum/' + name, import.meta.url), 'utf8'))
const content = read('content.json')
const recall = read('recall.json')
const figures = read('manual-figures.json')
const placements = read('manual-placements.json')
const evidence = read('manual-evidence.json')
const byId = new Map(content.concepts.map(concept => [concept.id, concept]))

test('the added-lane sign joins from the printed left side', () => {
  const item = resolveItem(byId.get('added-lane-sign'), recall, 'practice')
  assert.match(item.options[0], /left/)
  assert(!/right/.test(item.options[0]))
  assert.match(figures['added-lane-sign'].alt, /from the left/)
  assert(!/join/i.test(figures['added-lane-sign'].alt), 'the alt text does not suggest the arrows join')
  assert.match(figures['added-lane-sign'].alt, /lane line/)
  assert.match(byId.get('added-lane-sign').lesson, /neither lane has to merge/)
})

test('the added-lane recall describes a separate lane beginning on the left and keeps its key', () => {
  const item = resolveItem(byId.get('added-lane-sign'), recall, 'recall')
  assert.equal(item.prompt, 'The added lane sign shows a new travel lane beginning on the left and continuing beside your lane. What should drivers in your lane do?')
  assert(!/join|merge/i.test(item.prompt), 'the prompt does not suggest the lanes join or merge')
  assert.deepEqual(item.options, ['Stay in their lane', 'Merge left immediately', 'Stop and yield'])
  assert.equal(item.options[0], 'Stay in their lane', 'the scored key is unchanged')
  assert.equal(byId.get('added-lane-sign').revision, 3, 'saved progress keeps the same concept revision')
})

test('the merging-traffic crop joins from the printed right side', () => {
  assert.match(figures['merging-traffic-sign'].alt, /from the right/)
})

test('the three lane-control signs carry sign-specific transcriptions tied to their placements', () => {
  const expected = { 'straight-only-sign': '35.4', 'left-turn-only-sign': '35.5', 'straight-or-right-sign': '35.6' }
  for (const [id, placement] of Object.entries(expected)) {
    assert.equal(figures[id].placement, placement, id + ' placement')
    const transcription = evidence[id][0].excerpts.find(entry => typeof entry === 'object' && entry.kind === 'transcription')
    assert(transcription, id + ' has a sign transcription')
    assert(/arrow/i.test(transcription.text), id + ' describes the arrow')
  }
  assert.match(evidence['straight-only-sign'][0].excerpts.at(-1).text, /straight up/)
  assert.match(evidence['left-turn-only-sign'][0].excerpts.at(-1).text, /pointing left/)
  assert.match(evidence['straight-or-right-sign'][0].excerpts.at(-1).text, /straight up and to the right/)
})

test('the one-way arrow points right in the alt and the recall', () => {
  assert.match(figures['one-way'].alt, /pointing right/)
  assert.match(resolveItem(byId.get('one-way'), recall, 'recall').prompt, /points right/)
})

test('the p. 35 no-parking sign and the p. 43 slashed P are separate crops', () => {
  assert.match(figures['no-parking-sign'].alt, /NO PARKING/)
  assert.equal(figures['no-parking-sign'].placement, '35.7')
  assert.match(figures['no-parking-slashed'].alt, /red circle and slash/)
  assert.equal(figures['no-parking-slashed'].placement, '43.5')
  assert.equal(placements.placements.find(entry => entry.id === '43.5').asset, 'no-parking-slashed')
})

test('the rest-area sign describes the printed words, not an invented symbol', () => {
  assert.match(figures['rest-area-sign'].alt, /REST AREA 1 MILE/)
  assert.match(resolveItem(byId.get('rest-area-sign'), recall, 'recall').options[0], /rest area is one mile ahead/i)
})

test('the speed-limit recall separates a combined sign from a single limit', () => {
  const options = resolveItem(byId.get('speed-limit-signs'), recall, 'recall').options
  assert.match(options[0], /maximum and a minimum/)
  assert.match(options[0], /single limit/)
})

test('the flagger paddles are octagonal with SLOW left and STOP right', () => {
  const alt = figures['flagger-paddles'].alt
  assert.match(alt, /octagonal/)
  assert.match(alt, /left holds a SLOW paddle and the flagger on the right holds a STOP paddle/)
})

test('the fines-double lesson keys speeding while workers are present', () => {
  const lesson = byId.get('fines-double-sign').lesson
  assert.match(lesson, /speeding/i)
  assert.match(lesson, /workers are present/i)
})

test('the four-second diagram keys following distance, not the look-ahead', () => {
  const item = resolveItem(byId.get('sight-distance'), recall, 'practice')
  assert.match(item.options[0], /following distance/i)
  assert.match(byId.get('sight-distance').lesson, /20 to 30 seconds/)
})
