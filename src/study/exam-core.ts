// Exam composition, levels and history are kept free of JSON imports so unit
// tests can exercise the real generator with the shipped curriculum data.
import type { Item, Progress, SectionCounts } from '../state/model'

/** A full simulation covers the ten printed sections; 20/25 is the practice pass mark. */
export const fullExamLength = 25
export const sectionsPerFullExam = 2
export const rotatingSlots = fullExamLength - sectionsPerFullExam * 10
export const practicePassScore = 20
/** Readiness asks for a safety margin over the practice pass mark. */
export const readinessExamScore = 22

export type ExamSection = { id: string; title: string }
/** An exam item kind: the reserved variant, or the source-backed practice question. */
export type ExamItemKind = 'practice' | 'variant'
export type PoolEntry = { concept: { id: string; revision: number; section: string }; kind: ExamItemKind; source: string; order: number }
export type ExamComposition = { items: Item[]; sectionOf: string[] }

// The practice items test what the pictured sign or diagram communicates.
// Their reserved variants describe the figure or ask about a different scene.
const visualPracticeItems = new Set([
  'warn-sign', 'rr-sign', 'divided-highway-begins', 'sharp-curve-sign', 'guide-signs', 'night-beams',
])

export function poolBySection (pool: readonly PoolEntry[], sections: readonly ExamSection[]): Map<string, PoolEntry[]> {
  const bySection = new Map<string, PoolEntry[]>()
  for (const section of sections) bySection.set(section.id, [])
  for (const entry of pool) bySection.get(entry.concept.section)?.push(entry)
  return bySection
}

/**
 * The pool covers every curriculum objective: a concept with a reserved exam
 * scenario uses its variant unless the practice item better assesses the
 * manual figure. Other objectives use their source-backed practice questions.
 */
export function buildPool<T extends { id: string; revision: number; section: string; pages: string; variant?: unknown }> (
  concepts: readonly T[],
  sections: readonly ExamSection[],
): PoolEntry[] {
  const known = new Set(sections.map(section => section.id))
  return concepts.map((concept, index) => {
    if (!known.has(concept.section)) throw new Error(`The exam pool maps ${concept.id} to the unknown section ${concept.section}.`)
    const kind = concept.variant && !visualPracticeItems.has(concept.id) ? 'variant' : 'practice'
    return { concept, kind, source: concept.pages, order: index }
  })
}

/**
 * The pool must offer at least two questions in every section and enough
 * questions for a complete simulation. The generator fails loudly instead of
 * composing a short or unbalanced exam.
 */
export function assertExamPool (pool: readonly PoolEntry[], sections: readonly ExamSection[]) {
  const bySection = poolBySection(pool, sections)
  for (const section of sections) {
    const entries = bySection.get(section.id) ?? []
    if (entries.length < sectionsPerFullExam) {
      throw new Error(`The exam pool needs at least ${sectionsPerFullExam} questions in ${section.title}; the curriculum offers ${entries.length}.`)
    }
  }
  if (pool.length < fullExamLength) throw new Error(`The exam pool needs at least ${fullExamLength} questions; the curriculum offers ${pool.length}.`)
  // The five rotating slots each need a third candidate in a distinct section,
  // so those five sections must offer at least three questions each.
  const rotatingSections = sections.filter(section => (bySection.get(section.id) ?? []).length >= sectionsPerFullExam + 1).length
  if (rotatingSections < rotatingSlots) {
    throw new Error(`The exam pool needs at least ${rotatingSlots} sections with ${sectionsPerFullExam + 1} questions for the rotating slots; the curriculum offers ${rotatingSections}.`)
  }
}

/** How often questions appeared in scored exam attempts, read once per composition. */
type ExamExposure = {
  concept: (conceptId: string) => number
  section: (sectionId: string) => number
}

/**
 * One pass over the stored attempts builds every count a composition needs:
 * per concept, and per pool section. The previous shape rescanned the whole
 * history for each pool entry, so cost grew with pool size times history.
 */
function examExposure (progress: Pick<Progress, 'attempts'>, pool: readonly PoolEntry[]): ExamExposure {
  const conceptCounts = new Map<string, number>()
  const conceptSection = new Map(pool.map(entry => [entry.concept.id, entry.concept.section]))
  const sectionCounts = new Map<string, number>()
  for (const attempt of progress.attempts) {
    if (attempt.mode !== 'exam') continue
    conceptCounts.set(attempt.conceptId, (conceptCounts.get(attempt.conceptId) ?? 0) + 1)
    const section = conceptSection.get(attempt.conceptId)
    if (section !== undefined) sectionCounts.set(section, (sectionCounts.get(section) ?? 0) + 1)
  }
  return {
    concept: conceptId => conceptCounts.get(conceptId) ?? 0,
    section: sectionId => sectionCounts.get(sectionId) ?? 0,
  }
}

/** The least seen questions in a section, so retakes cycle through the pool. */
function leastSeen (entries: readonly PoolEntry[], exposure: ExamExposure, count: number) {
  return [...entries]
    .sort((left, right) => exposure.concept(left.concept.id) - exposure.concept(right.concept.id) || left.order - right.order)
    .slice(0, count)
}

const asItem = (entry: PoolEntry): Item => ({ conceptId: entry.concept.id, revision: entry.concept.revision, kind: entry.kind })

/**
 * A full simulation: two questions from each of the ten sections, plus five
 * rotating slots in five distinct sections. The rotating slots go to the
 * least seen candidates so the pool cycles over repeated attempts.
 */
export function composeFullExam (pool: readonly PoolEntry[], progress: Pick<Progress, 'attempts'>, sections: readonly ExamSection[]): ExamComposition {
  assertExamPool(pool, sections)
  const bySection = poolBySection(pool, sections)
  const exposure = examExposure(progress, pool)
  const picks: PoolEntry[] = []
  const rotating: PoolEntry[] = []
  for (const section of sections) {
    const entries = bySection.get(section.id)!
    const chosen = leastSeen(entries, exposure, sectionsPerFullExam + 1)
    picks.push(...chosen.slice(0, sectionsPerFullExam))
    if (chosen[sectionsPerFullExam]) rotating.push(chosen[sectionsPerFullExam])
  }
  rotating.sort((left, right) =>
    exposure.concept(left.concept.id) - exposure.concept(right.concept.id) ||
    exposure.section(left.concept.section) - exposure.section(right.concept.section) ||
    left.order - right.order)
  picks.push(...rotating.slice(0, rotatingSlots))
  return { items: picks.map(asItem), sectionOf: picks.map(entry => entry.concept.section) }
}

/** A focused test: up to ten least seen questions from one section. */
export function composeSectionExam (entries: readonly PoolEntry[], progress: Pick<Progress, 'attempts'>, limit = 10): ExamComposition {
  if (!entries.length) throw new Error('This section has no questions in the exam pool.')
  const picks = leastSeen(entries, examExposure(progress, entries), Math.min(limit, entries.length))
  return { items: picks.map(asItem), sectionOf: picks.map(entry => entry.concept.section) }
}

export type AttemptLevel = { id: 'explorer' | 'building' | 'proficient' | 'master'; label: string }

/**
 * Levels use the unrounded fraction so a section test with a small denominator
 * still lands in the band its exact result deserves.
 */
export function attemptLevel (score: number, total: number): AttemptLevel {
  const ratio = total > 0 ? score / total : 0
  if (ratio >= 1) return { id: 'master', label: 'Master' }
  if (ratio >= 0.8) return { id: 'proficient', label: 'Proficient' }
  if (ratio >= 0.6) return { id: 'building', label: 'Building Skills' }
  return { id: 'explorer', label: 'Explorer' }
}

/** How many more correct answers reach the next band, shown in correct answers. */
export function nextLevel (score: number, total: number): { needed: number; label: string } | undefined {
  const ratio = total > 0 ? score / total : 0
  const bands: [number, string][] = [[0.6, 'Building Skills'], [0.8, 'Proficient'], [1, 'Master']]
  for (const [threshold, label] of bands) {
    if (ratio < threshold) return { needed: Math.ceil(threshold * total) - score, label }
  }
  return undefined
}

export function percentLabel (score: number, total: number) {
  const percent = total > 0 ? (score / total) * 100 : 0
  return (Math.round(percent * 10) / 10).toLocaleString(undefined, { maximumFractionDigits: 1 }) + '%'
}

export type Recommendation = { section: ExamSection; correct: number; total: number; accuracy: number }

/** Sections with mistakes, weakest first; ties by most misses, then printed order. */
export function recommendSections (counts: SectionCounts, sections: readonly ExamSection[], limit = 3): Recommendation[] {
  return sections
    .map(section => ({ section, ...(counts[section.id] ?? { correct: 0, total: 0 }) }))
    .filter(row => row.total > 0 && row.correct < row.total)
    .sort((left, right) =>
      left.correct / left.total - right.correct / right.total ||
      (right.total - right.correct) - (left.total - left.correct) ||
      sections.indexOf(left.section) - sections.indexOf(right.section))
    .slice(0, limit)
    .map(row => ({ ...row, accuracy: row.correct / row.total }))
}

export type AttemptRow = { sessionId: string; conceptId: string; correct: boolean }

/**
 * The section counts of a stored attempt. Newer summaries store them; a legacy
 * form derives them from its saved answers, and returns undefined when the
 * detail cannot be reconstructed.
 */
export function breakdownFor (
  completion: { id: string; sections?: SectionCounts },
  attempts: readonly AttemptRow[],
  sectionOf: (conceptId: string) => string | undefined,
): SectionCounts | undefined {
  if (completion.sections) return completion.sections
  const rows = attempts.filter(attempt => attempt.sessionId === completion.id)
  if (!rows.length) return undefined
  const counts: SectionCounts = {}
  for (const row of rows) {
    const section = sectionOf(row.conceptId)
    if (!section) return undefined
    const count = counts[section] ?? { correct: 0, total: 0 }
    count.total += 1
    if (row.correct) count.correct += 1
    counts[section] = count
  }
  return Object.keys(counts).length ? counts : undefined
}

export type AttemptKind = 'full' | 'section' | 'legacy' | 'other'
export type CompletionShape = { scope?: string; section?: string; form?: string }

export function attemptKind (completion: CompletionShape): AttemptKind {
  if (completion.scope === 'full') return 'full'
  if (completion.scope === 'section' && completion.section) return 'section'
  if (completion.form) return 'legacy'
  return 'other'
}

/** Chronological scored attempts, oldest first. */
export function scoredAttempts<T extends { mode: string; at: number }> (completed: readonly T[]): T[] {
  return completed.filter(row => row.mode === 'exam').slice().sort((left, right) => left.at - right.at)
}

export type HistoryFilter = { kind: 'all' | 'full' | 'legacy' } | { kind: 'section'; section: string }

export function filterAttempts<T extends CompletionShape> (completed: readonly T[], filter: HistoryFilter): T[] {
  if (filter.kind === 'all') return [...completed]
  return completed.filter(row => {
    const kind = attemptKind(row)
    if (filter.kind === 'section') return kind === 'section' && row.section === filter.section
    return kind === filter.kind
  })
}

export type HistoryStats<T> = {
  attempts: T[]
  latest?: T
  best?: T
  change?: number
  changeFrom?: T
}

/**
 * Two attempts are comparable when they are the same test: the same scope, the
 * same section for a section test, and the same fixed form for a legacy form.
 * A full exam and a section test score out of different denominators, so their
 * percentages must not be compared.
 */
function comparable (row: CompletionShape, latest: CompletionShape) {
  const kind = attemptKind(latest)
  if (attemptKind(row) !== kind) return false
  if (kind === 'section') return row.section === latest.section
  if (kind === 'legacy') return row.form === latest.form
  return true
}

/**
 * Latest, personal best and the percentage-point change against the preceding
 * comparable attempt for the current filter. The All-tests view only reports a
 * change when an earlier attempt of the same scope (and section or form) exists.
 */
export function historyStats<T extends { score: number; total: number; mode: string; at: number } & CompletionShape> (completed: readonly T[], filter: HistoryFilter = { kind: 'all' }): HistoryStats<T> {
  // Test history is exam history: lesson, quiz and game completions never
  // belong in the chart or the dated attempt list.
  const attempts = filterAttempts(scoredAttempts(completed), filter)
  if (!attempts.length) return { attempts }
  const latest = attempts[attempts.length - 1]
  const previous = attempts.slice(0, -1).reverse().find(row => comparable(row, latest))
  const best = attempts.reduce((winner, row) => row.score / row.total > winner.score / winner.total ? row : winner, attempts[0])
  return {
    attempts,
    latest,
    best,
    ...(previous ? { change: (latest.score / latest.total - previous.score / previous.total) * 100, changeFrom: previous } : {}),
  }
}
