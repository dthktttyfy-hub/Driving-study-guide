import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { displayOptions, resolveItem } from '../src/curriculum/resolve.ts'

const content = JSON.parse(readFileSync(new URL('../src/curriculum/content.json', import.meta.url), 'utf8'))
const recall = JSON.parse(readFileSync(new URL('../src/curriculum/recall.json', import.meta.url), 'utf8'))
const evidence = JSON.parse(readFileSync(new URL('../src/curriculum/manual-evidence.json', import.meta.url), 'utf8'))
const byId = new Map(content.concepts.map(concept => [concept.id, concept]))
const seeds = Array.from({ length: 24 }, (_, index) => 'permit-seed-' + index)

function assertGraded(id, kind, fact, competitor) {
  const concept = byId.get(id)
  assert(concept, id + ' exists')
  const item = resolveItem(concept, recall, kind)
  assert.equal(item.options[0], fact, id + ' ' + kind + ' keys the manual fact')
  assert(item.options.includes(competitor), id + ' offers the competing answer')
  assert.match(item.prompt, /restricted minor’s permit|school bus|physically separated|painted centerline|barrier/i, id + ' labels the permit or roadway')
  for (const seed of seeds) {
    const shown = displayOptions(concept, recall, kind, seed)
    const keyed = shown.find(option => option.text === fact)
    const other = shown.find(option => option.text === competitor)
    assert(keyed && keyed.index === 0, id + ' earns credit for ' + seed)
    assert(other && other.index !== 0, id + ' competing answer fails for ' + seed)
  }
}

test('a daytime trip with permission is allowed alone', () => {
  assertGraded('restricted-hours', 'practice', 'Yes, the 6 a.m. to 10 p.m. permission covers the trip', 'No, a parent must sit beside you at all hours')
})

test('an unaccompanied late-night social trip is not allowed', () => {
  assertGraded('restricted-hours', 'variant', 'A parent or legal guardian in the seat beside you', 'No one, because you have your parent’s permission')
})

test('a direct trip home from work is allowed after 10 p.m.', () => {
  assertGraded('restricted-direct-route', 'practice', 'Yes, on the most direct route home from work', 'No, the permit never allows driving after 10 p.m.')
})

test('a late-night detour is not allowed', () => {
  assertGraded('restricted-direct-route', 'variant', 'Drive the most direct route home; the detour is not allowed', 'Take any route because you are heading home')
})

test('the recall paths key the same permit rules', () => {
  assertGraded('restricted-hours', 'recall', 'A parent or legal guardian must occupy the seat beside you, except on the listed direct routes', 'You may drive alone if a parent gave permission')
  assertGraded('restricted-direct-route', 'recall', 'Only on the most direct route to or from school, church, work or farm-related driving', 'Anywhere, as long as a parent approved the trip')
})

test('a red-light-only trigger and the proceed condition both stop and release', () => {
  assertGraded('school-bus', 'practice', 'Stop and wait', 'Continue if the stop arm is not out')
  assertGraded('school-bus', 'recall', 'Proceed slowly, watching for children', 'Wait until the bus moves first')
})

test('the painted centerline, physical barrier and same-direction cases stay distinct', () => {
  assertGraded('school-bus', 'variant', 'Stop, because a painted line is not a physical barrier', 'Continue because the roadways are separated')
  assertGraded('school-bus-barrier', 'practice', 'No, because a physical barrier separates the roadways', 'Yes, at all times')
  assertGraded('school-bus-barrier', 'variant', 'Stop and wait for the red lights and stop arm to end', 'Continue because the highway is divided')
})

test('the changed teaching meaning carries a revision bump', () => {
  for (const id of ['permit-wait', 'school-bus', 'school-bus-barrier']) assert.equal(byId.get(id).revision, 2, id + ' revision')
  assert.match(byId.get('permit-wait').lesson, /80% or better on both the written and driving portions/)
  assert.match(byId.get('school-bus').lesson, /own direction is a stop even on a divided highway/)
  assert.match(byId.get('school-bus-barrier').lesson, /Wait for the red lights to stop flashing/)
})

test('the evidence stays on printed pp. 8 and 43', () => {
  const hours = evidence['restricted-hours'].flatMap(passage => passage.excerpts).join(' ')
  assert(hours.includes('6 a.m. to 10 p.m.'))
  assert(hours.includes('10 p.m. to 6 a.m.'))
  assert(hours.includes('seat beside the driver'))
  const routes = evidence['restricted-direct-route'].flatMap(passage => passage.excerpts).join(' ')
  assert(routes.includes('most direct route'))
  assert(routes.includes('farm related work'))
  const bus = evidence['school-bus'].flatMap(passage => passage.excerpts).join(' ')
  assert(bus.includes('red lights flashing or its stop arm extended'))
  assert(evidence['school-bus'].every(passage => passage.page === 43))
})
