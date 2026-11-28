import assert from 'node:assert/strict'
import test from 'node:test'
import { emptyProgress } from '../src/state/model.ts'
import { decodeBackup, encodeBackup, hasProgress } from '../src/state/backup.ts'
import { beginChapter, campaignStatus, continueStory, saveStoryChoice } from '../src/story/campaign.ts'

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
})

test('campaign transactions reject stale choices and award the route patch once across replays', () => {
  let progress = beginChapter(emptyProgress(), 'library-trip', 'start')
  assert.equal(beginChapter(progress, 'library-trip', 'duplicate-start'), progress)
  progress = saveStoryChoice(progress, 'start', 1, 'wrong')
  assert.equal(saveStoryChoice(progress, 'start', 0, 'stale-tab'), progress)
  progress = continueStory(progress, 'wrong', 'retry')
  assert.equal(progress.campaign.checkpoint.decisionId, 'library-crosswalk')
  assert.equal(saveStoryChoice(progress, 'start', 0, 'stale-tab'), progress)
  progress = saveStoryChoice(progress, 'retry', 0, 'right')
  progress = continueStory(progress, 'right', 'second')
  progress = saveStoryChoice(progress, 'second', 0, 'last')
  progress = continueStory(progress, 'last', 'finish')
  assert.equal(continueStory(progress, 'last', 'duplicate-finish'), progress)
  assert.deepEqual(campaignStatus(progress.campaign).unlocked.map(chapter => chapter.id), ['library-trip', 'prairie-highway'])
  assert.deepEqual(campaignStatus(progress.campaign).rewards.map(reward => reward.id), ['library-route-patch'])

  progress = beginChapter(progress, 'library-trip', 'replay')
  progress = saveStoryChoice(progress, 'replay', 0, 'replay-right')
  progress = continueStory(progress, 'replay-right', 'replay-second')
  progress = saveStoryChoice(progress, 'replay-second', 0, 'replay-last')
  progress = continueStory(progress, 'replay-last', 'replay-finish')
  assert.deepEqual(progress.campaign.completed, ['library-trip'])
  assert.equal(campaignStatus(progress.campaign).rewards.length, 1)
  assert.deepEqual(progress.attempts, [])
  assert.deepEqual(progress.completed, [])
})

test('campaign backups keep the last choice and reject impossible checkpoints or completions', () => {
  const progress = saveStoryChoice(beginChapter(emptyProgress(), 'library-trip', 'start'), 'start', 2, 'answered')
  assert.deepEqual(decodeBackup(encodeBackup(progress, 1), 1).progress, progress)
  for (const campaign of [
    { ...progress.campaign, completed: ['library-trip', 'library-trip'] },
    { ...progress.campaign, completed: ['prairie-highway'] },
    { ...progress.campaign, checkpoint: { ...progress.campaign.checkpoint, chapterId: 'prairie-highway' } },
    { ...progress.campaign, checkpoint: { ...progress.campaign.checkpoint, decisionId: 'unknown-decision' } },
  ]) {
    assert.throws(() => decodeBackup(encodeBackup({ ...progress, campaign }, 1), 1), /damaged or inconsistent/)
  }
})
