import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { displayOptions, resolveItem } from '../src/curriculum/resolve.ts'

const content = JSON.parse(readFileSync(new URL('../src/curriculum/content.json', import.meta.url), 'utf8'))
const recall = JSON.parse(readFileSync(new URL('../src/curriculum/recall.json', import.meta.url), 'utf8'))
const evidence = JSON.parse(readFileSync(new URL('../src/curriculum/manual-evidence.json', import.meta.url), 'utf8'))
const byId = new Map(content.concepts.map(concept => [concept.id, concept]))
const concept = byId.get('parked-crash')
const seeds = Array.from({ length: 24 }, (_, index) => 'parked-seed-' + index)

const noteOnly = 'Leave a note with your contact information and drive on'

test('the owner-absent scenario keys reporting and never the note-only answer', () => {
  const practice = resolveItem(concept, recall, 'practice')
  assert.equal(practice.options[0], 'Contact the nearest law enforcement agency and leave a note with your information')
  assert(practice.options.includes(noteOnly), 'the note-only distractor is offered')
  for (const seed of seeds) {
    const shown = displayOptions(concept, recall, 'practice', seed)
    const keyed = shown.find(option => option.text === practice.options[0])
    const shortcut = shown.find(option => option.text === noteOnly)
    assert(keyed && keyed.index === 0, 'reporting earns credit for ' + seed)
    assert(shortcut && shortcut.index !== 0, 'the note-only answer fails for ' + seed)
  }
})

test('the note-contents check lists every detail the manual requires', () => {
  const item = resolveItem(concept, recall, 'recall')
  const keyed = item.options[0]
  for (const detail of ['name', 'address', 'phone number', 'driver license number', 'license plate number', 'date', 'time', 'damage']) {
    assert(keyed.includes(detail), 'keyed note includes ' + detail)
  }
  assert(item.options.includes('Your name and phone number only'), 'an incomplete list is a distractor')
  for (const seed of seeds) {
    const shown = displayOptions(concept, recall, 'recall', seed)
    const complete = shown.find(option => option.text === keyed)
    const incomplete = shown.find(option => option.text === 'Your name and phone number only')
    assert(complete && complete.index === 0, 'the complete note earns credit for ' + seed)
    assert(incomplete && incomplete.index !== 0, 'the incomplete note fails for ' + seed)
  }
})

test('the wait step is keyed as the manual\u2019s should instruction', () => {
  const variant = resolveItem(concept, recall, 'variant')
  assert.equal(variant.options[0], 'Wait for law enforcement to arrive')
  assert(concept.lesson.includes('must contact the nearest law enforcement agency'))
  assert(concept.lesson.includes('should wait for law enforcement'))
  assert(concept.lesson.includes('leaving the scene is against the law'))
  assert.equal(concept.revision, 2)
})

test('both p. 60 passages are cited, including Damaging Unattended Vehicles', () => {
  const passages = evidence['parked-crash']
  assert.equal(passages.length, 2)
  assert(passages.every(passage => passage.page === 60))
  const sections = passages.map(passage => passage.section)
  assert(sections.includes('Report the Accident'))
  assert(sections.includes('Damaging Unattended Vehicles'))
  const text = passages.flatMap(passage => passage.excerpts).join(' ')
  assert(text.includes('contact the nearest law enforcement agency'))
  assert(text.includes('You should wait for law enforcement to arrive'))
  assert(text.includes('Driver license number'))
  assert(text.includes('License plate number'))
  assert(text.includes('Damage to the vehicle'))
})
