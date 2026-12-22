import type { Category } from './sign-pools.ts'

export const categoryName: Record<Category, string> = { warning: 'Warning signs', regulatory: 'Regulatory signs' }

/** The manual's own description of each category (Warning Signs p. 33, Regulatory Signs p. 35). */
export const categoryText: Record<Category, string> = {
  warning: 'Warning signs tell of possible danger ahead. They are usually yellow and diamond shaped (manual p. 33).',
  regulatory: 'Regulatory signs give specific laws you must obey. They are white with black, red or green letters or symbols (manual p. 35).',
}
