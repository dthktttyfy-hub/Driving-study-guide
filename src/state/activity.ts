import type { Item, Progress } from './model.ts'

export type ActivityKind = 'challenge' | 'matching' | 'memory' | 'flashcards'
export type Activity = {
  id: string
  kind: ActivityKind
  version: number
  items: Item[]
  total: number
  index: number
  answer: number | null
  score: number
  flipped: boolean
  selected: string | null
  matched: string[]
  revealed: number[]
}

export function newActivity(kind: ActivityKind, items: Item[], total: number): Activity {
  return { id: crypto.randomUUID(), kind, version: 0, items, total, index: 0, answer: null, score: 0, flipped: false, selected: null, matched: [], revealed: [] }
}

export function sameActivityItems(activity: Activity, items: Item[]) {
  return activity.items.length === items.length && activity.items.every((item, index) =>
    item.conceptId === items[index].conceptId && item.revision === items[index].revision)
}

export function changeActivity(progress: Progress, key: string, expected: Activity, apply: (activity: Activity, progress: Progress) => Progress): Progress {
  const current = progress.activities?.[key]
  if (!current || current.id !== expected.id || current.version !== expected.version) {
    throw new Error('This activity changed in another tab. Reopen it to continue from the saved position.')
  }
  if (!Number.isSafeInteger(current.version + 1)) throw new Error('Start this activity over to continue saving progress.')
  return apply({ ...current, version: current.version + 1 }, progress)
}

export function saveActivity(progress: Progress, key: string, activity: Activity): Progress {
  return { ...progress, activities: { ...progress.activities, [key]: activity } }
}

export function completeActivity(progress: Progress, key: string, activity: Activity, at = Date.now()) {
  const saved = saveActivity(progress, key, activity)
  if (progress.completed.some(row => row.id === activity.id)) return saved
  return { ...saved, completed: [...progress.completed, { id: activity.id, mode: 'game' as const, at, score: activity.score, total: activity.total }] }
}
