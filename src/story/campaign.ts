import type { Progress } from '../state/model.ts'

export const chapters = [
  {
    id: 'library-trip',
    title: 'Trip to the library',
    reward: { id: 'library-route-patch', title: 'Library route patch' },
    decisions: [
      { id: 'library-crosswalk', conceptId: 'crosswalk' },
      { id: 'library-junction', conceptId: 'equal-arrival' },
    ],
  },
  { id: 'prairie-highway', title: 'Prairie highway', reward: null, decisions: [] },
] as const

export type ChapterId = typeof chapters[number]['id']

export type StoryCheckpoint = {
  token: string
  chapterId: ChapterId
  decisionId: string
  lastChoice: number | null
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
  if (current.checkpoint || !chapter?.decisions[0]) return progress
  return { ...progress, campaign: { ...current, checkpoint: { token, chapterId, decisionId: chapter.decisions[0].id, lastChoice: null } } }
}

export function saveStoryChoice(progress: Progress, token: string, choice: number, nextToken: string): Progress {
  const campaign = progress.campaign
  const checkpoint = campaign?.checkpoint
  if (!campaign || !checkpoint || checkpoint.token !== token || checkpoint.lastChoice !== null || ![0, 1, 2].includes(choice)) return progress
  return { ...progress, campaign: { ...campaign, checkpoint: { ...checkpoint, token: nextToken, lastChoice: choice } } }
}

export function continueStory(progress: Progress, token: string, nextToken: string): Progress {
  const campaign = progress.campaign
  const checkpoint = campaign?.checkpoint
  if (!campaign || !checkpoint || checkpoint.token !== token || checkpoint.lastChoice === null) return progress
  const chapter = chapters.find(chapter => chapter.id === checkpoint.chapterId)
  const index = chapter?.decisions.findIndex(decision => decision.id === checkpoint.decisionId) ?? -1
  if (!chapter || index === -1) return progress
  const next = chapter.decisions[index + Number(checkpoint.lastChoice === 0)]
  if (!next) {
    const completed = campaign.completed.includes(chapter.id) ? campaign.completed : [...campaign.completed, chapter.id]
    return { ...progress, campaign: { completed, checkpoint: null } }
  }
  return { ...progress, campaign: { ...campaign, checkpoint: {
    ...checkpoint, token: nextToken, lastChoice: null,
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
  const playable = chapters.filter(chapter => chapter.decisions.length > 0)
  if (completed.length > playable.length || !playable.slice(0, completed.length).every((chapter, index) => completed[index] === chapter.id)) return false
  const checkpoint = value.checkpoint
  if (checkpoint === null) return true
  if (!record(checkpoint) || typeof checkpoint.token !== 'string' || !/^[\w-]{1,100}$/.test(checkpoint.token)) return false
  const chapter = playable.slice(0, completed.length + 1).find(chapter => chapter.id === checkpoint.chapterId)
  return Boolean(chapter?.decisions.some(decision => decision.id === checkpoint.decisionId) &&
    (checkpoint.lastChoice === null || checkpoint.lastChoice === 0 || checkpoint.lastChoice === 1 || checkpoint.lastChoice === 2))
}
