import type { Progress } from '../state/model.ts'
import { chapters } from './chapters.ts'
import { skillProgress, skills, supportsSkill } from './skills.ts'
import type { SkillId } from './skills.ts'

export { chapters, nextChapter } from './chapters.ts'
export type { StoryChapter, StoryEvidence, StoryInteraction, StoryScene } from './chapters.ts'
export type { SkillDefinition, SkillId, SkillProgress } from './skills.ts'

export type ChapterId = typeof chapters[number]['id']

export type StoryCheckpoint = {
  token: string
  chapterId: ChapterId
  decisionId: string
  lastChoice: number | null
  stage?: 'scene' | 'debrief'
}

/** One decision the learner answered with a driver skill's help. */
export type StoryAssist = { chapterId: ChapterId; decisionId: string; skill: SkillId }

/** Story Mode collection state: abilities tried, decisions assisted and the equipped patch. */
export type StoryCollection = { tried: SkillId[]; assists: StoryAssist[]; equippedPatch: string | null }

export type Campaign = { completed: ChapterId[]; checkpoint: StoryCheckpoint | null; collection?: StoryCollection }

export function readCollection(campaign?: Campaign | null): StoryCollection {
  const collection = campaign?.collection
  return {
    tried: Array.isArray(collection?.tried) ? collection.tried : [],
    assists: Array.isArray(collection?.assists) ? collection.assists : [],
    equippedPatch: typeof collection?.equippedPatch === 'string' ? collection.equippedPatch : null,
  }
}

/** Mark an earned ability as tried. Idempotent; unearned or repeated claims do nothing. */
export function trySkill(progress: Progress, skillId: SkillId, now = Date.now()): Progress {
  const skill = skills.find(entry => entry.id === skillId)
  if (!skill || !skillProgress(progress, skill, now).earned) return progress
  const campaign = progress.campaign ?? { completed: [], checkpoint: null }
  const collection = readCollection(campaign)
  if (collection.tried.includes(skillId)) return progress
  return { ...progress, campaign: { ...campaign, collection: { ...collection, tried: [...collection.tried, skillId] } } }
}

/**
 * Use an earned ability on the checkpoint's current decision. Records the
 * assist and the trial in one write. Assisted decisions never become attempts,
 * completions or exam evidence; the mark keeps hints out of independent work.
 */
export function useSkill(progress: Progress, token: string, skillId: SkillId, now = Date.now()): Progress {
  const campaign = progress.campaign
  const checkpoint = campaign?.checkpoint
  const skill = skills.find(entry => entry.id === skillId)
  if (!campaign || !checkpoint || !skill || checkpoint.token !== token || checkpoint.stage === 'debrief') return progress
  if (!skillProgress(progress, skill, now).earned) return progress
  const chapter = chapters.find(entry => entry.id === checkpoint.chapterId)
  const scene = chapter?.scenes.find(entry => entry.id === checkpoint.decisionId)
  if (!scene || !supportsSkill(scene, skillId)) return progress
  const answered = checkpoint.lastChoice !== null
  if (skillId === 'replay-coach' ? !answered : answered) return progress
  const collection = readCollection(campaign)
  const assisted = collection.assists.some(entry => entry.decisionId === checkpoint.decisionId && entry.skill === skillId)
  const tried = collection.tried.includes(skillId)
  if (assisted && tried) return progress
  return { ...progress, campaign: { ...campaign, collection: {
    ...collection,
    tried: tried ? collection.tried : [...collection.tried, skillId],
    assists: assisted ? collection.assists : [...collection.assists, { chapterId: checkpoint.chapterId, decisionId: checkpoint.decisionId, skill: skillId }],
  } } }
}

/**
 * Equip one earned route patch, or clear the equipped patch with null.
 * Only a patch from a completed chapter can be equipped; idempotent.
 */
export function equipPatch(progress: Progress, rewardId: string | null): Progress {
  const campaign = progress.campaign
  if (!campaign) return progress
  const collection = readCollection(campaign)
  if (rewardId === null) {
    if (collection.equippedPatch === null) return progress
    return { ...progress, campaign: { ...campaign, collection: { ...collection, equippedPatch: null } } }
  }
  const chapter = chapters.find(entry => entry.reward?.id === rewardId && entry.reward.kind === 'patch' && campaign.completed.includes(entry.id))
  if (!chapter || collection.equippedPatch === rewardId) return progress
  return { ...progress, campaign: { ...campaign, collection: { ...collection, equippedPatch: rewardId } } }
}

/** The skills used on one decision, for the assisted marker and the debrief recap. */
export function assistedSkills(campaign: Campaign | undefined, decisionId: string): SkillId[] {
  return readCollection(campaign).assists.filter(entry => entry.decisionId === decisionId).map(entry => entry.skill)
}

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
    return { ...progress, campaign: { ...campaign, completed, checkpoint: null } }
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

  const collection = value.collection
  if (collection !== undefined) {
    if (!record(collection) || !Array.isArray(collection.tried) || !Array.isArray(collection.assists)) return false
    if (collection.tried.length > skills.length || new Set(collection.tried).size !== collection.tried.length ||
      !collection.tried.every(id => skills.some(skill => skill.id === id))) return false
    const sceneCount = playable.reduce((count, chapter) => count + chapter.scenes.length, 0)
    if (collection.assists.length > sceneCount * skills.length) return false
    const reachable = playable.slice(0, completed.length + 1)
    const seen = new Set<string>()
    for (const assist of collection.assists) {
      if (!record(assist)) return false
      const skill = skills.find(entry => entry.id === assist.skill)
      const chapter = reachable.find(entry => entry.id === assist.chapterId)
      const scene = chapter?.scenes.find(entry => entry.id === assist.decisionId)
      if (!skill || !scene || !supportsSkill(scene, skill.id)) return false
      const key = String(assist.decisionId) + ':' + skill.id
      if (seen.has(key)) return false
      seen.add(key)
    }
    const equipped = collection.equippedPatch
    if (equipped !== undefined && equipped !== null) {
      if (typeof equipped !== 'string') return false
      const earned = playable.slice(0, completed.length).find(entry => entry.reward?.id === equipped && entry.reward.kind === 'patch')
      if (!earned) return false
    }
  }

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
