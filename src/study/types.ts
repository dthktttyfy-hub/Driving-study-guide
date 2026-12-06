import type { Progress, StudyRun, Update } from '../state/model'
import type { ComponentType } from 'react'

export type Tools = {
  progress: Progress
  update: Update
  start: (run: StudyRun) => void
  leave: () => void
  /** Resume the paused run in place, where the screen offers the learner that action. */
  resume?: () => void
}

export type StudyFeature = {
  id: string
  section: 'practice' | 'test' | 'progress' | 'settings'
  title: string
  description?: string
  symbol?: string
  View: ComponentType<Tools>
}
