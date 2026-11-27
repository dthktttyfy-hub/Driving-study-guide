import type { Progress } from '../state/model.ts'
import { day, localStudyDay } from './review.ts'

export function studyStreak(dates: number[], now = Date.now()) {
  const days = new Set(dates.map(localStudyDay))
  const cursor = new Date(now)
  const previousDay = () => cursor.setDate(cursor.getDate() - 1)
  if (!days.has(localStudyDay(now))) previousDay()
  let current = 0
  while (days.has(localStudyDay(cursor.getTime()))) {
    current++
    previousDay()
  }
  let best = 0
  for (const key of days) {
    const [year, month, date] = key.split('-').map(Number)
    cursor.setFullYear(year, month - 1, date)
    let length = 0
    while (days.has(localStudyDay(cursor.getTime()))) {
      length++
      previousDay()
    }
    best = Math.max(best, length)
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
    { title: 'Practice podium', description: 'Score at least 22 on an app practice form.', earned: progress.completed.some(c => c.mode === 'exam' && c.total === 25 && c.score >= 22), symbol: '🏆' },
  ]
  return { xp, level: 1 + Math.floor(xp / 100), streak, badges, distinct: firsts.size }
}
