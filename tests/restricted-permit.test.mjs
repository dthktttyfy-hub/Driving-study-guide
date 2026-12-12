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
  assertGraded('school-bus', 'practice', 'Stop at least 15 feet away and wait for the red lights to go out', 'Continue if the stop arm is not extended')
  assertGraded('school-bus', 'recall', 'Proceed slowly, watching for children', 'Wait until the bus moves first')
})

test('the lane-count, barrier, turning-lane and same-direction cases stay distinct', () => {
  assertGraded('school-bus', 'variant', 'Continue, because oncoming traffic is not required to stop on that highway', 'Stop, because any flashing school-bus red light requires a stop')
  assertGraded('school-bus-barrier', 'practice', 'Yes, because the road has fewer than two travel lanes in each direction', 'No, because a physical barrier separates the roadways')
  assertGraded('school-bus-barrier', 'variant', 'Yes, because a turning lane is not a travel lane', 'No, because the center lane gives the road two lanes in each direction')
  assertGraded('school-bus-amber', 'practice', 'Reduce speed to 15 mph or less and proceed past with caution', 'Keep the posted speed until the red lights come on')
})

test('the changed teaching meaning carries a revision bump', () => {
  for (const id of ['permit-wait', 'school-bus', 'school-bus-barrier']) assert(byId.get(id).revision >= 2, id + ' revision')
  assert.match(byId.get('permit-wait').lesson, /80% or better on both the written and driving portions/)
  assert.match(byId.get('school-bus').lesson, /two or more travel lanes in each direction/)
  assert.match(byId.get('school-bus-barrier').lesson, /fewer than two travel lanes in each direction/)
  assert.match(byId.get('school-bus-barrier').lesson, /not by a barrier or median/)
  assert.equal(byId.get('school-bus-amber').revision, 1)
  assert.match(byId.get('school-bus-amber').lesson, /15 mph or less/)
})

test('the five graded school-bus cases stay scored with a stated lane count', () => {
  const graded = [
    ['school-bus', 'practice', 'Stop at least 15 feet away and wait for the red lights to go out'],
    ['school-bus', 'variant', 'Continue, because oncoming traffic is not required to stop on that highway'],
    ['school-bus-barrier', 'practice', 'Yes, because the road has fewer than two travel lanes in each direction'],
    ['school-bus-barrier', 'variant', 'Yes, because a turning lane is not a travel lane'],
    ['school-bus-amber', 'practice', 'Reduce speed to 15 mph or less and proceed past with caution'],
  ]
  for (const [id, kind, fact] of graded) {
    const item = resolveItem(byId.get(id), recall, kind)
    assert.equal(item.options[0], fact, id + ' ' + kind + ' keyed fact')
    assert(!/because a physical barrier separates/i.test(item.options[0]), id + ' has no barrier-based key')
    assert.match(item.prompt, /lane/, id + ' states the lane count')
  }
  const laneCount = resolveItem(byId.get('school-bus-barrier'), recall, 'recall')
  assert.match(laneCount.prompt, /excuses oncoming traffic/i)
  assert.equal(laneCount.options[0], 'A highway with two or more travel lanes in each direction')
  const amberRecall = resolveItem(byId.get('school-bus-amber'), recall, 'recall')
  assert.equal(amberRecall.options[0], '15 mph or less')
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
