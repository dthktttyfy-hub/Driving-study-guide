import { validActivities } from './activity-validation.ts'
import type { Mode, Progress, StudyRun } from './model.ts'

const format = 'road-ready-sd-progress'
const containerVersion = 1
const modes = ['lesson', 'quiz', 'daily', 'review', 'exam', 'diagnostic', 'recall', 'game'] as const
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
    (value.retry === undefined || typeof value.retry === 'boolean')
}

function form(value: unknown) { return value === 'A' || value === 'B' || value === 'C' }

function validAttempt(value: unknown) {
  return object(value) && item(value) && name(value.sessionId) && mode(value.mode) &&
    integer(value.selected, 0, 2) && value.correct === (value.selected === 0) && timestamp(value.at) &&
    (value.mode !== 'exam' || (value.kind === 'variant' && value.retry === undefined))
}

function validCompletion(value: unknown) {
  return object(value) && name(value.id) && mode(value.mode) && timestamp(value.at) &&
    integer(value.total, 1, 100) && integer(value.score, 0, value.total) &&
    (value.mode === 'exam' ? form(value.form) && value.total === 25 : value.form === undefined)
}

function validRun(run: unknown): run is StudyRun {
  if (!object(run) || !name(run.id) || !name(run.title) || !mode(run.mode) || run.mode === 'game' ||
    !Array.isArray(run.items) || !Array.isArray(run.answers) || !integer(run.items.length, 1, 100) ||
    run.answers.length !== run.items.length || !integer(run.cursor, 0, run.items.length - 1) ||
    !run.items.every(item) || !run.answers.every(answer => answer === null || integer(answer, 0, 2))) return false
  if (run.mode === 'exam') return form(run.form) && run.items.length === 25 && run.items.every(item => item.kind === 'variant' && item.retry === undefined)
  return run.form === undefined && run.answers.slice(0, run.cursor).every(answer => answer !== null) &&
    run.answers.slice(run.cursor + 1).every(answer => answer === null)
}

function validateProgress(value: unknown): value is Progress {
  if (!object(value) || value.schema !== 1 || !Array.isArray(value.attempts) || !Array.isArray(value.completed) ||
    !value.attempts.every(validAttempt) || !value.completed.every(validCompletion) ||
    !(value.run === null || validRun(value.run))) return false
  const ids = new Set(value.completed.map(completion => completion.id))
  return ids.size === value.completed.length && (!value.run || !ids.has(value.run.id)) && validActivities(value as Progress)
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
  if (!timestamp(value.savedAt) || !validateProgress(value.progress)) throw new Error(message)
  return { savedAt: value.savedAt, progress: value.progress }
}

export function restoreCompatible(progress: Progress, revisionFor: (id: string) => number | undefined) {
  const pausedActivityUpdated = progress.run?.items.some(item => revisionFor(item.conceptId) !== item.revision) ?? false
  const activities = progress.activities && Object.fromEntries(Object.entries(progress.activities).filter(([, activity]) =>
    activity.items.every(item => revisionFor(item.conceptId) === item.revision)))
  const activityUpdated = activities && Object.keys(activities).length !== Object.keys(progress.activities!).length
  return { pausedActivityUpdated: pausedActivityUpdated || Boolean(activityUpdated), progress: { ...progress, ...(pausedActivityUpdated ? { run: null } : {}), ...(activities ? { activities } : {}) } }
}

export function hasProgress(progress: Progress) {
  return Boolean(progress.run || Object.keys(progress.activities ?? {}).length || progress.attempts.length || progress.completed.length)
}
