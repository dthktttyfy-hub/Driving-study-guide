import assert from 'node:assert/strict'
import test from 'node:test'
import { emptyProgress } from '../src/state/model.ts'
import { decodeBackup, encodeBackup, hasProgress } from '../src/state/backup.ts'
import { beginChapter, campaignStatus, continueStory, saveStoryChoice, validCampaign } from '../src/story/campaign.ts'
import { chapters } from '../src/story/chapters.ts'

const library = chapters.find(chapter => chapter.id === 'library-trip')
const [first, second, third] = library.scenes

function answer(progress, token, choice, nextToken) {
  return saveStoryChoice(progress, token, choice, nextToken)
}

test('legacy backups start with the library route and retain standalone progress', () => {
  const progress = { ...emptyProgress(), run: {
    id: 'lesson', mode: 'lesson', title: 'Lesson', cursor: 0,
    items: [{ conceptId: 'crosswalk', revision: 1, kind: 'practice' }], answers: [null],
  } }
  const restored = decodeBackup(encodeBackup(progress, 1), 1).progress
  assert.deepEqual(campaignStatus(restored.campaign).unlocked.map(chapter => chapter.id), ['library-trip'])
  const started = beginChapter(restored, 'library-trip', 'start')
  assert.deepEqual(started.run, progress.run)
  assert.equal(hasProgress(beginChapter(emptyProgress(), 'library-trip', 'start')), true)
  assert.equal(started.campaign.checkpoint.stage, 'scene')
  assert.equal(started.campaign.checkpoint.decisionId, first.id)
})

test('campaign transactions reject stale choices and award the route patch once across replays', () => {
  let progress = beginChapter(emptyProgress(), 'library-trip', 'start')
  assert.equal(beginChapter(progress, 'library-trip', 'duplicate-start'), progress)
  const answered = answer(progress, 'start', 1, 'wrong')
  assert.equal(answered.campaign.checkpoint.lastChoice, 1)
  assert.equal(answer(answered, 'start', 0, 'stale-tab'), answered)
  progress = continueStory(answered, 'wrong', 'retry')
  assert.equal(progress.campaign.checkpoint.decisionId, first.id)
  assert.equal(progress.campaign.checkpoint.lastChoice, null)
  assert.equal(progress.campaign.checkpoint.stage, 'scene')

  assert.equal(answer(progress, 'start', 0, 'stale-tab'), progress)
  progress = answer(progress, 'retry', 0, 'right')
  progress = continueStory(progress, 'right', 'second')
  assert.equal(progress.campaign.checkpoint.decisionId, second.id)

  progress = answer(progress, 'second', 2, 'wrong-second')
  progress = continueStory(progress, 'wrong-second', 'retry-second')
  assert.equal(progress.campaign.checkpoint.decisionId, second.id)
  progress = answer(progress, 'retry-second', 0, 'right-second')
  progress = continueStory(progress, 'right-second', 'third')
  assert.equal(progress.campaign.checkpoint.decisionId, third.id)

  progress = answer(progress, 'third', 0, 'right-third')
  progress = continueStory(progress, 'right-third', 'debrief')
  assert.equal(progress.campaign.checkpoint.stage, 'debrief')
  assert.equal(progress.campaign.checkpoint.decisionId, third.id)
  assert.equal(progress.campaign.checkpoint.lastChoice, null)
  assert.equal(continueStory(progress, 'right-third', 'stale-finish'), progress)

  const debriefToken = progress.campaign.checkpoint.token
  progress = continueStory(progress, debriefToken, 'finish')
  assert.equal(progress.campaign.checkpoint, null)
  assert.equal(continueStory(progress, debriefToken, 'duplicate-finish'), progress)
  assert.deepEqual(campaignStatus(progress.campaign).unlocked.map(chapter => chapter.id), ['library-trip', 'prairie-highway'])
  assert.deepEqual(campaignStatus(progress.campaign).rewards.map(reward => reward.id), ['library-route-patch'])

  progress = beginChapter(progress, 'library-trip', 'replay')
  progress = answer(progress, 'replay', 0, 'replay-right')
  progress = continueStory(progress, 'replay-right', 'replay-second')
  progress = answer(progress, 'replay-second', 0, 'replay-last')
  progress = continueStory(progress, 'replay-last', 'replay-third')
  progress = answer(progress, 'replay-third', 0, 'replay-finish')
  progress = continueStory(progress, 'replay-finish', 'replay-debrief')
  progress = continueStory(progress, 'replay-debrief', 'replay-complete')
  assert.deepEqual(progress.campaign.completed, ['library-trip'])
  assert.equal(campaignStatus(progress.campaign).rewards.length, 1)
  assert.deepEqual(progress.attempts, [])
  assert.deepEqual(progress.completed, [])
})

test('campaign backups keep the last choice and reject impossible checkpoints or completions', () => {
  const progress = answer(beginChapter(emptyProgress(), 'library-trip', 'start'), 'start', 2, 'answered')
  assert.deepEqual(decodeBackup(encodeBackup(progress, 1), 1).progress, progress)
  assert.equal(progress.campaign.checkpoint.stage, 'scene')
  for (const campaign of [
    { ...progress.campaign, completed: ['library-trip', 'library-trip'] },
    { ...progress.campaign, completed: ['prairie-highway'] },
    { ...progress.campaign, completed: ['library-trip', 'badlands-weather'] },
    { ...progress.campaign, checkpoint: { ...progress.campaign.checkpoint, chapterId: 'prairie-highway' } },
    { ...progress.campaign, checkpoint: { ...progress.campaign.checkpoint, decisionId: 'unknown-decision' } },
    { ...progress.campaign, checkpoint: { ...progress.campaign.checkpoint, stage: 'debrief', lastChoice: 2 } },
    { ...progress.campaign, checkpoint: { ...progress.campaign.checkpoint, stage: 'unknown' } },
  ]) {
    assert.throws(() => decodeBackup(encodeBackup({ ...progress, campaign }, 1), 1), /damaged or inconsistent/)
  }
})

test('debrief checkpoints only complete from the chapter’s last scene', () => {
  const progress = beginChapter(emptyProgress(), 'library-trip', 'start')
  const checkpoint = {
    ...progress.campaign.checkpoint, token: 'debrief', stage: 'debrief',
    decisionId: first.id, lastChoice: null,
  }
  const forged = { ...progress, campaign: { ...progress.campaign, checkpoint } }
  assert.equal(validCampaign(forged.campaign), false)
  assert.throws(() => decodeBackup(encodeBackup(forged, 1), 1), /damaged or inconsistent/)
  assert.equal(continueStory(forged, 'debrief', 'finish'), forged)

  const lastScene = { ...checkpoint, decisionId: third.id }
  const current = { ...progress, campaign: { ...progress.campaign, checkpoint: lastScene } }
  assert.equal(validCampaign(current.campaign), true)
  const finished = continueStory(current, 'debrief', 'finish')
  assert.equal(finished.campaign.checkpoint, null)
  assert.deepEqual(finished.campaign.completed, ['library-trip'])
})

test('later chapter checkpoints and completions survive a backup round trip', () => {
  let progress = emptyProgress()
  for (const chapter of chapters.slice(0, 2)) {
    progress = beginChapter(progress, chapter.id, chapter.id + ':start')
    for (const scene of chapter.scenes) {
      const checkpoint = progress.campaign.checkpoint
      progress = answer(progress, checkpoint.token, 0, scene.id + ':right')
      progress = continueStory(progress, scene.id + ':right', scene.id + ':next')
    }
    progress = continueStory(progress, progress.campaign.checkpoint.token, chapter.id + ':done')
  }

  progress = beginChapter(progress, 'badlands-weather', 'badlands-start')
  for (const scene of chapters[2].scenes.slice(0, 3)) {
    const checkpoint = progress.campaign.checkpoint
    assert.equal(checkpoint.decisionId, scene.id)
    progress = answer(progress, checkpoint.token, 0, scene.id + ':right')
    progress = continueStory(progress, scene.id + ':right', scene.id + ':next')
  }
  const answered = answer(progress, progress.campaign.checkpoint.token, 1, 'finale-wrong')
  const restored = decodeBackup(encodeBackup(answered, 1), 1).progress
  assert.deepEqual(restored, answered)
  assert.equal(restored.campaign.checkpoint.decisionId, 'badlands-finale')
  assert.equal(restored.campaign.checkpoint.lastChoice, 1)

  let resumed = continueStory(restored, restored.campaign.checkpoint.token, 'finale-retry')
  assert.equal(resumed.campaign.checkpoint.decisionId, 'badlands-finale')
  assert.equal(resumed.campaign.checkpoint.lastChoice, null)
  resumed = answer(resumed, 'finale-retry', 0, 'finale-right')
  resumed = continueStory(resumed, 'finale-right', 'finale-debrief')
  assert.equal(resumed.campaign.checkpoint.stage, 'debrief')
  resumed = continueStory(resumed, resumed.campaign.checkpoint.token, 'finale-done')
  assert.deepEqual(resumed.campaign.completed, ['library-trip', 'prairie-highway', 'badlands-weather'])
})

test('legacy checkpoints without a stage validate and resume as scene checkpoints', () => {
  const progress = answer(beginChapter(emptyProgress(), 'library-trip', 'start'), 'start', 1, 'wrong')
  const legacy = {
    ...progress,
    campaign: { ...progress.campaign, checkpoint: {
      token: 'legacy-token', chapterId: 'library-trip', decisionId: first.id, lastChoice: 1,
    } },
  }
  assert.equal(validCampaign(legacy.campaign), true)
  assert.deepEqual(decodeBackup(encodeBackup(legacy, 1), 1).progress, legacy)
  const resumed = continueStory(legacy, 'legacy-token', 'retry')
  assert.equal(resumed.campaign.checkpoint.decisionId, first.id)
  assert.equal(resumed.campaign.checkpoint.lastChoice, null)
  assert.equal(resumed.campaign.checkpoint.stage, 'scene')
})
