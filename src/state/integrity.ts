import type { Progress } from './model.ts'

function object(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

/**
 * A cheap structural check applied when the stored record is read. Deep
 * validation still runs for imported backups; this only keeps a damaged record
 * from reaching the renderer and being overwritten.
 */
export function looksIntact(value: unknown): value is Progress {
  if (!object(value) || value.schema !== 1 || !Array.isArray(value.attempts) || !Array.isArray(value.completed)) return false
  return value.run === null || value.run === undefined ||
    (object(value.run) && Array.isArray(value.run.items) && Array.isArray(value.run.answers))
}
