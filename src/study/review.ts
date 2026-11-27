import type { Attempt } from '../state/model'

export const day = 24 * 60 * 60 * 1000
const intervals = [1, 3, 7]

export function localStudyDay(at: number) {
  const date = new Date(at)
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].map(n => String(n).padStart(2, '0')).join('-')
}

export type ReviewSchedule = { due: number; step: number; missed: boolean }

export function scheduleReview(attempts: Attempt[]): ReviewSchedule | undefined {
  let schedule: ReviewSchedule | undefined
  for (const attempt of attempts.filter(a => !a.retry && a.mode !== 'diagnostic').sort((a, b) => a.at - b.at)) {
    if (!attempt.correct) { schedule = { due: attempt.at, step: -1, missed: true }; continue }
    if (schedule && attempt.at < schedule.due) continue
    const step = Math.min((schedule?.step ?? -1) + 1, intervals.length - 1)
    schedule = { due: attempt.at + intervals[step] * day, step, missed: false }
  }
  return schedule
}
