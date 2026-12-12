import type { Progress, StudyRun, Update } from '../state/model'
import type { StorageDurability } from '../state/durability'
import type { StorageMeta } from '../state/storage'
import type { ComponentType } from 'react'

export type BackupTools = {
  /** How well this browser protects the stored progress, once known. */
  durability: StorageDurability | undefined
  meta: StorageMeta
  /** True when the stored record failed the load-time shape check. */
  damaged: boolean
  recordBackup: () => Promise<void>
  dismissBackupReminder: () => Promise<void>
}

export type Tools = {
  progress: Progress
  update: Update
  start: (run: StudyRun) => void
  leave: () => void
  /** Resume the paused run in place, where the screen offers the learner that action. */
  resume?: () => void
  backup: BackupTools
}

export type StudyFeature = {
  id: string
  section: 'practice' | 'test' | 'progress' | 'settings'
  title: string
  description?: string
  symbol?: string
  /** An illustrative entry image for the practice directory (#151). */
  art?: string
  View: ComponentType<Tools>
}
