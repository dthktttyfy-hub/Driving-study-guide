import { curriculum } from '../curriculum'
import { sectionExamLimit } from '../state/model'
import type { Progress, StudyRun } from '../state/model'
import { composeFullExam, composeSectionExam } from './exam-core'
import type { ExamComposition, PoolEntry } from './exam-core'

export * from './exam-core'
export { levelPolicy, sectionExamLimit } from '../state/model'

/**
 * The assessable pool: every concept that reserves an exam scenario, mapped to
 * its section and printed manual pages. This is the reviewed question bank
 * behind the fixed forms, the full simulation and the section tests.
 */
export function examPool (): PoolEntry[] {
  const order = new Map(curriculum.concepts.map((concept, index) => [concept.id, index]))
  return curriculum.concepts
    .filter(concept => concept.variant)
    .map(concept => ({ concept, source: concept.pages, order: order.get(concept.id) ?? 0 }))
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
