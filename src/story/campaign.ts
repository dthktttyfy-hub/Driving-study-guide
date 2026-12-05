import type { Progress } from '../state/model.ts'
import { chapters } from './chapters.ts'

export { chapters, nextChapter } from './chapters.ts'
export type { StoryChapter, StoryEvidence, StoryInteraction, StoryScene } from './chapters.ts'

export type ChapterId = typeof chapters[number]['id']

export type StoryCheckpoint = {
  token: string
  chapterId: ChapterId
  decisionId: string
  lastChoice: number | null
  stage?: 'scene' | 'debrief'
}

export type Campaign = { completed: ChapterId[]; checkpoint: StoryCheckpoint | null }

export function campaignStatus(campaign?: Campaign) {
  const completed = chapters.slice(0, campaign?.completed.length ?? 0)
  return {
    unlocked: chapters.slice(0, completed.length + 1),
    rewards: completed.flatMap(chapter => chapter.reward ? [chapter.reward] : []),
  }
}

export function beginChapter(progress: Progress, chapterId: ChapterId, token: string): Progress {
  const current = progress.campaign ?? { completed: [], checkpoint: null }
  const chapter = campaignStatus(current).unlocked.find(chapter => chapter.id === chapterId)
  if (current.checkpoint || !chapter?.scenes[0]) return progress
  return { ...progress, campaign: { ...current, checkpoint: {
    token, chapterId, decisionId: chapter.scenes[0].id, lastChoice: null, stage: 'scene',
  } } }
}

export function saveStoryChoice(progress: Progress, token: string, choice: number, nextToken: string): Progress {
  const campaign = progress.campaign
  const checkpoint = campaign?.checkpoint
  if (!campaign || !checkpoint || checkpoint.stage === 'debrief' || checkpoint.token !== token || checkpoint.lastChoice !== null || ![0, 1, 2].includes(choice)) return progress
  return { ...progress, campaign: { ...campaign, checkpoint: { ...checkpoint, token: nextToken, lastChoice: choice, stage: 'scene' } } }
}

export function continueStory(progress: Progress, token: string, nextToken: string): Progress {
  const campaign = progress.campaign
  const checkpoint = campaign?.checkpoint
  if (!campaign || !checkpoint || checkpoint.token !== token) return progress
  const chapter = chapters.find(chapter => chapter.id === checkpoint.chapterId)
  if (!chapter) return progress

  if (checkpoint.stage === 'debrief') {
    if (checkpoint.lastChoice !== null || chapter.scenes.at(-1)?.id !== checkpoint.decisionId) return progress
    const completed = campaign.completed.includes(chapter.id) ? campaign.completed : [...campaign.completed, chapter.id]
    return { ...progress, campaign: { completed, checkpoint: null } }
  }

  if (checkpoint.lastChoice === null) return progress
  const index = chapter.scenes.findIndex(scene => scene.id === checkpoint.decisionId)
  if (index === -1) return progress
  if (checkpoint.lastChoice !== 0) {
    return { ...progress, campaign: { ...campaign, checkpoint: {
      ...checkpoint, token: nextToken, lastChoice: null, stage: 'scene',
      decisionId: chapter.scenes[index].id,
    } } }
  }

  const next = chapter.scenes[index + 1]
  if (!next) {
    return { ...progress, campaign: { ...campaign, checkpoint: {
      ...checkpoint, token: nextToken, lastChoice: null, stage: 'debrief',
      decisionId: chapter.scenes[index].id,
    } } }
  }
  return { ...progress, campaign: { ...campaign, checkpoint: {
    ...checkpoint, token: nextToken, lastChoice: null, stage: 'scene',
    decisionId: next.id,
  } } }
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

export function validCampaign(value: unknown): boolean {
  if (value === undefined) return true
  if (!record(value) || !Array.isArray(value.completed)) return false
  const completed = value.completed
  const playable = chapters.filter(chapter => chapter.scenes.length > 0)
  if (completed.length > playable.length || !playable.slice(0, completed.length).every((chapter, index) => completed[index] === chapter.id)) return false
  const checkpoint = value.checkpoint
  if (checkpoint === null) return true
  if (!record(checkpoint) || typeof checkpoint.token !== 'string' || !/^[\w-]{1,100}$/.test(checkpoint.token)) return false
  const stage = checkpoint.stage ?? 'scene'
  if (stage !== 'scene' && stage !== 'debrief') return false
  if (stage === 'debrief' ? checkpoint.lastChoice !== null : checkpoint.lastChoice !== null && checkpoint.lastChoice !== 0 && checkpoint.lastChoice !== 1 && checkpoint.lastChoice !== 2) return false
  const chapter = playable.slice(0, completed.length + 1).find(chapter => chapter.id === checkpoint.chapterId)
  if (!chapter?.scenes.some(scene => scene.id === checkpoint.decisionId)) return false
  return stage === 'debrief' ? chapter.scenes.at(-1)?.id === checkpoint.decisionId : true
}
