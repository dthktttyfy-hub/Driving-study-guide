import { day } from '../study/review.ts'

export type StorageDurability = 'persisted' | 'best-effort' | 'unsupported'

/** The parts of the StorageManager API the durability check uses, injectable for tests. */
export type PersistableStorage = Partial<Pick<StorageManager, 'persisted' | 'persist'>>

/** Read the protection already granted by the browser without prompting. */
export async function storageDurability(): Promise<StorageDurability> {
  try {
    const storage = globalThis.navigator?.storage
    if (typeof storage?.persisted !== 'function') return 'unsupported'
    return await storage.persisted() ? 'persisted' : 'best-effort'
  } catch {
    return 'unsupported'
  }
}

/**
 * Ask the browser once to keep this origin's storage. Called after the first
 * successful write with real progress, so the browser sees a reason to protect
 * the learner's data. Never throws.
 */
export async function requestPersistence(storage?: PersistableStorage): Promise<StorageDurability> {
  try {
    storage ??= globalThis.navigator?.storage
    if (typeof storage?.persisted !== 'function') return 'unsupported'
    if (await storage.persisted()) return 'persisted'
    if (typeof storage.persist !== 'function') return 'best-effort'
    return await storage.persist() ? 'persisted' : 'best-effort'
  } catch {
    return 'unsupported'
  }
}

/** True when a learner with progress has never backed up or the last backup is 14+ days old. */
export function backupDue(lastBackupAt: number | undefined, hasProgress: boolean, now: number) {
  if (!hasProgress) return false
  return lastBackupAt === undefined || now - lastBackupAt >= 14 * day
}
