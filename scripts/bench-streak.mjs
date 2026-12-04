import { performance } from 'node:perf_hooks'
import { studyStreak } from '../src/study/rewards.ts'

function consecutiveNoons(days) {
  const start = new Date(2020, 0, 1, 12)
  return Array.from({ length: days }, (_, index) => {
    const date = new Date(start)
    date.setDate(start.getDate() + index)
    return date.getTime()
  })
}

function median(values) {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

const rows = []
for (const days of [90, 365, 730, 2000]) {
  const dates = consecutiveNoons(days)
  const now = dates[dates.length - 1]
  studyStreak(dates, now)
  const samples = []
  for (let run = 0; run < 5; run++) {
    const started = performance.now()
    studyStreak(dates, now)
    samples.push(performance.now() - started)
  }
  rows.push({ days, median: median(samples) })
}

console.log(`local timezone: ${Intl.DateTimeFormat().resolvedOptions().timeZone}`)
console.log('days\tmedian ms')
for (const row of rows) console.log(`${row.days}\t${row.median.toFixed(3)}`)
