import type { StudyFeature } from '../study/types'

/** Eager registry metadata for the Practice Arcade; its games load on demand (#128). */
export const arcadeMeta = {
  id: 'arcade',
  section: 'practice',
  title: 'Practice Arcade',
  description: 'Ten optional sign and road scene games. Game points never change your study progress.',
  symbol: '★',
} as const satisfies Pick<StudyFeature, 'id' | 'section' | 'title' | 'description' | 'symbol'>
