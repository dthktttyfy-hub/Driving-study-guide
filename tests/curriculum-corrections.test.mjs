import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { restoreCompatible } from '../src/state/backup.ts'
import { emptyProgress } from '../src/state/model.ts'
import { chapters } from '../src/story/chapters.ts'
import { evaluateReadiness } from '../src/study/readiness.ts'
import { resolveItem } from '../src/curriculum/resolve.ts'

// v0.14.1: the nine corrections from the curriculum audit on issue #14
// (comment 7951426263), checked against the manual and current South Dakota law.

const read = name => JSON.parse(readFileSync(new URL('../src/curriculum/' + name, import.meta.url), 'utf8'))
const content = read('content.json')
const recall = read('recall.json')
const figures = read('manual-figures.json')
const placements = read('manual-placements.json').placements
const evidence = read('manual-evidence.json')
const coverage = read('coverage.json')
const byId = new Map(content.concepts.map(concept => [concept.id, concept]))
const placementById = new Map(placements.map(placement => [placement.id, placement]))
const concept = id => {
  const found = byId.get(id)
  assert(found, id + ' exists')
  return found
}
const passageOn = (id, page) => (evidence[id] ?? []).find(entry => entry.page === page)
const excerptText = entry => typeof entry === 'string' ? entry : entry.text
const objectivesFor = id => coverage.chapters.flatMap(chapter => chapter.subsections.flatMap(subsection => subsection.objectives)).filter(objective => objective.concept === id)

/** Revisions in the 0.14.0 release (main at 8db154b), which is what saved progress holds. */
const revisionAt0140 = {
  'occupant-motion': 1, steering: 1, 'seat-position': 1, 'minor-suspension-30-days': 3, 'sr22-penalty': 1, crosswalk: 1,
  hydroplaning: 2, 'sight-distance': 2, 'do-not-enter-sign': 1, 'motorcycle-blindspot': 1,
}

test('correction 1: the side-impact drawing is keyed to the occupant being thrown toward the side that was hit', () => {
  const item = concept('occupant-motion')
  assert.deepEqual(item.practice.options, ['Being thrown toward the side that was hit', 'Staying in place against the seat back', 'Sliding down below the seat'])
  assert(!item.practice.options.some(option => /forward/i.test(option)), 'no option says the occupant moves forward')
  assert.match(item.lesson, /side impact/)
  assert.match(item.lesson, /thrown toward the side that is hit/)
  assert.match(item.lesson, /lap and shoulder belts/)
  assert.equal(item.pages, '26,59')
  const prompt = resolveItem(item, recall, 'recall')
  assert.equal(prompt.prompt, 'Air bags are supplemental restraints. What should everyone in the vehicle use?')
  assert.deepEqual(prompt.options, ['A safety belt', 'Only an air bag', 'A knee bolster'])
  assert.match(figures['occupant-motion'].alt, /side-impact/)
  assert.doesNotMatch(figures['occupant-motion'].alt, /thrown toward the side that was hit/i, 'the picture description does not give away the answer')
  assert.equal(placementById.get('26.1').panel, figures['occupant-motion'].alt)
  const page59 = passageOn('occupant-motion', 59)
  assert(page59, 'p. 59 is cited')
  assert(page59.excerpts.some(entry => /your body will be thrown towards the side that is hit/.test(excerptText(entry))))
  assert.deepEqual(objectivesFor('occupant-motion').map(objective => objective.page).sort(), objectivesFor('occupant-motion').map(() => '26,59'))
})

test('corrections 2 and 3: the steering and seat questions ask only what their pictures and pages support', () => {
  const steering = concept('steering')
  assert.equal(steering.practice.prompt, 'Which grip does the manual recommend for ordinary steering control?')
  assert.equal(steering.practice.options[0], 'Both hands in a balanced position', 'the key is unchanged')
  assert.equal(steering.lesson, 'Place both hands on opposite sides of the wheel, at the 3 and 9 o’clock positions. Keep a firm but gentle grip.')
  assert.equal(figures.steering.alt, 'A steering wheel, dashboard and gear selector, with no driver.')
  assert.equal(placementById.get('29.1').panel, figures.steering.alt)

  const seat = concept('seat-position')
  assert.equal(seat.practice.prompt, 'Which seating posture lets the driver use the pedals and keep good control?')
  assert(!/as shown|shown/i.test(seat.practice.prompt), 'the question no longer refers to a pedal in the photo')
  assert.equal(seat.practice.options[0], 'Sit upright with your back against the seat', 'the key is unchanged')
  assert.equal(figures['seat-position'].alt, 'A seated, belted driver reaching down to the seat adjustment control.')
  assert.equal(placementById.get('25.1').panel, figures['seat-position'].alt)
})

test('correction 4: the minor suspension rule names the conviction types, permits, ages and periods in SDCL 32-12-15', () => {
  const item = concept('minor-suspension-30-days')
  assert.match(item.lesson, /offenses committed before age 16 while driving on an instruction or restricted minor’s permit, including the motorcycle permits/)
  assert.match(item.lesson, /first conviction for a Class 2 misdemeanor traffic offense, a moving violation of a local ordinance, or breaking the permit’s conditions normally brings a 30-day suspension/)
  assert.match(item.lesson, /second conviction of the same kind, or any felony or Class 1 misdemeanor traffic conviction, brings 180 days or until the 16th birthday, whichever is longer/)
  assert.match(item.lesson, /do not suspend a permit the first time/)
  const recalled = resolveItem(item, recall, 'recall')
  const learnerText = [item.lesson, item.practice.prompt, item.variant.prompt, recalled.prompt].join(' ')
  assert.doesNotMatch(learnerText, /(first|second) traffic violation|conviction for a traffic violation|restricted-permit violation/, 'no text applies one period to every traffic violation')
  assert.match(item.practice.prompt, /normally set for a first Class 2 misdemeanor traffic conviction while driving on a permit before age 16/)
  assert.equal(item.practice.options[0], 'Thirty days')
  assert.match(item.variant.prompt, /15-year-old driving on a permit gets a second Class 2 misdemeanor traffic conviction/)
  assert.equal(item.variant.options[0], '180 days or the 16th birthday, whichever is longer')
  assert.match(recalled.prompt, /first time of violating the conditions of an instruction permit/)
  assert.equal(recalled.options[0], 'Thirty days')
  const page13 = passageOn('minor-suspension-30-days', 13)
  const quoted = page13.excerpts.filter(entry => typeof entry === 'string')
  assert(quoted.length >= 2, 'the manual quotations stay as printed')
  assert(quoted.some(entry => /Restricted Permit, or a Felony\/Class 1 Misdemeanor/.test(entry)))
  assert.equal(page13.source, 'https://sdlegislature.gov/Statutes/32-12-15')
  assert.equal(page13.updated, '2026-12-22')
  const update = page13.excerpts.find(entry => typeof entry === 'object')
  assert.equal(update.kind, 'explanation', 'the statute is labelled as an app explanation, not a manual quotation')
  assert.match(update.text, /SDCL 32-12-15/)
  assert.match(update.text, /second conviction for violating the permit’s conditions/)
  assert.match(update.text, /A first violation does not suspend the permit for/)
})

test('snowplow: every prompt attributes the 200-foot rule to the driver’s manual, and none claims a statute', () => {
  const item = concept('snowplow')
  const recalled = resolveItem(item, recall, 'recall')
  for (const text of [item.lesson, item.practice.prompt, item.variant.prompt, recalled.prompt]) {
    assert.match(text, /driver’s manual/)
    assert.doesNotMatch(text, /\blaw\b|SDCL/)
  }
  assert.match(item.lesson, /p\. 67/)
  for (const options of [item.practice.options, item.variant.options, recalled.options]) assert.equal(options[0], 'At least 200 feet')
  assert(passageOn('snowplow', 67).excerpts.some(entry => /the law requires drivers to stay at least 200 feet behind a snowplow/.test(excerptText(entry))), 'the printed sentence stays as printed')
})

test('correction 5: the SR22 lesson states the current Class 2 misdemeanor penalty and notes the manual’s $100', () => {
  const item = concept('sr22-penalty')
  assert.match(item.lesson, /Class 2 misdemeanor/)
  assert.match(item.lesson, /up to 30 days in jail, a fine of up to \$500, or both/)
  assert.match(item.lesson, /the manual still prints \$100/)
  assert.equal(item.practice.options[0], 'A Class 2 misdemeanor with a license suspension of 30 days to one year', 'the key is unchanged')
  const page14 = passageOn('sr22-penalty', 14)
  assert(page14.excerpts.some(entry => typeof entry === 'string' && /\$100 fine/.test(entry)), 'the printed $100 stays quoted')
  assert.equal(page14.source, 'https://sdlegislature.gov/Statutes/22-6-2')
  assert.equal(page14.updated, '2026-12-22')
  const update = page14.excerpts.find(entry => typeof entry === 'object')
  assert.equal(update.kind, 'explanation')
  assert.match(update.text, /SDCL 22-6-2/)
  assert.match(update.text, /\$500/)
})

test('correction 6: the crosswalk page label and evidence include p. 37 and p. 31, in content and coverage', () => {
  assert.equal(concept('crosswalk').pages, '31,37,61')
  assert(objectivesFor('crosswalk').length > 0)
  assert(objectivesFor('crosswalk').every(objective => objective.page === '31,37,61'))
  assert.deepEqual((evidence.crosswalk ?? []).map(entry => entry.page), [31, 37, 61])
  assert(passageOn('crosswalk', 37).excerpts.includes('You must yield to pedestrians entering or in a crosswalk. Not all crosswalks are marked.'))
  assert(passageOn('crosswalk', 31).excerpts.includes('Pedestrians, bicyclists, and other drivers who are still in the intersection'))
})

test('correction 7: the storm scene is tied to the slippery-road concept and cites p. 50', () => {
  const storm = chapters.flatMap(chapter => chapter.scenes).find(scene => scene.id === 'badlands-storm')
  assert(storm, 'the scene exists')
  assert.equal(storm.conceptId, 'hydroplaning')
  assert.equal(storm.clue, 'Reduce speed at the first sign of rain. Slippery roads take longer to stop on (p. 50).')
  assert.deepEqual(storm.evidence, [{ page: 50, excerpt: 'Reduce speed at the first sign of rain, snow, sleet, or ice.' }])
  assert(passageOn('hydroplaning', 50).excerpts.some(entry => excerptText(entry).includes('Reduce speed at the first sign of rain, snow, sleet, or ice.')), 'the quotation is cited on the concept')
  assert.doesNotMatch(JSON.stringify(storm), /hill|curve|rural-visibility/i)
})

test('correction 8: the four-second diagram no longer offers an option that the printed label can defend', () => {
  const item = concept('sight-distance')
  assert.equal(item.revision, 3)
  assert.deepEqual(item.practice.options, ['The following distance to the car ahead', 'The space beside the car in the next lane', 'The time to brake to a stop'])
  const prompt = resolveItem(item, recall, 'recall')
  assert.deepEqual(prompt.options, ['The following distance to the car ahead', 'The space beside the car in the next lane', 'The braking distance'])
  for (const options of [item.practice.options, prompt.options]) {
    assert.equal(options[0], 'The following distance to the car ahead', 'the key is unchanged')
    assert(!options.some(option => /can see|see ahead/i.test(option)), 'no option describes how far the driver can see')
  }
  assert(item.variant === undefined || !item.variant.options.some(option => /can see|see ahead/i.test(option)))
})

test('correction 9: all thirteen picture descriptions match the printed pictures, and every panel text matches', () => {
  const rules = [
    ['crosswalk', [/Three overhead views/, /UNMARKED CROSSWALK/], [/three marked/i]],
    ['stop-line', [/UNMARKED CROSSWALK/], [/three marked/i]],
    ['school-crossing-sign', [/five-sided/], [/diamond/i]],
    ['passing-bicyclist', [/car behind the bicyclist, travelling in the same direction/], [/opposite|oncoming|approaching/i]],
    ['marking-purpose', [/solid and a dashed yellow line/, /single dashed yellow line/], [/other direction/i]],
    ['do-not-enter-sign', [/Red circle on a white square/], [/red square/i]],
    ['route-markers', [/Interstate 90[\s\S]*U\.S\. 14[\s\S]*Hyde 45 County[\s\S]*reading 34/], [/state route marker and a county/i]],
    ['deer-scene', [/leaping across the road/], [/standing|shoulder/i]],
    ['motorcycle-blindspot', [/One overhead diagram/, /motorcycle in each blind spot/], [/two mirror-view|two diagrams/i]],
    ['flagger-paddles', [/Two flaggers, each holding an octagonal paddle/], [/intersection/i]],
    ['low-clearance-sign', [/arrow pointing up above/, /arrow pointing down below/], [/above a downward arrow/]],
    ['occupant-motion', [/side-impact/], []],
    ['steering', [/with no driver/], [/hands/i]],
    ['seat-position', [/reaching down to the seat adjustment control/], [/pedal/i]],
  ]
  for (const [id, required, forbidden] of rules) {
    const alt = figures[id]?.alt
    assert(alt, id + ' has a description')
    for (const pattern of required) assert.match(alt, pattern, id)
    for (const pattern of forbidden) assert.doesNotMatch(alt, pattern, id)
    const placement = figures[id].placement && placementById.get(figures[id].placement)
    if (placement) assert.equal(placement.panel, alt, id + ' panel text matches the description')
  }
  assert.equal(figures['stop-line'].alt, figures.crosswalk.alt, 'the two crops of the p. 37 picture agree')
  // The route markers are read left to right, so the stated order matters.
  assert(figures['route-markers'].alt.indexOf('Hyde 45 County') < figures['route-markers'].alt.indexOf('reading 34'), 'county marker before state marker')
})

test('the two panel texts found wrong while re-reading the pictures are corrected', () => {
  assert.equal(placementById.get('35.12').panel, figures['one-way'].alt)
  assert.match(placementById.get('35.12').panel, /arrow pointing right/)
  assert.doesNotMatch(placementById.get('35.12').panel, /left/)
  assert.equal(placementById.get('36.7').panel, figures['rest-area-sign'].alt)
  assert.match(placementById.get('36.7').panel, /REST AREA 1 MILE/)
  assert.doesNotMatch(placementById.get('36.7').panel, /symbol|picnic|tent/i)
})

test('the do-not-enter lesson no longer teaches advice the manual does not print', () => {
  const lesson = concept('do-not-enter-sign').lesson
  assert.match(lesson, /Do Not Enter sign marks a road that must not be entered/)
  assert.doesNotMatch(lesson, /back out/i)
  assert.equal(concept('motorcycle-blindspot').practice.prompt, 'What does the mirror diagram show beside the car?')
})

test('the page labels now include the page of the picture shown, with a quotation from each added page', () => {
  const expected = { deer: '33,50', 'slow-triangle': '36,65', 'bicycle-gap': '46,52,62', 'truck-blind': '56,63', 'roundabout-exit': '39,40', 'occupant-motion': '26,59', crosswalk: '31,37,61' }
  for (const [id, pages] of Object.entries(expected)) {
    assert.equal(concept(id).pages, pages, id + ' label')
    assert(objectivesFor(id).length > 0, id + ' has a coverage objective')
    for (const objective of objectivesFor(id)) assert.equal(objective.page, pages, id + ' coverage label')
    for (const page of pages.split(',').map(Number)) {
      const entry = passageOn(id, page)
      if (id === 'bicycle-gap' && page === 62) continue
      assert(entry && entry.excerpts.length > 0, id + ' has a quotation from p. ' + page)
    }
  }
})

test('the p. 68 review pictures stay linked to their concepts; their labels stay within the validator’s page range', () => {
  const review = placements.filter(placement => placement.page === 68)
  assert.deepEqual(review.map(placement => [placement.id, placement.concept]), [['68.1', 'divided-highway-begins'], ['68.2', 'sharp-curve-sign']])
  assert(review.every(placement => placement.status === 'instructional' && placement.asset))
  for (const id of ['divided-highway-begins', 'sharp-curve-sign']) assert(!concept(id).pages.split(',').includes('68'), id + ' keeps its numbered-page label')
})

test('revisions: only the questions whose teaching meaning changed were revised', () => {
  const changed = Object.entries(revisionAt0140).filter(([id, revision]) => concept(id).revision !== revision).map(([id]) => id).sort()
  assert.deepEqual(changed, ['minor-suspension-30-days', 'occupant-motion', 'sight-distance'])
  assert.equal(concept('minor-suspension-30-days').revision, 4)
  assert.equal(concept('occupant-motion').revision, 2)
  assert.equal(concept('sight-distance').revision, 3)
})

function progressSavedAt0140() {
  const at = Date.UTC(2026, 11, 20, 15)
  const attempt = (conceptId, mode, sessionId, correct = true) => ({
    conceptId, revision: revisionAt0140[conceptId] ?? concept(conceptId).revision, kind: 'practice', mode, sessionId, at, correct, selected: correct ? 0 : 1,
  })
  const ids = Object.keys(revisionAt0140)
  return {
    ...emptyProgress(),
    attempts: [...ids.map(id => attempt(id, 'quiz', 'saved-quiz')), attempt('following', 'quiz', 'saved-quiz', false)],
    completed: [{ id: 'saved-quiz', mode: 'quiz', at, score: ids.length, total: ids.length + 1 }],
  }
}

test('saved attempts keep their original grade: a changed question is not re-graded, it is no longer counted', () => {
  const saved = progressSavedAt0140()
  const before = JSON.stringify(saved)
  const readiness = evaluateReadiness(saved, content.concepts, content.sections, Date.UTC(2026, 11, 22))
  const attemptedIn = section => readiness.chapterScores.find(score => score.id === section).attempted
  // Revised questions drop out of the section tally, so their old answers cannot be graded against the new key.
  const sectionOf = id => concept(id).section
  const counted = id => saved.attempts.filter(attempt => attempt.conceptId === id && attempt.revision === concept(id).revision).length
  assert.equal(counted('occupant-motion'), 0)
  assert.equal(counted('sight-distance'), 0)
  assert.equal(counted('minor-suspension-30-days'), 0)
  for (const id of ['steering', 'seat-position', 'sr22-penalty', 'crosswalk', 'do-not-enter-sign', 'motorcycle-blindspot', 'hydroplaning']) {
    assert.equal(counted(id), 1, id + ' progress is preserved')
  }
  const distinct = section => new Set(saved.attempts.filter(attempt => sectionOf(attempt.conceptId) === section && attempt.revision === concept(attempt.conceptId).revision).map(attempt => attempt.conceptId)).size
  for (const { id } of content.sections) assert.equal(attemptedIn(id), Math.min(5, distinct(id)), id + ' tally counts only current-revision attempts')
  assert.equal(JSON.stringify(saved), before, 'evaluating never rewrites the saved attempts')
  for (const attempt of saved.attempts.filter(item => item.conceptId === 'occupant-motion')) {
    assert.equal(attempt.revision, 1, 'the saved row keeps the revision it was answered under')
    assert.equal(attempt.correct, true, 'the saved row keeps its original result')
  }
})

test('a new answer to a revised question is counted at the new revision', () => {
  const saved = progressSavedAt0140()
  const now = Date.UTC(2026, 11, 23)
  const answered = { ...saved, attempts: [...saved.attempts, { conceptId: 'occupant-motion', revision: 2, kind: 'practice', mode: 'quiz', sessionId: 'new', at: now - 1000, correct: true, selected: 0 }] }
  const section = concept('occupant-motion').section
  const tally = progress => evaluateReadiness(progress, content.concepts, content.sections, now).chapterScores.find(score => score.id === section).attempted
  assert.equal(tally(answered), tally(saved) + 1)
})

test('restoring a backup drops a paused run holding a revised question and keeps every other saved record', () => {
  const saved = progressSavedAt0140()
  const revisionFor = id => byId.get(id)?.revision
  const item = (conceptId, revision) => ({ conceptId, revision, kind: 'practice', phase: 'teach' })
  const stale = { id: 'stale', title: 'Before You Drive', mode: 'lesson', cursor: 0, items: [item('steering', 1), item('occupant-motion', 1)], answers: [null, null] }
  const dropped = restoreCompatible({ ...saved, run: stale }, revisionFor)
  assert.equal(dropped.pausedActivityUpdated, true)
  assert.equal(dropped.progress.run, null)
  assert.deepEqual(dropped.progress.attempts, saved.attempts, 'attempts are untouched')
  assert.deepEqual(dropped.progress.completed, saved.completed, 'completed sessions are untouched')

  const sight = { ...stale, items: [item('sight-distance', 2)], answers: [null] }
  assert.equal(restoreCompatible({ ...saved, run: sight }, revisionFor).progress.run, null, 'the old sight-distance revision is replaced too')

  const minor = { ...stale, items: [item('minor-suspension-30-days', 3)], answers: [null] }
  assert.equal(restoreCompatible({ ...saved, run: minor }, revisionFor).progress.run, null, 'the old minor-suspension revision is replaced too')

  const unchanged = { ...stale, items: [item('steering', 1), item('crosswalk', 1), item('sr22-penalty', 1)], answers: [null, null, null] }
  const kept = restoreCompatible({ ...saved, run: unchanged }, revisionFor)
  assert.equal(kept.pausedActivityUpdated, false, 'a run whose questions kept their revision resumes')
  assert.deepEqual(kept.progress.run, unchanged)
})
