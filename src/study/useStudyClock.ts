import { useEffect, useState } from 'react'
import type { Attempt, Progress } from '../state/model'
import { day, scheduleReview } from './review'

function nextBoundary(progress: Progress, now: number) {
  const midnight = new Date(now)
  midnight.setHours(24, 0, 0, 0)
  let next = midnight.getTime()
  const consider = (at: number) => { if (at > now) next = Math.min(next, at) }
  const histories = new Map<string, Attempt[]>()
  for (const attempt of progress.attempts) {
    const key = attempt.conceptId + ':' + attempt.revision
    const history = histories.get(key) ?? []
    history.push(attempt)
    histories.set(key, history)
    consider(attempt.at)
  }
  for (const history of histories.values()) {
    const schedule = scheduleReview(history)
    if (schedule) consider(schedule.due)
  }
  for (const completion of progress.completed) {
    consider(completion.at)
    if (completion.mode === 'diagnostic' || completion.mode === 'recall') consider(completion.at + day)
    if (completion.mode === 'exam') consider(completion.at + 14 * day + 1)
  }
  return next
}

// Timers cover an open screen. Foreground events cover suspended tabs and
// changes to the device clock without remounting an activity or its inputs.
export function useStudyClock(progress: Progress) {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>
    function refresh() {
      clearTimeout(timer)
      const current = Date.now()
      setNow(current)
      timer = setTimeout(refresh, Math.max(1, nextBoundary(progress, current) - current))
    }
    function visible() { if (document.visibilityState === 'visible') refresh() }
    refresh()
    document.addEventListener('visibilitychange', visible)
    window.addEventListener('focus', refresh)
    window.addEventListener('pageshow', refresh)
    return () => {
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', visible)
      window.removeEventListener('focus', refresh)
      window.removeEventListener('pageshow', refresh)
    }
  }, [progress])
  return now
}
