import { levelPolicy } from '../state/model.ts'
import type { Progress } from '../state/model.ts'
import { fullExamLength, readinessExamScore } from './exam-core.ts'
import { day, localStudyDay } from './review.ts'

const millisecondsPerDay = 86_400_000

function dayIndex(key: string) {
  const [year, month, date] = key.split('-').map(Number)
  return Date.UTC(year, month - 1, date) / millisecondsPerDay
}

export function studyStreak(dates: number[], now = Date.now()) {
  const seen = new Set(dates.map(localStudyDay))
  const indices = [...seen].map(dayIndex).sort((a, b) => a - b)
  const todayKey = localStudyDay(now)
  const today = dayIndex(todayKey)
  const anchor = seen.has(todayKey) ? today : today - 1
  let current = 0
  let best = 0
  let runStart = 0
  for (let i = 0; i < indices.length; i++) {
    if (i === 0 || indices[i] !== indices[i - 1] + 1) runStart = i
    const length = i - runStart + 1
    if (length > best) best = length
    if (indices[i] === anchor) current = length
  }
  return { current, best }
}

export function learningRewards(progress: Progress, now = Date.now()) {
  const firsts = new Set<string>()
  const delayedDays = new Set<string>()
  const last = new Map<string, number>()
  for (const attempt of progress.attempts.filter(entry => !entry.retry && entry.mode !== 'diagnostic').sort((a, b) => a.at - b.at)) {
    const key = attempt.conceptId + ':' + attempt.revision
    const previous = last.get(key)
    if (attempt.correct) {
      firsts.add(attempt.conceptId)
      if (previous !== undefined && attempt.at - previous >= day && (attempt.kind === 'recall' || attempt.mode === 'review')) {
        delayedDays.add(key + ':' + localStudyDay(attempt.at))
      }
    }
    last.set(key, attempt.at)
  }
  const xp = firsts.size * 10 + delayedDays.size * 5
  const streak = studyStreak(progress.completed.map(c => c.at), now)
  const badges = [
    { title: 'First mile', description: 'Answer one concept correctly.', earned: firsts.size > 0, symbol: '◆' },
    { title: 'Ten on the dash', description: 'Answer ten different concepts correctly.', earned: firsts.size >= 10, symbol: '✦' },
    { title: 'Back for more', description: 'Complete a three-day study streak.', earned: streak.best >= 3, symbol: '⚡' },
    { title: 'Sticks with you', description: 'Recall a concept correctly on a later day.', earned: delayedDays.size > 0, symbol: '●' },
    { title: 'Practice podium', description: 'Score at least ' + readinessExamScore + ' on a full practice exam or fixed form.', earned: progress.completed.some(c => c.mode === 'exam' && c.score >= readinessExamScore && (c.form !== undefined ? c.total === 25 : c.scope === 'full' && c.total === fullExamLength && c.levelPolicy === levelPolicy)), symbol: '🏆' },
  ]
  return { xp, level: 1 + Math.floor(xp / 100), streak, badges, distinct: firsts.size }
}
