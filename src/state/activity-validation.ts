import type { Item, Progress } from './model.ts'
import type { Activity } from './activity.ts'

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}
const integer = (value: unknown, low: number, high: number): value is number => Number.isSafeInteger(value) && Number(value) >= low && Number(value) <= high
const text = (value: unknown): value is string => typeof value === 'string' && value.length > 0 && value.length <= 250

function validActivity(value: unknown): value is Activity {
  if (!object(value) || !text(value.id) || !['challenge', 'matching', 'memory', 'flashcards'].includes(String(value.kind)) ||
    !integer(value.version, 0, Number.MAX_SAFE_INTEGER - 1) || !integer(value.total, 1, 100) || !integer(value.index, 0, value.total) ||
    !integer(value.score, 0, value.total) || !(value.answer === null || integer(value.answer, 0, 2)) || typeof value.flipped !== 'boolean' ||
    !(value.selected === null || text(value.selected)) || !Array.isArray(value.items) || value.items.length !== value.total ||
    !value.items.every(item => object(item) && text(item.conceptId) && integer(item.revision, 1, Number.MAX_SAFE_INTEGER) && item.kind === 'practice') ||
    !Array.isArray(value.matched) || !value.matched.every(text) || new Set(value.matched).size !== value.matched.length ||
    !Array.isArray(value.revealed) || value.revealed.length > 2 || !value.revealed.every(index => integer(index, 0, value.total as number * 2 - 1)) ||
    new Set(value.revealed).size !== value.revealed.length) return false
  const items = value.items as Item[]
  const ids = items.map(item => item.conceptId)
  const matched = value.matched
  const revealed = value.revealed
  if (new Set(ids).size !== ids.length) return false
  if (value.index === value.total && value.answer !== null) return false
  if (matched.some(id => !ids.includes(id)) || (value.selected !== null && !ids.includes(value.selected))) return false
  if (value.kind === 'challenge') return !value.flipped && value.selected === null && matched.length === 0 && revealed.length === 0 && value.score <= value.index + Number(value.answer !== null)
  if (value.kind === 'flashcards') return value.answer === null && value.selected === null && matched.length === 0 && revealed.length === 0 && value.score === value.index
  if (value.index !== 0 || value.answer !== null || value.flipped || value.score !== matched.length) return false
  if (value.kind === 'matching') return revealed.length === 0 && (value.selected === null || !matched.includes(value.selected))
  return value.selected === null && revealed.every(index => !matched.includes(ids[Math.floor(index / 2)])) &&
    (revealed.length < 2 || Math.floor(revealed[0] / 2) !== Math.floor(revealed[1] / 2))
}

export function validActivities(progress: Progress) {
  const value: unknown = progress.activities
  if (value === undefined) return true
  if (!object(value) || Object.keys(value).length > 20) return false
  const definitions: Record<string, string> = {
    'challenge:Sign recognition': 'challenge',
    'challenge:Intersection decisions': 'challenge',
    'challenge:Hazard hunt': 'challenge',
    'challenge:Road scene replay': 'challenge',
    'matching:Match the road signs': 'matching',
    memory: 'memory',
    flashcards: 'flashcards',
  }
  const activities = Object.entries(value)
  const ids = new Set<string>()
  for (const [key, activity] of activities) {
    if (!text(key) || !validActivity(activity) || definitions[key] !== activity.kind || ids.has(activity.id) || activity.id === progress.run?.id) return false
    ids.add(activity.id)
    const complete = progress.completed.find(row => row.id === activity.id)
    const done = activity.kind === 'challenge' || activity.kind === 'flashcards' ? activity.index === activity.total : activity.matched.length === activity.total
    if (complete && (!done || complete.mode !== 'game' || complete.total !== activity.total || complete.score !== activity.score)) return false
    if (activity.kind !== 'challenge') {
      if (progress.attempts.some(row => row.sessionId === activity.id)) return false
      if (done && activity.kind !== 'memory' && !complete) return false
      continue
    }
    const rows = progress.attempts.filter(row => row.sessionId === activity.id)
    const count = activity.index + Number(activity.answer !== null)
    const expected = activity.items.slice(0, count)
    if (rows.length !== expected.length || rows.some((row, index) => row.mode !== 'game' || row.kind !== 'practice' || row.retry || row.conceptId !== expected[index].conceptId || row.revision !== expected[index].revision)) return false
    if (activity.answer !== null && rows.at(-1)?.selected !== activity.answer) return false
    if (rows.filter(row => row.correct).length !== activity.score || (done && !complete)) return false
  }
  return true
}
