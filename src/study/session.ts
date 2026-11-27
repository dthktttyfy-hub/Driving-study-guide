import { conceptsById, curriculum } from '../curriculum'
import type { Concept, Form, ItemKind } from '../curriculum'
import type { Mode, Progress, StudyRun } from '../state/model'

export function createRun(mode: Mode, title: string, concepts: Concept[], kind: ItemKind = 'practice', form?: Form): StudyRun {
  return {
    id: crypto.randomUUID(), mode, title, cursor: 0, ...(form ? { form } : {}),
    items: concepts.map(concept => ({ conceptId: concept.id, revision: concept.revision, kind })),
    answers: concepts.map(() => null),
  }
}

export function studied(progress: Progress, concept: Concept) {
  return progress.attempts.some(attempt => attempt.conceptId === concept.id && attempt.revision === concept.revision && attempt.correct)
}

export function lessonFor(sectionId: string, progress: Progress) {
  const all = curriculum.concepts.filter(concept => concept.section === sectionId)
  const remaining = all.filter(concept => !studied(progress, concept))
  return (remaining.length ? remaining : all).slice(0, 4)
}

export function nextLesson(progress: Progress) {
  const sequence = ['rules', 'general', 'safe', 'before', 'basic', 'sharing', 'fitness', 'emergencies', 'special', 'license']
  const sectionId = sequence.find(id => {
    const concepts = curriculum.concepts.filter(concept => concept.section === id)
    return concepts.some(concept => !studied(progress, concept))
  }) ?? sequence[0]
  const section = curriculum.sections.find(candidate => candidate.id === sectionId)!
  return createRun('lesson', section.title, lessonFor(sectionId, progress))
}

export function currentConcept(run: StudyRun) {
  const item = run.items[run.cursor]
  const concept = item ? conceptsById.get(item.conceptId) : undefined
  return concept?.revision === item?.revision ? concept : undefined
}
