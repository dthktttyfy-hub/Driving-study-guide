import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { displayOptions, resolveItem } from '../src/curriculum/resolve.ts'

const content = JSON.parse(readFileSync(new URL('../src/curriculum/content.json', import.meta.url), 'utf8'))
const recall = JSON.parse(readFileSync(new URL('../src/curriculum/recall.json', import.meta.url), 'utf8'))
const byId = new Map(content.concepts.map(concept => [concept.id, concept]))
const seeds = Array.from({ length: 24 }, (_, index) => 'recall-seed-' + index)

// The intended fact is stored first and always maps to the credit-earning
// index, whatever shuffle seed the run uses; the competing fact never does.
function assertGraded(fixture) {
  const concept = byId.get(fixture.id)
  assert(concept, fixture.id + ' exists')
  assert(concept.pages.split(',').includes(String(fixture.page)), fixture.id + ' cites p. ' + fixture.page)
  const item = resolveItem(concept, recall, 'recall')
  assert.equal(item.options[0], fixture.fact, fixture.id + ' keys the manual fact')
  assert(item.options.includes(fixture.competitor), fixture.id + ' offers the competing fact')
  for (const seed of seeds) {
    const shown = displayOptions(concept, recall, 'recall', seed)
    assert.equal(shown.length, 3, fixture.id)
    const intended = shown.find(option => option.text === fixture.fact)
    const competing = shown.find(option => option.text === fixture.competitor)
    assert(intended && intended.index === 0, fixture.id + ' earns credit for ' + seed)
    assert(competing && competing.index !== 0, fixture.id + ' competing fact fails for ' + seed)
  }
}

test('page 5 deadline recall keys 90 days and rejects the CDL 30 days', () => {
  assertGraded({ id: 'new-resident-90-days', page: 5, fact: '90 days', competitor: '30 days' })
})

test('page 31 hybrid-beacon recall keys the call button and rejects a pavement sensor', () => {
  assertGraded({ id: 'pedestrian-hybrid-beacon', page: 31, fact: 'A pedestrian pushes the call button', competitor: 'A vehicle passes over a sensor in the pavement' })
})

test('page 43 visibility recall keys 500 feet and rejects the 15-foot road width', () => {
  assertGraded({ id: 'rural-parking', page: 43, fact: 'At least 500 feet in either direction', competitor: 'At least 15 feet in either direction' })
})

test('page 50 stopping-distance recall keys the three parts and rejects a single distance', () => {
  assertGraded({ id: 'brake-feet', page: 50, fact: 'Perception time, reaction time, and braking distance', competitor: 'Perception time, steering time, and braking distance' })
})

test('the audited mismatched recalls key the manual fact their stem asks for', () => {
  const keyed = {
    'combine-trips': 'Plan your trips and combine errands into fewer trips',
    'enforcement-pull-off': 'Turn on your right turn signal',
    'ahead-window': 'See developing situations early and adjust speed or position smoothly',
    'curve-entry': 'The tires can lose traction while braking through the curve',
    'pass-gap': 'An oncoming vehicle may be just out of sight',
    'stop-hand-signal': 'When bright sunlight hides your flashing turn signals',
    'pass-signal': 'Make sure the turn signal has shut off',
    'brake-failure': 'Shut off the engine and coast to a safe stop off the roadway',
    'stuck-accelerator': 'Have the pedal repaired at a service center',
    'rear-impact': 'The lap and shoulder belts',
    'truck-front-gap': 'It needs extra distance to stop if you slow down ahead of it',
    'child-support-license-bar': 'The license cannot be issued, though one 6-month temporary license may be allowed',
    'parking-brake-start': 'The parking brake is on and the gear selector is in park',
  }
  for (const [id, fact] of Object.entries(keyed)) {
    const concept = byId.get(id)
    assert(concept, id + ' exists')
    assert.equal(resolveItem(concept, recall, 'recall').options[0], fact, id + ' keyed fact')
  }
})

test('recalls whose keyed fact changed carry a content revision bump', () => {
  // New concepts added after the audit start at revision 1; every existing
  // concept whose keyed recall fact changed is bumped to 2.
  const addedLater = ['restricted-hours', 'restricted-direct-route']
  // The v0.12.0 curriculum-audit objectives (#135–#142) are new, with their
  // keyed facts written once, so they start at revision 1.
  const addedInV0120 = ['points-thresholds', 'implied-consent', 'flooded-road', 'engine-power-loss', 'postpone-travel', 'school-bus-amber']
  // The v0.9.0 manual-image concepts are new, with their keyed facts written
  // once, so they start at revision 1 as well.
  const addedInV090 = [
    'move-over-lane', 'driver-phone', 'drink-equivalents', 'think-sign', 'vehicle-check', 'tire-checks', 'occupant-motion',
    'signal-order', 'side-road-sign', 't-intersection-sign', 'y-intersection-sign', 'curvy-road-sign', 'right-curve-sign',
    'divided-highway-ends', 'lane-ends-sign', 'merging-traffic-sign', 'signal-ahead-sign', 'stop-ahead-sign',
    'curve-advisory-sign', 'advisory-speed-plate', 'school-crossing-sign', 'pedestrian-crossing-sign', 'share-road-bicycles-sign',
    'bicycle-crossing-sign', 'slippery-when-wet-sign', 'steep-hill-sign', 'roundabout-ahead-sign', 'low-clearance-sign', 'crossbuck-sign',
    'rail-emergency-sign', 'channelizing-devices', 'road-closed-sign', 'rail-crossing-tracks', 'active-crossing-lights', 'flagger-paddles',
    'no-right-turn-sign', 'no-u-turn-sign', 'straight-only-sign', 'left-turn-only-sign', 'straight-or-right-sign',
    'do-not-enter-sign', 'left-turn-yield-sign', 'do-not-pass-sign', 'no-passing-pennant',
    'route-markers', 'center-lane-only-sign', 'forward-two-point-turnabout', 'ddi-path', 'uphill-no-curb',
    'back-out-angled', 'arm-signals', 'warning-triangle', 'side-collision', 'school-speed-flashing', 'yield-pedestrian-sign',
    'motorcycle-intersection', 'motorcycle-blindspot', 'space-cushion',
    // Added by the assessment audit: the split work-zone and marking panels,
    // the sight-distance item, the large-vehicle items and the sign items.
    'flagger-ahead-sign', 'workers-ahead-sign', 'road-construction-sign', 'one-lane-road-sign', 'detour-sign',
    'marking-double-solid', 'marking-solid-broken', 'marking-broken-yellow', 'large-vehicle-band',
    'truck-following', 'tractor-warning', 'animal-vehicle-signs', 'no-left-turn-sign',
  ]
  const bumped = Object.keys(recall).filter(id => {
    const entry = recall[id]
    return entry !== null && typeof entry === 'object' && entry.options !== undefined
  }).filter(id => !addedLater.includes(id) && !addedInV090.includes(id) && !addedInV0120.includes(id))
  assert(bumped.length >= 21, 'the audited changes stay covered')
  for (const id of bumped) assert(byId.get(id).revision >= 2, id + ' revision')
  for (const id of [...addedLater, ...addedInV090, ...addedInV0120]) assert.equal(byId.get(id).revision, 1, id + ' revision')
})

test('every recall item resolves to one prompt and three distinct options', () => {
  for (const concept of content.concepts) {
    const item = resolveItem(concept, recall, 'recall')
    assert(typeof item.prompt === 'string' && item.prompt.trim(), concept.id + ' prompt')
    assert.equal(item.options.length, 3, concept.id)
    assert.equal(new Set(item.options).size, 3, concept.id)
    assert(item.options[0].trim(), concept.id + ' keyed option')
  }
})

test('practice and variant resolution is unchanged', () => {
  const concept = byId.get('rural-parking')
  assert.equal(resolveItem(concept, recall, 'practice'), concept.practice)
  assert.equal(resolveItem(concept, recall, 'variant'), concept.variant)
  const withoutVariant = { ...concept, variant: undefined }
  assert.equal(resolveItem(withoutVariant, recall, 'variant'), concept.practice)
})
