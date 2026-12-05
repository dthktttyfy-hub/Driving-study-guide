import assert from 'node:assert/strict'
import test from 'node:test'
import { emptyProgress } from '../src/state/model.ts'
import { decodeBackup, encodeBackup } from '../src/state/backup.ts'
import { beginChapter, continueStory, equipPatch, readCollection, validCampaign } from '../src/story/campaign.ts'
import { chapters } from '../src/story/chapters.ts'
import { collectionItems, collectionState, itemArtKey, notebookClues } from '../src/story/collection.ts'
import { learningRewards } from '../src/study/rewards.ts'

const library = chapters[0]
const prairie = chapters[1]
const badlands = chapters[2]

test('the field kit lists one collectible per chapter with its art, source, effect and unlock text', () => {
  const items = collectionItems()
  assert.deepEqual(items.map(item => item.id), ['library-route-patch', 'observation-notebook', 'badlands-weather-patch'])
  assert.deepEqual(items.map(item => item.kind), ['patch', 'tool', 'patch'])
  assert.deepEqual(items.map(item => item.chapterId), ['library-trip', 'prairie-highway', 'badlands-weather'])
  for (const item of items) {
    assert(item.title.trim())
    assert(item.description.trim())
    assert.match(item.source, /^Earned on the trip to /)
    assert(item.effect.trim())
    assert.match(item.unlock, /^Finish the trip to /)
  }
  assert.equal(itemArtKey(items[0]), 'patch-library')
  assert.equal(itemArtKey(items[1]), 'notebook')
  assert.equal(itemArtKey(items[2]), 'patch-badlands')
})

test('collection state marks earned items and equips only an earned patch', () => {
  const fresh = collectionState(undefined)
  assert.deepEqual(fresh.items.map(item => item.earned), [false, false, false])
  assert.equal(fresh.equipped, null)

  const completed = { ...emptyProgress(), campaign: { completed: ['library-trip'], checkpoint: null } }
  const state = collectionState(completed.campaign)
  assert.deepEqual(state.items.map(item => item.earned), [true, false, false])
  assert.equal(state.equipped, null)

  const equipped = equipPatch(completed, 'library-route-patch')
  assert.equal(readCollection(equipped.campaign).equippedPatch, 'library-route-patch')
  assert.equal(collectionState(equipped.campaign).equipped.id, 'library-route-patch')
  assert.equal(equipPatch(equipped, 'library-route-patch'), equipped)
  assert.equal(equipPatch(equipped, 'observation-notebook'), equipped)
  assert.equal(equipPatch(equipped, 'badlands-weather-patch'), equipped)
  assert.equal(equipPatch(equipped, 'unknown-patch'), equipped)

  const cleared = equipPatch(equipped, null)
  assert.equal(readCollection(cleared.campaign).equippedPatch, null)
  assert.equal(equipPatch(cleared, null), cleared)
})

test('a later patch can be equipped once its chapter is completed', () => {
  const completed = { ...emptyProgress(), campaign: { completed: ['library-trip', 'prairie-highway', 'badlands-weather'], checkpoint: null } }
  const equipped = equipPatch(completed, 'badlands-weather-patch')
  assert.equal(readCollection(equipped.campaign).equippedPatch, 'badlands-weather-patch')
  const switched = equipPatch(equipped, 'library-route-patch')
  assert.equal(readCollection(switched.campaign).equippedPatch, 'library-route-patch')
})

test('equipping a patch never writes attempts, completions, run state or rewards', () => {
  const completed = { ...emptyProgress(), campaign: { completed: ['library-trip'], checkpoint: null } }
  const equipped = equipPatch(completed, 'library-route-patch')
  assert.deepEqual(equipped.attempts, completed.attempts)
  assert.deepEqual(equipped.completed, completed.completed)
  assert.equal(equipped.run, completed.run)
  assert.deepEqual(learningRewards(equipped), learningRewards(completed))
})

test('finishing or replaying a trip preserves the equipped patch and skill history', () => {
  const collection = {
    equippedPatch: 'library-route-patch',
    tried: ['hazard-scan'],
    assists: [{ chapterId: 'library-trip', decisionId: 'library-crosswalk', skill: 'hazard-scan' }],
  }
  const checkpoint = {
    token: 'prairie-debrief', chapterId: 'prairie-highway', decisionId: 'prairie-gravel',
    lastChoice: null, stage: 'debrief',
  }
  const progress = { ...emptyProgress(), campaign: { completed: ['library-trip'], checkpoint, collection } }
  const finished = continueStory(progress, checkpoint.token, 'finished')
  assert.deepEqual(finished.campaign, { completed: ['library-trip', 'prairie-highway'], checkpoint: null, collection })
  const replay = { ...finished, campaign: { ...finished.campaign, checkpoint } }
  assert.deepEqual(continueStory(replay, checkpoint.token, 'replayed'), finished)
  assert.deepEqual(decodeBackup(encodeBackup(finished, 1), 1).progress, finished)
})

test('the notebook collects clues from completed chapters and the trip being played', () => {
  const finished = { completed: ['library-trip', 'prairie-highway'], checkpoint: null }
  const clues = notebookClues(finished)
  assert.equal(clues.length, 6)
  assert(clues.some(clue => clue.clue.includes('deer near the shoulder') || clue.clue.includes('Deer are most active')))
  assert(clues.some(clue => clue.clue.includes('walk out between parked vehicles') || clue.clue.includes('walk out between these vehicles')))

  const midFinale = beginChapter(
    { ...emptyProgress(), campaign: { completed: ['library-trip', 'prairie-highway'], checkpoint: null } },
    'badlands-weather', 'badlands-start',
  )
  const midClues = notebookClues({ ...midFinale.campaign, checkpoint: { ...midFinale.campaign.checkpoint, decisionId: 'badlands-wet', token: 'wet' } })
  assert.equal(midClues.length, 8)
  assert(midClues.some(clue => clue.sceneId === 'badlands-storm'))
  assert(midClues.some(clue => clue.sceneId === 'badlands-fog'))

  const replay = { completed: ['library-trip', 'prairie-highway', 'badlands-weather'], checkpoint: {
    token: 'replay', chapterId: 'badlands-weather', decisionId: 'badlands-finale', lastChoice: null, stage: 'scene',
  } }
  const replayClues = notebookClues(replay)
  assert.equal(replayClues.length, 10)
  assert.equal(new Set(replayClues.map(clue => clue.sceneId)).size, 10)
})

test('collection state survives a backup round trip', () => {
  const completed = { ...emptyProgress(), campaign: { completed: ['library-trip'], checkpoint: null } }
  const equipped = equipPatch(completed, 'library-route-patch')
  const restored = decodeBackup(encodeBackup(equipped, 1), 1).progress
  assert.deepEqual(restored, equipped)
  assert.equal(readCollection(restored.campaign).equippedPatch, 'library-route-patch')
})

test('impossible kit state is rejected before it replaces progress', () => {
  const completed = { ...emptyProgress(), campaign: { completed: ['library-trip'], checkpoint: null } }
  const equipped = equipPatch(completed, 'library-route-patch')
  const collection = readCollection(equipped.campaign)
  for (const bad of [
    { ...collection, equippedPatch: 'observation-notebook' },
    { ...collection, equippedPatch: 'badlands-weather-patch' },
    { ...collection, equippedPatch: 'unknown-patch' },
    { ...collection, equippedPatch: 42 },
  ]) {
    const campaign = { ...equipped.campaign, collection: bad }
    assert.equal(validCampaign(campaign), false)
    assert.throws(() => decodeBackup(encodeBackup({ ...equipped, campaign }, 1), 1), /damaged or inconsistent/)
  }
})

test('the chapter rewards stay released IDs with their kinds', () => {
  assert.equal(library.reward.id, 'library-route-patch')
  assert.equal(prairie.reward.id, 'observation-notebook')
  assert.equal(badlands.reward.id, 'badlands-weather-patch')
})
