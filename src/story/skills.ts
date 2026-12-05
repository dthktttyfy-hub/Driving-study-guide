import type { Progress } from '../state/model.ts'
import { learningRewards } from '../study/rewards.ts'
import type { StoryScene } from './chapters.ts'

/**
 * Driver skills are Story Mode abilities earned by leveling up in the
 * standalone study flows and mastering the concepts each ability builds on.
 * They are hints for practice encounters only: using one marks the decision
 * assisted and never writes an attempt, a completion or any exam evidence.
 */
export type SkillId = 'hazard-scan' | 'replay-coach'

export type SkillDefinition = {
  id: SkillId
  title: string
  symbol: string
  /** One sentence describing what the ability does. */
  ability: string
  /** The level the learner must reach. */
  level: number
  /** Concepts that must each be answered correctly without a retry. */
  concepts: readonly string[]
}

export const skills: readonly SkillDefinition[] = [
  {
    id: 'hazard-scan',
    title: 'Hazard Scan',
    symbol: '◎',
    ability: 'Reveals a timed sequence of observation cues over a road scene.',
    level: 2,
    concepts: ['crosswalk', 'back-up', 'scan'],
  },
  {
    id: 'replay-coach',
    title: 'Replay Coach',
    symbol: '⇄',
    ability: 'Compares the path you took with the safest path after you answer.',
    level: 3,
    concepts: ['equal-arrival', 'following', 'slick-space'],
  },
]

export type SkillConceptProgress = { id: string; mastered: boolean }

export type SkillProgress = {
  skill: SkillDefinition
  level: number
  levelMet: boolean
  concepts: SkillConceptProgress[]
  masteredCount: number
  total: number
  earned: boolean
}

/** Concepts the learner has answered correctly on a first, unassisted try. */
export function masteredConcepts(progress: Progress): Set<string> {
  const firsts = new Set<string>()
  for (const attempt of progress.attempts) {
    if (attempt.correct && !attempt.retry && attempt.mode !== 'diagnostic') firsts.add(attempt.conceptId)
  }
  return firsts
}

export function skillProgress(progress: Progress, skill: SkillDefinition, now = Date.now()): SkillProgress {
  const { level } = learningRewards(progress, now)
  const mastered = masteredConcepts(progress)
  const concepts = skill.concepts.map(id => ({ id, mastered: mastered.has(id) }))
  const masteredCount = concepts.filter(concept => concept.mastered).length
  const levelMet = level >= skill.level
  return {
    skill,
    level,
    levelMet,
    concepts,
    masteredCount,
    total: concepts.length,
    earned: levelMet && masteredCount === concepts.length,
  }
}

export function skillStates(progress: Progress, now = Date.now()): SkillProgress[] {
  return skills.map(skill => skillProgress(progress, skill, now))
}

/**
 * Which encounters support an ability. Hazard Scan needs a scene where the
 * learner looks for a clue; Replay Coach can compare any answered decision.
 */
export function supportsSkill(scene: StoryScene, skillId: SkillId): boolean {
  return skillId === 'hazard-scan' ? scene.interaction === 'spot' : true
}
