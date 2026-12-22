import { signs } from '../study/sign-meanings.ts'
import { shuffled } from '../study/shuffle.ts'

export type Category = 'warning' | 'regulatory'

/** Pairs a player could not fairly tell apart from a meaning clue. */
const lookalikes: readonly (readonly string[])[] = [
  ['sharp-curve-sign', 'right-curve-sign'],
  ['do-not-pass-sign', 'no-passing-pennant'],
  ['yield-sign', 'left-turn-yield-sign'],
  ['school-crossing-sign', 'pedestrian-crossing-sign'],
  ['share-road-bicycles-sign', 'bicycle-crossing-sign'],
  ['crossbuck-sign', 'rail-crossing-tracks', 'active-crossing-lights'],
]

export const clashes = (a: string, b: string) => a !== b && lookalikes.some(group => group.includes(a) && group.includes(b))

export const meaningOf = (id: string): string => signs.find(sign => sign.id === id)!.meaning

/** Signs with a specific meaning of their own; "A rule you must obey" fits every regulatory sign. */
export const meaningPool: readonly string[] = signs.map(sign => sign.id).filter(id => id !== 'regulatory-signs')

/** The yellow and fluorescent yellow-green warning signs in the manual's Warning Signs section (p. 33); the school crossing sign is five-sided, the rest are diamonds. */
export const warningSigns: readonly string[] = [
  'warn-sign', 'divided-highway-begins', 'side-road-sign', 't-intersection-sign', 'y-intersection-sign',
  'curvy-road-sign', 'right-curve-sign', 'divided-highway-ends', 'lane-ends-sign', 'merging-traffic-sign',
  'added-lane-sign', 'signal-ahead-sign', 'stop-ahead-sign', 'school-crossing-sign', 'pedestrian-crossing-sign',
  'share-road-bicycles-sign', 'bicycle-crossing-sign', 'slippery-when-wet-sign', 'steep-hill-sign',
  'roundabout-ahead-sign', 'low-clearance-sign',
]

/** The white signs in the manual's Regulatory Signs section (p. 35). */
export const regulatorySigns: readonly string[] = [
  'no-right-turn-sign', 'no-u-turn-sign', 'straight-only-sign', 'left-turn-only-sign', 'straight-or-right-sign',
  'no-parking-sign', 'fines-double-sign', 'left-turn-yield-sign', 'do-not-pass-sign',
]

/** Odd Sign Out also leaves out the yellow-green signs, so colour cannot suggest a second outsider. */
export const oddWarningSigns: readonly string[] = warningSigns.filter(id => id !== 'school-crossing-sign' && id !== 'pedestrian-crossing-sign')

export const categoryOf = (id: string): Category | undefined =>
  warningSigns.includes(id) ? 'warning' : regulatorySigns.includes(id) ? 'regulatory' : undefined

/** A seeded pick of signs in which no two clash. */
export function pickDistinct(pool: readonly string[], count: number, seed: string): string[] {
  const picked: string[] = []
  for (const id of shuffled(pool, seed)) {
    if (picked.length < count && !picked.some(other => clashes(id, other))) picked.push(id)
  }
  return picked
}
