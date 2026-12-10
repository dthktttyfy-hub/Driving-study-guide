import type { Form, ItemKind } from '../curriculum'
import type { Activity } from './activity'
import type { LearnerProfile } from '../profile/profile.ts'
import type { Campaign } from '../story/campaign.ts'

export type Mode = 'lesson' | 'quiz' | 'daily' | 'review' | 'exam' | 'diagnostic' | 'recall' | 'game'
export type Item = { conceptId: string; revision: number; kind: ItemKind; retry?: boolean; phase?: 'teach' | 'check' }
export type Attempt = Item & { sessionId: string; mode: Mode; selected: number; correct: boolean; at: number }
/** A full ten-section simulation or a focused test of one section. */
export type ExamScope = 'full' | 'section'
export type SectionCount = { correct: number; total: number }
export type SectionCounts = Record<string, SectionCount>
/** Bump only when the level bands change; stored attempts keep the policy they were scored under. */
export const levelPolicy = 1
/** A focused section test samples at most this many questions. */
export const sectionExamLimit = 10
export type StudyRun = {
  id: string
  mode: Mode
  title: string
  chapter?: string
  subsection?: string
  items: Item[]
  cursor: number
  answers: (number | null)[]
  form?: Form
  scope?: ExamScope
  section?: string
  /** The printed section of each item, recorded when the run was generated. */
  sectionOf?: string[]
}
export type Completion = {
  id: string
  mode: Mode
  at: number
  score: number
  total: number
  form?: Form
  scope?: ExamScope
  section?: string
  sections?: SectionCounts
  levelPolicy?: number
}

/** Counts one attempt's answers by the printed section each question came from. */
export function sectionCounts (items: Item[], answers: (number | null)[], sectionOf: readonly string[]): SectionCounts {
  const counts: SectionCounts = {}
  items.forEach((item, index) => {
    const section = sectionOf[index]
    if (!section) return
    const row = counts[section] ?? { correct: 0, total: 0 }
    row.total += 1
    if (answers[index] === 0) row.correct += 1
    counts[section] = row
  })
  return counts
}
export type Progress = {
  schema: 1
  /** Monotonic device-local revision. Absent on records written before revisions existed, which counts as 0. */
  rev?: number
  campaign?: Campaign
  profile?: LearnerProfile
  activities?: Record<string, Activity>
  attempts: Attempt[]
  completed: Completion[]
  run: StudyRun | null
}

export const emptyProgress = (): Progress => ({ schema: 1, attempts: [], completed: [], run: null })
export type Update = (apply: (progress: Progress) => Progress) => Promise<void>

export function recordAnswer(progress: Progress, runId: string, cursor: number, selected: number, at: number): Progress {
  const run = progress.run
  if (!run || run.id !== runId || run.cursor !== cursor || run.answers[cursor] !== null) return progress
  const answers = [...run.answers]
  answers[cursor] = selected
  const attempts = run.mode === 'exam' ? progress.attempts :
    [...progress.attempts, { ...run.items[cursor], sessionId: run.id, mode: run.mode, selected, correct: selected === 0, at }]
  return { ...progress, attempts, run: { ...run, answers } }
}

export function advance(progress: Progress, runId: string, cursor: number, at: number): Progress {
  const run = progress.run
  if (!run || run.id !== runId || run.mode === 'exam' || run.cursor !== cursor || run.answers[cursor] === null) return progress
  const item = run.items[cursor]
  const retry = (run.mode === 'quiz' || run.mode === 'daily' || run.mode === 'review') && !item.retry && run.answers[cursor] !== 0
  if (retry) {
    const replacement = { ...item, kind: item.kind === 'recall' ? 'practice' as const : 'recall' as const, retry: true }
    return { ...progress, run: { ...run, items: [...run.items, replacement], answers: [...run.answers, null], cursor: cursor + 1 } }
  }
  if (cursor < run.items.length - 1) return { ...progress, run: { ...run, cursor: cursor + 1 } }
  return finishRun(progress, run, at)
}

/** Advance a teaching card. Teaching cards carry no answer, so they advance without one. */
export function advanceTeaching(progress: Progress, runId: string, cursor: number, at: number): Progress {
  const run = progress.run
  if (!run || run.id !== runId || run.mode === 'exam' || run.cursor !== cursor) return progress
  if (run.items[cursor]?.phase !== 'teach') return progress
  if (cursor < run.items.length - 1) return { ...progress, run: { ...run, cursor: cursor + 1 } }
  return finishRun(progress, run, at)
}

function finishRun(progress: Progress, run: StudyRun, at: number): Progress {
  const scored = run.items.filter(item => item.phase !== 'teach')
  const score = run.answers.filter((answer, index) => answer === 0 && run.items[index].phase !== 'teach').length
  // One immutable summary per submission. Exam runs the generator composed also
  // record the scope, the per-section counts and the level policy they used.
  const summary: Completion = { id: run.id, mode: run.mode, at, score, total: scored.length, ...(run.form ? { form: run.form } : {}) }
  if (run.mode === 'exam' && run.scope) {
    summary.scope = run.scope
    summary.levelPolicy = levelPolicy
    summary.sections = sectionCounts(run.items, run.answers, run.sectionOf ?? [])
    if (run.section) summary.section = run.section
  }
  const completed = [...progress.completed, summary]
  const attempts = run.mode === 'exam'
    ? [...progress.attempts, ...run.items.map((item, index) => ({ ...item, sessionId: run.id, mode: run.mode, selected: run.answers[index]!, correct: run.answers[index] === 0, at }))]
    : progress.attempts
  return { ...progress, attempts, completed, run: null }
}

export function moveExam(progress: Progress, runId: string, cursor: number, target: number): Progress {
  const run = progress.run
  if (!run || run.id !== runId || run.mode !== 'exam' || run.cursor !== cursor || !Number.isInteger(target) || target < 0 || target >= run.items.length) return progress
  return { ...progress, run: { ...run, cursor: target } }
}

export function setExamAnswer(progress: Progress, runId: string, cursor: number, option: number): Progress {
  const run = progress.run
  if (!run || run.id !== runId || run.mode !== 'exam' || run.cursor !== cursor || ![0, 1, 2].includes(option)) return progress
  const answers = [...run.answers]
  answers[cursor] = option
  return { ...progress, run: { ...run, answers } }
}

export function submitExam(progress: Progress, runId: string, at: number): Progress {
  const run = progress.run
  if (!run || run.id !== runId || run.mode !== 'exam' || run.items.length !== run.answers.length || run.answers.some(answer => answer === null)) return progress
  return finishRun(progress, run, at)
}
