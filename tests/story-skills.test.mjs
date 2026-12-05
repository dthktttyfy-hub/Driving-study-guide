import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { emptyProgress } from '../src/state/model.ts'
import { decodeBackup, encodeBackup } from '../src/state/backup.ts'
import { beginChapter, continueStory, readCollection, saveStoryChoice, trySkill, useSkill, validCampaign } from '../src/story/campaign.ts'
import { chapters } from '../src/story/chapters.ts'
import { masteredConcepts, skills, skillProgress, supportsSkill } from '../src/story/skills.ts'
import { learningRewards } from '../src/study/rewards.ts'

const content = JSON.parse(readFileSync(new URL('../src/curriculum/content.json', import.meta.url), 'utf8'))
const hazard = skills.find(skill => skill.id === 'hazard-scan')
const coach = skills.find(skill => skill.id === 'replay-coach')
const library = chapters[0]
const fillerIds = content.concepts.map(concept => concept.id)
  .filter(id => !['crosswalk', 'back-up', 'scan', 'equal-arrival', 'following', 'slick-space'].includes(id))

let clock = 1_700_000_000_000
function attempt(conceptId, extra = {}) {
  return {
    conceptId, revision: 1, kind: 'practice', sessionId: 'study-' + conceptId,
    mode: 'lesson', selected: 0, correct: true, at: clock++, ...extra,
  }
}

/** A learner at the exact level a skill asks for, with every concept mastered. */
function withLevel(skill) {
  const total = 10 * (skill.level - 1)
  const concepts = [...skill.concepts, ...fillerIds.filter(id => !skill.concepts.includes(id)).slice(0, total - skill.concepts.length)]
  return { ...emptyProgress(), attempts: concepts.map(id => attempt(id)) }
}

test('Hazard Scan unlocks at level 2 with its three observation concepts mastered', () => {
  const below = { ...emptyProgress(), attempts: [...hazard.concepts.map(id => attempt(id)), ...fillerIds.slice(0, 6).map(id => attempt(id))] }
  const state = skillProgress(below, hazard)
  assert.equal(state.level, 1)
  assert.equal(state.masteredCount, 3)
  assert.equal(state.earned, false)
  assert.equal(skillProgress(withLevel(hazard), hazard).earned, true)
})

test('Replay Coach unlocks at level 3 with its three concepts mastered', () => {
  const belowLevel = { ...emptyProgress(), attempts: [...coach.concepts.map(id => attempt(id)), ...fillerIds.slice(0, 16).map(id => attempt(id))] }
  assert.equal(skillProgress(belowLevel, coach).level, 2)
  assert.equal(skillProgress(belowLevel, coach).earned, false)

  const missing = { ...withLevel(coach), attempts: withLevel(coach).attempts.map(entry =>
    entry.conceptId === 'following' ? attempt('replacement-concept') : entry) }
  const missingState = skillProgress(missing, coach)
  assert.equal(missingState.level, 3)
  assert.equal(missingState.masteredCount, 2)
  assert.equal(missingState.earned, false)

  assert.equal(skillProgress(withLevel(coach), coach).earned, true)
})

test('retries and diagnostic answers never master a concept', () => {
  const progress = { ...emptyProgress(), attempts: [
    attempt('crosswalk', { retry: true }),
    attempt('back-up', { mode: 'diagnostic' }),
    attempt('scan', { correct: false, selected: 1 }),
  ] }
  const mastered = masteredConcepts(progress)
  assert.equal(mastered.has('crosswalk'), false)
  assert.equal(mastered.has('back-up'), false)
  assert.equal(mastered.has('scan'), false)
  assert.equal(skillProgress(progress, hazard).masteredCount, 0)
})

test('trySkill only records an earned, untried ability and repeated claims do nothing', () => {
  const unearned = { ...emptyProgress(), campaign: { completed: [], checkpoint: null } }
  assert.equal(trySkill(unearned, 'hazard-scan'), unearned)

  const earned = { ...withLevel(hazard), campaign: { completed: [], checkpoint: null } }
  const tried = trySkill(earned, 'hazard-scan')
  assert.deepEqual(readCollection(tried.campaign).tried, ['hazard-scan'])
  assert.equal(trySkill(tried, 'hazard-scan'), tried)

  // A learner who has never opened Story Mode still records the trial.
  const fresh = withLevel(hazard)
  const freshTried = trySkill(fresh, 'hazard-scan')
  assert.deepEqual(readCollection(freshTried.campaign).tried, ['hazard-scan'])
  assert.equal(freshTried.campaign.completed.length, 0)
})

test('useSkill records one assist and the trial on a supported scene only', () => {
  const base = { ...withLevel(hazard), campaign: { completed: [], checkpoint: null } }
  const started = beginChapter(base, 'library-trip', 'start')
  const token = started.campaign.checkpoint.token

  const assisted = useSkill(started, token, 'hazard-scan')
  assert.notEqual(assisted, started)
  assert.deepEqual(readCollection(assisted.campaign).assists, [
    { chapterId: 'library-trip', decisionId: 'library-crosswalk', skill: 'hazard-scan' },
  ])
  assert.deepEqual(readCollection(assisted.campaign).tried, ['hazard-scan'])
  assert.equal(useSkill(assisted, token, 'hazard-scan'), assisted)
  assert.equal(useSkill(started, 'stale-token', 'hazard-scan'), started)

  const junction = (() => {
    let progress = saveStoryChoice(started, token, 0, 'right')
    return continueStory(progress, 'right', 'junction')
  })()
  assert.equal(junction.campaign.checkpoint.decisionId, 'library-junction')
  assert.equal(useSkill(junction, junction.campaign.checkpoint.token, 'hazard-scan'), junction)

  const unearned = beginChapter({ ...emptyProgress(), campaign: { completed: [], checkpoint: null } }, 'library-trip', 'start')
  assert.equal(useSkill(unearned, unearned.campaign.checkpoint.token, 'hazard-scan'), unearned)
})

test('Hazard Scan requires an unanswered decision and Replay Coach requires an answer', () => {
  const scanStart = beginChapter(withLevel(hazard), 'library-trip', 'start')
  const scanAnswered = saveStoryChoice(scanStart, 'start', 0, 'answered')
  assert.equal(useSkill(scanAnswered, 'answered', 'hazard-scan'), scanAnswered)

  const coachStart = beginChapter(withLevel(coach), 'library-trip', 'start')
  assert.equal(useSkill(coachStart, 'start', 'replay-coach'), coachStart)
  const coachAnswered = saveStoryChoice(coachStart, 'start', 0, 'answered')
  assert.deepEqual(readCollection(useSkill(coachAnswered, 'answered', 'replay-coach').campaign).tried, ['replay-coach'])
})

test('a debrief checkpoint refuses skill use', () => {
  const base = { ...withLevel(hazard), campaign: { completed: [], checkpoint: null } }
  let progress = beginChapter(base, 'library-trip', 'start')
  for (const scene of library.scenes) {
    const checkpoint = progress.campaign.checkpoint
    progress = saveStoryChoice(progress, checkpoint.token, 0, scene.id + ':right')
    progress = continueStory(progress, scene.id + ':right', scene.id + ':next')
  }
  assert.equal(progress.campaign.checkpoint.stage, 'debrief')
  assert.equal(useSkill(progress, progress.campaign.checkpoint.token, 'hazard-scan'), progress)
})

test('assisted decisions never write attempts, completions, run state or rewards', () => {
  const base = { ...withLevel(hazard), campaign: { completed: [], checkpoint: null } }
  const started = beginChapter(base, 'library-trip', 'start')
  const assisted = useSkill(started, started.campaign.checkpoint.token, 'hazard-scan')
  assert.deepEqual(assisted.attempts, started.attempts)
  assert.deepEqual(assisted.completed, started.completed)
  assert.equal(assisted.run, started.run)
  assert.deepEqual(learningRewards(assisted), learningRewards(started))
})

test('skills, trials and assists survive a backup round trip', () => {
  const base = { ...withLevel(hazard), campaign: { completed: [], checkpoint: null } }
  const started = beginChapter(base, 'library-trip', 'start')
  const assisted = useSkill(started, started.campaign.checkpoint.token, 'hazard-scan')
  const restored = decodeBackup(encodeBackup(assisted, 1), 1).progress
  assert.deepEqual(restored, assisted)
  assert.deepEqual(readCollection(restored.campaign).assists, readCollection(assisted.campaign).assists)
})

test('damaged or impossible collection state is rejected before it replaces progress', () => {
  const base = { ...withLevel(hazard), campaign: { completed: [], checkpoint: null } }
  const started = beginChapter(base, 'library-trip', 'start')
  const assisted = useSkill(started, started.campaign.checkpoint.token, 'hazard-scan')
  const collection = readCollection(assisted.campaign)
  for (const bad of [
    { ...collection, tried: ['unknown-skill'] },
    { ...collection, tried: ['hazard-scan', 'hazard-scan'] },
    { ...collection, assists: [{ chapterId: 'badlands-weather', decisionId: 'badlands-storm', skill: 'hazard-scan' }] },
    { ...collection, assists: [{ chapterId: 'library-trip', decisionId: 'unknown-decision', skill: 'hazard-scan' }] },
    { ...collection, assists: [{ chapterId: 'library-trip', decisionId: 'library-junction', skill: 'hazard-scan' }] },
    { ...collection, assists: [collection.assists[0], collection.assists[0]] },
  ]) {
    const campaign = { ...assisted.campaign, collection: bad }
    assert.equal(validCampaign(campaign), false)
    assert.throws(() => decodeBackup(encodeBackup({ ...assisted, campaign }, 1), 1), /damaged or inconsistent/)
  }
})

test('Hazard Scan is scoped to clue scenes while Replay Coach can compare any decision', () => {
  const crosswalk = library.scenes[0]
  const junction = library.scenes[1]
  assert.equal(supportsSkill(crosswalk, 'hazard-scan'), true)
  assert.equal(supportsSkill(junction, 'hazard-scan'), false)
  assert.equal(supportsSkill(crosswalk, 'replay-coach'), true)
  assert.equal(supportsSkill(junction, 'replay-coach'), true)
})
