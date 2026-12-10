import type { StudyFeature } from '../study/types'

/**
 * Eager registry metadata for Story Mode. The feature directory and the
 * Practice lists need the title, description and symbol at startup, while the
 * heavy view module loads on demand (#128).
 */
export const storyMeta = {
  id: 'story',
  section: 'practice',
  title: 'Story Mode',
  description: 'Start a trip or pick up where you left off.',
  symbol: '◇',
} as const satisfies Pick<StudyFeature, 'id' | 'section' | 'title' | 'description' | 'symbol'>
