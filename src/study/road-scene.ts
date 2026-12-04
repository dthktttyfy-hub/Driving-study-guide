export type RoadSceneId = 'junction' | 'hazard'

export type SceneFrame = { x: number; y: number; angle: number; caption: string }

export type RoadSceneSpec = {
  id: RoadSceneId
  label: string
  decision: string
  clue: string
  stepMs: number
  frames: SceneFrame[]
}

export const roadScenes: Record<RoadSceneId, RoadSceneSpec> = {
  junction: {
    id: 'junction',
    label: 'Top-down four-way stop with your lime car facing north and a violet car approaching from the right.',
    decision: 'You and the violet car reach the stop together.',
    clue: 'the violet car is on your right, so it goes first.',
    stepMs: 800,
    frames: [
      { x: 316, y: 95, angle: 180, caption: 'You and the violet car stop at the same moment.' },
      { x: 250, y: 95, angle: 180, caption: 'The violet car on your right begins to move.' },
      { x: 185, y: 95, angle: 180, caption: 'It crosses your path from right to left.' },
      { x: 120, y: 95, angle: 180, caption: 'The violet car clears the junction; you go next.' },
    ],
  },
  hazard: {
    id: 'hazard',
    label: 'Top-down view of your lime car nearing a marked crosswalk as a pedestrian steps into your lane.',
    decision: 'A pedestrian steps off the curb ahead. What do you do?',
    clue: 'the pedestrian has entered your lane, so you must stop.',
    stepMs: 800,
    frames: [
      { x: 268, y: 118, angle: 0, caption: 'A pedestrian steps off the right curb toward the crosswalk.' },
      { x: 261, y: 128, angle: 0, caption: 'You ease off the accelerator as they enter your lane.' },
      { x: 253, y: 138, angle: 0, caption: 'The pedestrian is in your lane, so you brake.' },
      { x: 246, y: 148, angle: 0, caption: 'You stop short of the crosswalk and let them cross.' },
    ],
  },
}

export function sceneDuration(spec: RoadSceneSpec): number {
  return Math.max(0, (spec.frames.length - 1) * spec.stepMs)
}

export function frameIndexAt(spec: RoadSceneSpec, elapsedMs: number): number {
  const last = spec.frames.length - 1
  if (last < 0 || Number.isNaN(elapsedMs) || elapsedMs <= 0) return 0
  return Math.min(last, Math.floor(elapsedMs / spec.stepMs))
}

export function positionAt(spec: RoadSceneSpec, elapsedMs: number): { frame: number; x: number; y: number; angle: number; done: boolean } {
  const last = spec.frames.length - 1
  const first = spec.frames[0]
  const duration = sceneDuration(spec)
  if (Number.isNaN(elapsedMs) || elapsedMs <= 0) {
    return { frame: 0, x: first.x, y: first.y, angle: first.angle, done: false }
  }
  if (elapsedMs >= duration) {
    const end = spec.frames[last]
    return { frame: last, x: end.x, y: end.y, angle: end.angle, done: true }
  }
  const frame = frameIndexAt(spec, elapsedMs)
  const from = spec.frames[frame]
  const to = spec.frames[frame + 1] ?? from
  const progress = spec.stepMs > 0 ? (elapsedMs - frame * spec.stepMs) / spec.stepMs : 0
  return {
    frame,
    x: from.x + (to.x - from.x) * progress,
    y: from.y + (to.y - from.y) * progress,
    angle: from.angle + (to.angle - from.angle) * progress,
    done: false,
  }
}

export function sceneForConcept(conceptId: string): RoadSceneId | undefined {
  if (conceptId === 'equal-arrival') return 'junction'
  if (conceptId === 'crosswalk') return 'hazard'
  return undefined
}
