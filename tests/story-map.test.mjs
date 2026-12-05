import assert from 'node:assert/strict'
import test from 'node:test'
import { emptyProgress } from '../src/state/model.ts'
import { beginChapter, chapters, continueStory, saveStoryChoice } from '../src/story/campaign.ts'
import { routeMap, routeStops } from '../src/story/map.ts'

test('the route metadata covers every chapter in route order', () => {
  assert.deepEqual(Object.keys(routeStops), chapters.map(chapter => chapter.id))
  assert.equal(routeStops['library-trip'].landmark, 'library')
  assert.equal(routeStops['prairie-highway'].landmark, 'highway')
})

test('a fresh campaign shows the library available and the prairie locked with its exact condition', () => {
  for (const campaign of [undefined, { completed: [], checkpoint: null }]) {
    const route = routeMap(campaign)
    assert.deepEqual(route.stops.map(stop => stop.chapterId), ['library-trip', 'prairie-highway'])
    const [library, prairie] = route.stops
    assert.equal(library.status, 'available')
    assert.equal(library.stateLabel, 'Available now')
    assert.equal(library.action, 'start')
    assert.equal(library.unlockCondition, null)
    assert.equal(library.current, true)
    assert.equal(prairie.status, 'locked')
    assert.equal(prairie.stateLabel, 'Locked')
    assert.equal(prairie.action, null)
    assert.equal(prairie.unlockCondition, 'Finish the trip to the library to unlock this stop.')
    assert.equal(prairie.current, false)
    assert.deepEqual(route.destination, {
      stopId: 'library-trip',
      place: 'the library',
      label: 'Next stop: the library',
      detail: routeStops['library-trip'].blurb,
      action: 'start',
    })
    assert.equal(route.checkpoint, null)
  }
})

test('a completed library trip reports completed, offers replay and unlocks the prairie stop', () => {
  const route = routeMap({ completed: ['library-trip'], checkpoint: null })
  const [library, prairie] = route.stops
  assert.equal(library.status, 'completed')
  assert.equal(library.stateLabel, 'Completed')
  assert.equal(library.action, 'replay')
  assert.equal(prairie.status, 'available')
  assert.equal(prairie.stateLabel, 'Available now')
  assert.equal(prairie.action, null)
  assert.equal(prairie.unlockCondition, null)
  assert.equal(prairie.current, true)
  assert.deepEqual(route.destination, {
    stopId: 'prairie-highway',
    place: 'the prairie highway',
    label: 'Next stop: the prairie highway',
    detail: 'This trip is being prepared. The library trip is ready to replay now.',
    action: null,
  })
})

test('unknown completed ids are ignored and do not unlock later stops', () => {
  const route = routeMap({ completed: ['unknown-trip'], checkpoint: null })
  const [library, prairie] = route.stops
  assert.equal(library.status, 'available')
  assert.equal(library.action, 'start')
  assert.equal(prairie.status, 'locked')
  assert.equal(prairie.action, null)

  assert.deepEqual(
    routeMap({ completed: ['library-trip', 'unknown-trip'], checkpoint: null }),
    routeMap({ completed: ['library-trip'], checkpoint: null }),
  )
})

test('a saved checkpoint marks the stop in progress and points the destination at it', () => {
  const started = beginChapter(emptyProgress(), 'library-trip', 'start')
  const route = routeMap(started.campaign)
  const [library, prairie] = route.stops
  assert.equal(library.status, 'in-progress')
  assert.equal(library.stateLabel, 'In progress')
  assert.equal(library.action, 'resume')
  assert.equal(library.current, true)
  assert.equal(prairie.status, 'locked')
  assert.equal(route.destination.label, 'Next stop: the library')
  assert.equal(route.destination.stopId, 'library-trip')
  assert.equal(route.destination.action, 'resume')
  assert.deepEqual(route.checkpoint, {
    chapterId: 'library-trip',
    stopId: 'library-trip',
    stopName: 'Trip to the library',
    place: 'the library',
    decisionId: 'library-crosswalk',
    decisionIndex: 0,
    lastChoice: null,
  })

  const answered = saveStoryChoice(started, 'start', 1, 'answered')
  assert.equal(routeMap(answered.campaign).checkpoint.lastChoice, 1)
})

test('a replayed completed trip still reports completed', () => {
  const completed = { ...emptyProgress(), campaign: { completed: ['library-trip'], checkpoint: null } }
  const replaying = beginChapter(completed, 'library-trip', 'replay')
  assert.ok(replaying.campaign?.checkpoint)
  const duringReplay = routeMap(replaying.campaign)
  assert.equal(duringReplay.stops[0].status, 'completed')
  assert.equal(duringReplay.stops[0].action, 'resume')

  let progress = saveStoryChoice(replaying, 'replay', 0, 'replay-right')
  progress = continueStory(progress, 'replay-right', 'replay-second')
  progress = saveStoryChoice(progress, 'replay-second', 0, 'replay-last')
  progress = continueStory(progress, 'replay-last', 'replay-third')
  progress = saveStoryChoice(progress, 'replay-third', 0, 'replay-final')
  progress = continueStory(progress, 'replay-final', 'replay-debrief')
  progress = continueStory(progress, 'replay-debrief', 'replay-done')
  const finished = routeMap(progress.campaign)
  assert.equal(finished.stops[0].status, 'completed')
  assert.equal(finished.stops[0].action, 'replay')
  assert.equal(finished.checkpoint, null)
})

test('legacy and malformed campaigns fall back safely instead of throwing', () => {
  const values = [
    null,
    {},
    { completed: [], checkpoint: null },
    { completed: ['unknown-trip'], checkpoint: null },
    { completed: [], checkpoint: { token: 'x', chapterId: 'unknown-trip', decisionId: 'x', lastChoice: null } },
    { completed: [], checkpoint: { token: 'x', chapterId: 'library-trip', decisionId: 'unknown-decision', lastChoice: null } },
    { completed: 'library-trip', checkpoint: 'nope' },
  ]
  for (const value of values) assert.doesNotThrow(() => routeMap(value))

  const unknownDecision = routeMap(values[5])
  assert.equal(unknownDecision.checkpoint, null)
  assert.equal(unknownDecision.stops[0].status, 'available')

  const undefinedRoute = routeMap(undefined)
  assert.equal(undefinedRoute.stops.length, chapters.length)
})
