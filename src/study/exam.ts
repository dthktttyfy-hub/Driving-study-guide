import { curriculum } from '../curriculum'
import { sectionExamLimit } from '../state/model'
import type { Progress, StudyRun } from '../state/model'
import { buildPool, composeFullExam, composeSectionExam } from './exam-core'
import type { ExamComposition, PoolEntry } from './exam-core'

export * from './exam-core'
export { levelPolicy, sectionExamLimit } from '../state/model'

/**
 * The assessable pool: every curriculum objective mapped to its section, its
 * printed manual pages and the reviewed item that scores it. A concept with a
 * reserved exam scenario uses its variant; every other objective uses its
 * source-backed practice question, so no objective is left out of the rotating
 * exams. This is the reviewed bank behind the fixed forms too.
 */
export function examPool (): PoolEntry[] {
  return buildPool(curriculum.concepts, curriculum.sections)
}

function buildExamRun (title: string, composition: ExamComposition, extra: Partial<StudyRun>): StudyRun {
  return {
    id: crypto.randomUUID(), mode: 'exam', title, cursor: 0, ...extra,
    items: composition.items, answers: composition.items.map(() => null), sectionOf: composition.sectionOf,
  }
}

export function fullExamRun (progress: Progress): StudyRun {
  return buildExamRun('Full practice exam', composeFullExam(examPool(), progress, curriculum.sections), { scope: 'full' })
}

export function sectionExamRun (progress: Progress, sectionId: string): StudyRun {
  const section = curriculum.sections.find(candidate => candidate.id === sectionId)
  if (!section) throw new Error('Unknown section ' + sectionId)
  const entries = examPool().filter(entry => entry.concept.section === sectionId)
  return buildExamRun('Section test: ' + section.title, composeSectionExam(entries, progress, sectionExamLimit), { scope: 'section', section: sectionId })
}

export function sectionTitle (id: string) {
  return curriculum.sections.find(section => section.id === id)?.title ?? id
}

export function examScopeLabel (scope: 'full' | 'section' | undefined, sectionId?: string) {
  if (scope === 'section') return 'Section test: ' + sectionTitle(sectionId ?? '')
  if (scope === 'full') return 'Full practice exam'
  return 'Practice form'
}

export function levelScope (completion: { scope?: string; section?: string; form?: string }) {
  if (completion.scope === 'section') return examScopeLabel('section', completion.section)
  if (completion.scope === 'full') return examScopeLabel('full')
  return completion.form ? 'Practice form ' + completion.form : 'Practice exam'
}
