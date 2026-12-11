import type { StudyFeature } from '../study/types'

/**
 * Eager registry metadata for the sign arcade. Its view loads on demand so the
 * shared figure catalog it needs can stay out of the entry bundle (#128).
 */
export const signsMeta = {
  id: 'signs',
  section: 'practice',
  title: 'Road sign arcade',
  description: 'Read signs at a glance and match each one to its meaning.',
  symbol: '◆',
} as const satisfies Pick<StudyFeature, 'id' | 'section' | 'title' | 'description' | 'symbol'>
