import { minimumGroup, runBlocks } from '../study/grouping.ts'
import { validProfile } from '../profile/profile.ts'
import { validCampaign } from '../story/campaign.ts'
import { validActivities } from './activity-validation.ts'
import outline from '../curriculum/outline.json' with { type: 'json' }
import { fullExamLength, sectionsPerFullExam } from '../study/exam-core.ts'
import { levelPolicy, sectionExamLimit } from './model.ts'
import type { Attempt, Completion, Item, Mode, Progress, StudyRun } from './model.ts'

const format = 'road-ready-sd-progress'
const containerVersion = 1
const modes = ['lesson', 'quiz', 'daily', 'review', 'exam', 'diagnostic', 'recall', 'game'] as const
const examSections = new Set(outline.chapters.map(chapter => chapter.id))
export const backupLimit = 20 * 1024 * 1024

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function integer(value: unknown, lowest = 0, highest = Number.MAX_SAFE_INTEGER): value is number {
  return Number.isSafeInteger(value) && Number(value) >= lowest && Number(value) <= highest
}

function timestamp(value: unknown): value is number {
  return integer(value, 1, 8.64e15)
}

function name(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= 250
}

function mode(value: unknown): value is Mode {
  return typeof value === 'string' && (modes as readonly string[]).includes(value)
}

function item(value: unknown) {
  return object(value) && name(value.conceptId) && integer(value.revision, 1) &&
    (value.kind === 'practice' || value.kind === 'recall' || value.kind === 'variant') &&
    (value.retry === undefined || typeof value.retry === 'boolean') &&
    (value.phase === undefined || value.phase === 'teach' || value.phase === 'check')
}

function form(value: unknown) { return value === 'A' || value === 'B' || value === 'C' }

function sectionId(value: unknown): value is string {
  return typeof value === 'string' && examSections.has(value)
}

function validSectionTotals(totals: ReadonlyMap<string, number>, section?: string) {
  if (section !== undefined) return totals.size === 1 && sectionId(section) && totals.has(section)
  return totals.size === examSections.size && Array.from(examSections).every(id =>
    integer(totals.get(id), sectionsPerFullExam, sectionsPerFullExam + 1))
}

/** The stored section counts must add up to the summary's own score. */
function sectionCountsReconcile(value: unknown, total: number, score: number, section?: string) {
  if (!object(value)) return false
  const totals = new Map<string, number>()
  let correct = 0
  let asked = 0
  for (const [id, row] of Object.entries(value)) {
    if (!object(row) || !integer(row.total, 1, total) || !integer(row.correct, 0, row.total)) return false
    totals.set(id, row.total)
    asked += row.total
    correct += row.correct
  }
  return asked === total && correct === score && validSectionTotals(totals, section)
}

function validSectionOf(value: unknown, length: number, section?: string) {
  if (!Array.isArray(value) || value.length !== length || !value.every(sectionId)) return false
  const totals = new Map<string, number>()
  for (const id of value) totals.set(id, (totals.get(id) ?? 0) + 1)
  return validSectionTotals(totals, section)
}

function validAttempt(value: unknown) {
  return object(value) && item(value) && name(value.sessionId) && mode(value.mode) &&
    integer(value.selected, 0, 2) && value.correct === (value.selected === 0) && timestamp(value.at) &&
    (value.phase === undefined || (value.mode === 'lesson' && value.phase === 'check')) &&
    // A generated exam scores the reserved variant or the source-backed practice item.
    (value.mode !== 'exam' || ((value.kind === 'variant' || value.kind === 'practice') && value.retry === undefined))
}

function validCompletion(value: unknown) {
  if (!object(value) || !name(value.id) || !mode(value.mode) || !timestamp(value.at) ||
    !integer(value.total, 1, 100) || !integer(value.score, 0, value.total)) return false
  if (value.mode !== 'exam') {
    return value.form === undefined && value.scope === undefined && value.section === undefined &&
      value.sections === undefined && value.levelPolicy === undefined
  }
  // A legacy fixed form keeps its v0.9.0 shape.
  if (value.form !== undefined) {
    return form(value.form) && value.total === 25 && value.scope === undefined && value.section === undefined &&
      value.sections === undefined && value.levelPolicy === undefined
  }
  if (value.scope === 'full') {
    return value.section === undefined && value.total === fullExamLength && value.levelPolicy === levelPolicy &&
      sectionCountsReconcile(value.sections, value.total, value.score)
  }
  if (value.scope === 'section') {
    return sectionId(value.section) && value.total <= sectionExamLimit && value.levelPolicy === levelPolicy &&
      sectionCountsReconcile(value.sections, value.total, value.score, value.section)
  }
  return false
}

function validRun(run: unknown): run is StudyRun {
  if (!object(run) || !name(run.id) || !name(run.title) || !mode(run.mode) || run.mode === 'game' ||
    !Array.isArray(run.items) || !Array.isArray(run.answers) || !integer(run.items.length, 1, 100) ||
    run.answers.length !== run.items.length || !integer(run.cursor, 0, run.items.length - 1) ||
    !run.items.every(item) || !run.answers.every(answer => answer === null || integer(answer, 0, 2))) return false
  const items = run.items as Item[]
  if (items.some(entry => entry.phase !== undefined)) {
    if (run.mode !== 'lesson' || items.some(entry => !entry.phase || entry.kind !== 'practice' || entry.retry !== undefined)) return false
    for (const { teaches, checks } of runBlocks(items)) {
      if (teaches.length < minimumGroup || teaches.length !== checks.length ||
        new Set(teaches.map(entry => entry.conceptId)).size !== teaches.length ||
        !teaches.every((entry, index) => sameItem(entry, checks[index]))) return false
    }
  }
  if (run.mode === 'exam') {
    if (new Set(items.map(item => item.conceptId)).size !== items.length) return false
    if (!items.every(item => (item.kind === 'variant' || item.kind === 'practice') && item.retry === undefined)) return false
    if (run.form !== undefined) {
      // The legacy fixed forms are 25 reserved variant scenarios, unchanged.
      return form(run.form) && items.length === 25 && items.every(item => item.kind === 'variant') &&
        run.scope === undefined && run.section === undefined && run.sectionOf === undefined
    }
    if (run.scope === 'full') return items.length === fullExamLength && run.section === undefined && validSectionOf(run.sectionOf, items.length)
    if (run.scope === 'section') return sectionId(run.section) && items.length <= sectionExamLimit && validSectionOf(run.sectionOf, items.length, run.section)
    return false
  }
  // A teaching card carries no answer, so only the checks before the cursor must be answered.
  const teaching = items.map(entry => entry.phase === 'teach')
  if (run.answers.some((answer, index) => teaching[index] && answer !== null)) return false
  return run.form === undefined && run.scope === undefined && run.section === undefined && run.sectionOf === undefined &&
    run.answers.slice(0, run.cursor).every((answer, index) => teaching[index] || answer !== null) &&
    run.answers.slice(run.cursor + 1).every(answer => answer === null)
}

function validateProgress(value: unknown): value is Progress {
  if (!object(value) || value.schema !== 1 || !Array.isArray(value.attempts) || !Array.isArray(value.completed) ||
    !value.attempts.every(validAttempt) || !value.completed.every(validCompletion) ||
    !(value.run === null || validRun(value.run))) return false
  const completed = value.completed as Completion[]
  const ids = new Set(completed.map(completion => completion.id))
  return ids.size === completed.length && (!value.run || !ids.has(value.run.id)) &&
    consistentHistory(value as Progress) && validActivities(value as Progress) && validCampaign(value.campaign) && validProfile(value.profile)
}

function sameItem(left: Item, right: Item) {
  return left.conceptId === right.conceptId && left.revision === right.revision &&
    left.kind === right.kind && Boolean(left.retry) === Boolean(right.retry)
}

function consistentHistory(progress: Progress) {
  const bySession = new Map<string, Attempt[]>()
  for (const attempt of progress.attempts) {
    const rows = bySession.get(attempt.sessionId) ?? []
    // Session IDs identify one activity, including activities left unfinished.
    if (rows.length && rows[0].mode !== attempt.mode) return false
    rows.push(attempt)
    bySession.set(attempt.sessionId, rows)
  }
  const completedIds = new Set(progress.completed.map(row => row.id))
  for (const completion of progress.completed) {
    const rows = bySession.get(completion.id) ?? []
    if (rows.some(row => row.mode !== completion.mode)) return false
    // Older visual games deduplicated repeated concepts; flashcards and memory
    // games save only a completion. Their totals do not describe answer rows.
    if (completion.mode === 'game') continue
    if (rows.length !== completion.total || rows.filter(row => row.correct).length !== completion.score) return false
    if (completion.mode === 'exam' && (new Set(rows.map(row => row.conceptId)).size !== rows.length ||
      (completion.form && rows.some(row => row.kind !== 'variant')))) return false
  }
  // Exam answers are written atomically with submission, never while paused.
  for (const [id, rows] of bySession) {
    if (rows[0].mode === 'exam' && !completedIds.has(id)) return false
  }
  const run = progress.run
  if (!run) return true
  const rows = bySession.get(run.id) ?? []
  if (run.mode === 'exam') return rows.length === 0
  const answered = run.items.flatMap((item, index) => run.answers[index] === null ? [] : [{ item, answer: run.answers[index] }])
  return rows.length === answered.length && rows.every((row, index) =>
    row.mode === run.mode && sameItem(row, answered[index].item) && row.selected === answered[index].answer)
}

export function encodeBackup(progress: Progress, curriculumVersion: number, at = Date.now()) {
  return JSON.stringify({ format, version: containerVersion, savedAt: at, curriculumVersion, progress }, null, 2)
}

export function decodeBackup(json: string, curriculumVersion: number) {
  const message = 'This file is damaged or is not a Road Ready SD backup.'
  let value: unknown
  try { value = JSON.parse(json) } catch { throw new Error(message) }
  if (!object(value) || value.format !== format) throw new Error(message)
  if (value.version !== containerVersion || !integer(value.curriculumVersion, 1, curriculumVersion)) {
    throw new Error('This backup needs a compatible version of Road Ready SD.')
  }
  if (!timestamp(value.savedAt)) throw new Error(message)
  if (!validateProgress(value.progress)) throw new Error('This backup has damaged or inconsistent study history. Your current progress has not changed.')
  return { savedAt: value.savedAt, progress: value.progress }
}

export function restoreCompatible(progress: Progress, revisionFor: (id: string) => number | undefined) {
  const pausedActivityUpdated = progress.run?.items.some(item => revisionFor(item.conceptId) !== item.revision) ?? false
  const activities = progress.activities && Object.fromEntries(Object.entries(progress.activities).filter(([, activity]) =>
    activity.items.every(item => revisionFor(item.conceptId) === item.revision)))
  const activityUpdated = activities && Object.keys(activities).length !== Object.keys(progress.activities!).length
  return { pausedActivityUpdated: pausedActivityUpdated || Boolean(activityUpdated), progress: { ...progress, ...(pausedActivityUpdated ? { run: null } : {}), ...(activities ? { activities } : {}) } }
}

export const progressChangedMessage = 'Progress changed while the file was open.'

export type RestoreCandidate = { progress: Progress; confirmedRev: number }

export function revisionOf(progress: Progress) {
  return progress.rev ?? 0
}

export function progressChangedSince(progress: Progress, confirmedRev: number) {
  return revisionOf(progress) !== confirmedRev
}

/**
 * Prepare a restore inside the write transaction. Returning `current` means
 * there is no confirmed snapshot, so the storage layer performs no write.
 * The backup file's own rev is deliberately discarded: the revision must
 * advance from this device's persisted record so a stale file cannot hide a
 * later conflict.
 */
export function restoreProgress(current: Progress, candidate: RestoreCandidate | undefined): Progress {
  if (!candidate) return current
  if (progressChangedSince(current, candidate.confirmedRev)) throw new Error(progressChangedMessage)
  return { ...candidate.progress, rev: revisionOf(current) + 1 }
}

export function isProgressChangedError(error: unknown) {
  return error instanceof Error && error.message === progressChangedMessage
}

export function hasProgress(progress: Progress) {
  return Boolean(progress.profile || progress.campaign?.checkpoint || progress.campaign?.completed.length ||
    progress.campaign?.collection?.tried.length || progress.campaign?.collection?.assists.length ||
    progress.run || Object.keys(progress.activities ?? {}).length || progress.attempts.length || progress.completed.length)
}
