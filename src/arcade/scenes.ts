import { chapters, type StoryScene } from '../story/chapters.ts'
import { roundaboutScene, schoolBusScene, turnLeftScene } from '../study/scene-data.ts'

/** One verified road scene, reused from Story mode or an existing Practice game. Choice 0 is correct. */
export type ArcadeScene = {
  id: string
  conceptId: string
  prompt: string
  choices: readonly [string, string, string]
  story?: StoryScene
  figure?: string
  turn?: boolean
}

// The night finale is left out: its clue refers back to an earlier trip.
const storyScenes: ArcadeScene[] = chapters.flatMap(chapter => chapter.scenes)
  .filter(scene => scene.id !== 'badlands-finale')
  .map(scene => ({ id: scene.id, conceptId: scene.conceptId, prompt: scene.prompt, choices: scene.choices, story: scene }))

export const arcadeScenes: readonly ArcadeScene[] = [
  ...storyScenes,
  { id: 'school-bus', ...schoolBusScene },
  { id: 'roundabout', ...roundaboutScene },
  { id: 'turn-left', ...turnLeftScene, turn: true },
]

export const sceneIds: readonly string[] = arcadeScenes.map(scene => scene.id)

export const sceneById = (id: string): ArcadeScene => arcadeScenes.find(scene => scene.id === id)!
