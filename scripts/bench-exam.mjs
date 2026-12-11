import { readFileSync } from 'node:fs'
import { performance } from 'node:perf_hooks'
import { buildPool, composeFullExam, composeSectionExam } from '../src/study/exam-core.ts'

const content = JSON.parse(readFileSync(new URL('../src/curriculum/content.json', import.meta.url), 'utf8'))
const sections = content.sections
const pool = buildPool(content.concepts, sections)
const sectionEntries = pool.filter(entry => entry.concept.section === sections[4].id)

function mulberry32 (seed) {
  return () => {
    let t = (seed += 0x6D2B79F5)
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A deterministic mixed history; about 40% of entries are scored exam attempts. */
function history (size, seed = 7) {
  const rand = mulberry32(seed)
  return Array.from({ length: size }, (_, index) => {
    const entry = pool[Math.floor(rand() * pool.length)]
    const mode = rand() < 0.4 ? 'exam' : ['lesson', 'quiz', 'review'][Math.floor(rand() * 3)]
    return {
      conceptId: entry.concept.id, revision: entry.concept.revision, kind: 'practice',
      sessionId: 's' + (index % 50), mode, selected: 0, correct: true, at: 1745500000000 + index,
    }
  })
}

function median (values) {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted[Math.floor(sorted.length / 2)]
}

function time (action) {
  const samples = []
  for (let run = 0; run < 5; run++) {
    const started = performance.now()
    action()
    samples.push(performance.now() - started)
  }
  return median(samples)
}

console.log(`local timezone: ${Intl.DateTimeFormat().resolvedOptions().timeZone}`)
console.log('attempts\tfull ms\tsection ms')
for (const size of [1000, 10_000, 30_000]) {
  const attempts = history(size)
  const progress = { schema: 1, attempts, completed: [], run: null }
  const full = time(() => composeFullExam(pool, progress, sections))
  const section = time(() => composeSectionExam(sectionEntries, progress))
  console.log(`${size}\t${full.toFixed(3)}\t${section.toFixed(3)}`)
}
