import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { emptyProgress } from '../src/state/model.ts'
import { decodeBackup, encodeBackup } from '../src/state/backup.ts'
import { beginChapter, campaignStatus, continueStory, saveStoryChoice, validCampaign } from '../src/story/campaign.ts'
import { chapters, nextChapter } from '../src/story/chapters.ts'

const content = JSON.parse(readFileSync(new URL('../src/curriculum/content.json', import.meta.url), 'utf8'))
const manual = JSON.parse(readFileSync(new URL('../src/curriculum/manual-text.json', import.meta.url), 'utf8'))
const knowledge = JSON.parse(readFileSync(new URL('../src/curriculum/knowledge-check.json', import.meta.url), 'utf8'))
const library = chapters[0]
const playable = chapters.filter(chapter => chapter.scenes.length > 0)
const normalized = (value) => String(value).replace(/\s+/g, ' ').trim()

function pages(value) {
  const result = []
  for (const piece of String(value).split(',')) {
    const [start, end = start] = piece.split('-').map(Number)
    for (let page = start; page <= end; page++) result.push(page)
  }
  return result
}

function passage(page) {
  return normalized(manual.pages.find(entry => entry.page === page).lines.join(' '))
}

function completeChapter(progress, chapter) {
  for (const scene of chapter.scenes) {
    const checkpoint = progress.campaign.checkpoint
    assert.equal(checkpoint.decisionId, scene.id)
    progress = saveStoryChoice(progress, checkpoint.token, 0, scene.id + ':chosen')
    progress = continueStory(progress, scene.id + ':chosen', scene.id + ':next')
  }
  const checkpoint = progress.campaign.checkpoint
  assert.equal(checkpoint.stage, 'debrief')
  return continueStory(progress, checkpoint.token, 'completed')
}

test('the route is three chapters, each with a destination, reward, passenger and debrief', () => {
  assert.equal(chapters.length, 3)
  assert.deepEqual(chapters.map(chapter => chapter.id), ['library-trip', 'prairie-highway', 'badlands-weather'])
  assert.equal(library.id, 'library-trip')
  assert.equal(library.title, 'Trip to the library')
  assert.equal(library.duration, 'About 4 minutes')
  assert.equal(library.passenger.id, 'nora')
  assert.equal(library.passenger.name, 'Nora')
  assert.match(library.passenger.role, /neighbor/i)
  assert.match(library.passenger.reason, /library books/i)
  assert.match(library.passenger.reason, /six/i)
  assert.deepEqual(library.reward, {
    id: 'library-route-patch',
    kind: 'patch',
    title: 'Library route patch',
    description: library.reward.description,
  })
  assert(library.debrief.title.trim())
  assert(library.debrief.summary.trim())
  assert(library.debrief.passengerLine.trim())
  assert.equal(library.scenes.length, 3)
  assert.deepEqual(library.scenes.map(scene => scene.id), ['library-crosswalk', 'library-junction', 'library-backup'])
  assert.deepEqual(library.scenes.map(scene => scene.interaction), ['spot', 'predict', 'spot'])
  assert.equal(new Set(library.scenes.map(scene => scene.location.id)).size, 3)

  const prairie = chapters[1]
  assert.equal(prairie.title, 'Prairie highway')
  assert.equal(prairie.destination, 'the lake place')
  assert.equal(prairie.reward.kind, 'tool')
  assert.equal(prairie.reward.id, 'observation-notebook')
  assert.deepEqual(prairie.scenes.map(scene => scene.id), ['prairie-deer', 'prairie-pass', 'prairie-gravel'])
  assert.deepEqual(prairie.scenes.map(scene => scene.interaction), ['spot', 'predict', 'spot'])
  assert.equal(new Set(prairie.scenes.map(scene => scene.location.id)).size, 3)

  const badlands = chapters[2]
  assert.equal(badlands.title, 'Badlands weather')
  assert.equal(badlands.destination, 'the Badlands')
  assert.equal(badlands.reward.kind, 'patch')
  assert.equal(badlands.reward.id, 'badlands-weather-patch')
  assert.deepEqual(badlands.scenes.map(scene => scene.id), ['badlands-storm', 'badlands-fog', 'badlands-wet', 'badlands-finale'])
  assert.deepEqual(badlands.scenes.map(scene => scene.interaction), ['spot', 'predict', 'spot', 'predict'])
  assert.equal(new Set(badlands.scenes.map(scene => scene.location.id)).size, 4)

  for (const chapter of chapters) {
    assert(chapter.destination.trim())
    assert(chapter.duration.trim())
    assert(chapter.summary.trim())
    assert(chapter.debrief.title.trim())
    assert(chapter.debrief.summary.trim())
    assert(chapter.debrief.passengerLine.trim())
    assert.equal(chapter.passenger.id, 'nora')
    assert(chapter.reward && chapter.reward.title.trim() && chapter.reward.description.trim())
  }

  assert.equal(nextChapter('library-trip').id, 'prairie-highway')
  assert.equal(nextChapter('prairie-highway').id, 'badlands-weather')
  assert.equal(nextChapter('badlands-weather'), undefined)
})

test('every story explanation has non-empty copy and is grounded on its cited manual page', () => {
  for (const scene of playable.flatMap(chapter => chapter.scenes)) {
    const concept = content.concepts.find(entry => entry.id === scene.conceptId)
    assert(concept, scene.id + ' concept')
    assert(scene.location.name.trim())
    assert(scene.location.alt.trim())
    assert(scene.passengerLine.trim())
    assert(scene.prompt.trim())
    assert.equal(scene.choices.length, 3)
    assert.equal(scene.outcomes.length, 3)
    assert(scene.clue.trim())
    assert(scene.evidence.length > 0)
    for (const choice of scene.choices) assert(choice.trim())
    for (const outcome of scene.outcomes) assert(outcome.trim())
    const cited = pages(concept.pages)
    for (const evidence of scene.evidence) {
      assert(cited.includes(evidence.page), scene.id + ' evidence page')
      assert(evidence.excerpt.trim())
      assert(passage(evidence.page).includes(normalized(evidence.excerpt)), scene.id + ' evidence excerpt')
    }
  }
})

test('every scene concept is independently playable from the curriculum', () => {
  for (const scene of playable.flatMap(chapter => chapter.scenes)) {
    const concept = content.concepts.find(entry => entry.id === scene.conceptId)
    assert(concept, scene.id + ' names a real concept')
    assert(concept.practice.prompt.trim(), scene.id + ' has a practice item')
    assert(concept.lesson.trim(), scene.id + ' has a lesson')
  }
})

test('story prompts and options stay reserved from the knowledge check', () => {
  const reserved = new Set(knowledge.questions.flatMap(question => [question.prompt, ...question.options]).map(normalized))
  for (const scene of playable.flatMap(chapter => chapter.scenes)) {
    for (const value of [scene.prompt, ...scene.choices]) {
      assert(value.trim())
      assert(!reserved.has(normalized(value)), scene.id + ' reuses a knowledge-check value')
    }
  }
})

test('the correct path reaches the debrief, completes once and records one route patch', () => {
  let progress = beginChapter(emptyProgress(), 'library-trip', 'start')
  for (const scene of library.scenes) {
    const checkpoint = progress.campaign.checkpoint
    assert.equal(checkpoint.decisionId, scene.id)
    assert.equal(checkpoint.stage, 'scene')
    progress = saveStoryChoice(progress, checkpoint.token, 0, scene.id + ':right')
    progress = continueStory(progress, scene.id + ':right', scene.id + ':next')
  }
  const debrief = progress.campaign.checkpoint
  assert.equal(debrief.stage, 'debrief')
  assert.equal(debrief.decisionId, library.scenes.at(-1).id)
  assert.equal(debrief.lastChoice, null)
  assert.equal(continueStory(progress, 'start', 'stale-finish'), progress)
  progress = continueStory(progress, debrief.token, 'complete')
  assert.equal(progress.campaign.checkpoint, null)
  assert.deepEqual(progress.campaign.completed, ['library-trip'])
  assert.deepEqual(campaignStatus(progress.campaign).unlocked.map(chapter => chapter.id), ['library-trip', 'prairie-highway'])
  assert.deepEqual(campaignStatus(progress.campaign).rewards.map(reward => reward.id), ['library-route-patch'])
  assert.equal(continueStory(progress, debrief.token, 'duplicate-finish'), progress)

  progress = completeChapter(beginChapter(progress, 'library-trip', 'replay'), library)
  assert.deepEqual(progress.campaign.completed, ['library-trip'])
  assert.equal(campaignStatus(progress.campaign).rewards.length, 1)
  assert.deepEqual(progress.attempts, [])
  assert.deepEqual(progress.completed, [])
})

test('each wrong choice retries in place and the debrief refuses a choice', () => {
  for (let index = 0; index < library.scenes.length; index++) {
    const scene = library.scenes[index]
    let progress = beginChapter(emptyProgress(), 'library-trip', 'start')
    for (const previous of library.scenes.slice(0, index)) {
      const checkpoint = progress.campaign.checkpoint
      progress = saveStoryChoice(progress, checkpoint.token, 0, previous.id + ':right')
      progress = continueStory(progress, previous.id + ':right', previous.id + ':next')
    }
    const checkpoint = progress.campaign.checkpoint
    assert.equal(checkpoint.decisionId, scene.id)
    for (const wrong of [1, 2]) {
      const answered = saveStoryChoice(progress, checkpoint.token, wrong, scene.id + ':wrong-' + wrong)
      const retried = continueStory(answered, scene.id + ':wrong-' + wrong, scene.id + ':retry-' + wrong)
      assert.equal(retried.campaign.checkpoint.decisionId, scene.id)
      assert.equal(retried.campaign.checkpoint.lastChoice, null)
      assert.equal(retried.campaign.checkpoint.stage, 'scene')
      assert.equal(saveStoryChoice(retried, checkpoint.token, 0, 'stale-after-retry'), retried)
    }
  }

  const debriefProgress = completeChapterInProgress()
  const debrief = debriefProgress.campaign.checkpoint
  assert.equal(debrief.stage, 'debrief')
  const stale = saveStoryChoice(debriefProgress, debrief.token, 0, 'debrief-choice')
  assert.equal(stale, debriefProgress)
  const selected = saveStoryChoice(debriefProgress, debrief.token, 1, 'debrief-wrong')
  assert.equal(selected, debriefProgress)
})

function completeChapterInProgress() {
  let progress = beginChapter(emptyProgress(), 'library-trip', 'start')
  for (const scene of library.scenes) {
    const checkpoint = progress.campaign.checkpoint
    progress = saveStoryChoice(progress, checkpoint.token, 0, scene.id + ':right')
    progress = continueStory(progress, scene.id + ':right', scene.id + ':next')
  }
  return progress
}

test('mid-scene backups preserve the saved feedback and legacy checkpoints still resume', () => {
  const answered = saveStoryChoice(beginChapter(emptyProgress(), 'library-trip', 'start'), 'start', 1, 'answered')
  assert.equal(answered.campaign.checkpoint.lastChoice, 1)
  assert.deepEqual(decodeBackup(encodeBackup(answered, 1), 1).progress, answered)

  const legacy = {
    ...answered,
    campaign: { ...answered.campaign, checkpoint: {
      token: 'legacy-token', chapterId: 'library-trip', decisionId: 'library-crosswalk', lastChoice: 1,
    } },
  }
  assert.equal(validCampaign(legacy.campaign), true)
  assert.deepEqual(decodeBackup(encodeBackup(legacy, 1), 1).progress, legacy)
  const retried = continueStory(legacy, 'legacy-token', 'retry')
  assert.equal(retried.campaign.checkpoint.decisionId, 'library-crosswalk')
  assert.equal(retried.campaign.checkpoint.lastChoice, null)
  assert.equal(retried.campaign.checkpoint.stage, 'scene')
  const resumed = saveStoryChoice(retried, 'retry', 0, 'resumed')
  assert.equal(resumed.campaign.checkpoint.lastChoice, 0)
  assert.equal(resumed.campaign.checkpoint.stage, 'scene')
})

test('later chapters complete in order, award each collectible once and open the next destination', () => {
  let progress = completeChapter(beginChapter(emptyProgress(), 'library-trip', 'start'), library)
  assert.deepEqual(campaignStatus(progress.campaign).rewards.map(reward => reward.id), ['library-route-patch'])

  const prairie = chapters[1]
  assert.deepEqual(campaignStatus(progress.campaign).unlocked.map(chapter => chapter.id), ['library-trip', 'prairie-highway'])
  progress = completeChapter(beginChapter(progress, 'prairie-highway', 'prairie-start'), prairie)
  assert.deepEqual(progress.campaign.completed, ['library-trip', 'prairie-highway'])
  assert.deepEqual(campaignStatus(progress.campaign).rewards.map(reward => reward.id), ['library-route-patch', 'observation-notebook'])

  const badlands = chapters[2]
  assert.deepEqual(campaignStatus(progress.campaign).unlocked.map(chapter => chapter.id), ['library-trip', 'prairie-highway', 'badlands-weather'])
  progress = completeChapter(beginChapter(progress, 'badlands-weather', 'badlands-start'), badlands)
  assert.deepEqual(progress.campaign.completed, ['library-trip', 'prairie-highway', 'badlands-weather'])
  assert.deepEqual(campaignStatus(progress.campaign).rewards.map(reward => reward.id), ['library-route-patch', 'observation-notebook', 'badlands-weather-patch'])

  progress = completeChapter(beginChapter(progress, 'badlands-weather', 'badlands-replay'), badlands)
  assert.deepEqual(progress.campaign.completed, ['library-trip', 'prairie-highway', 'badlands-weather'])
  assert.equal(campaignStatus(progress.campaign).rewards.length, 3)
  assert.deepEqual(progress.attempts, [])
  assert.deepEqual(progress.completed, [])
})

test('the finale combines the earlier deer clue with the glare and weather decisions', () => {
  const badlands = chapters[2]
  const [storm, fog, wet, finale] = badlands.scenes
  assert.equal(finale.conceptId, 'night-glare')
  assert.match(finale.clue, /deer/i)
  assert.match(finale.prompt, /deer country/i)
  assert.equal(storm.conceptId, 'hydroplaning')
  assert.equal(fog.conceptId, 'fog')
  assert.equal(wet.conceptId, 'hydroplaning')
  assert.deepEqual(finale.evidence.map(entry => entry.page), [66])
  assert.deepEqual(storm.evidence.map(entry => entry.page), [50])
  assert.deepEqual(fog.evidence.map(entry => entry.page), [66, 66])
  assert.deepEqual(wet.evidence.map(entry => entry.page), [50, 50])
})
