/**
 * The concept-to-walkthrough mapping for the supplemental intersection
 * demonstrations (#151). This stays apart from intersection-motion.ts so the
 * eagerly loaded Learn screens can ask "is there a walkthrough here?" without
 * pulling the motion data into the entry chunk; the walkthrough itself loads
 * on demand with IntersectionArt.tsx.
 */

export type IntersectionDemoKind = 'roundabout' | 'crossroads'

export function demoKindFor (conceptId: string): IntersectionDemoKind | null {
  if (conceptId === 'roundabout' || conceptId === 'roundabout-exit') return 'roundabout'
  if (conceptId === 'equal-arrival') return 'crossroads'
  return null
}
