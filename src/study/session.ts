import { conceptsById, curriculum } from '../curriculum'
import type { Concept, Form, ItemKind } from '../curriculum'
import { chapterFor, conceptsIn, outline } from '../curriculum/outline'
import { lessonGroups } from './grouping'
import { scheduleReview } from './review'
import type { Item, Mode, Progress, StudyRun } from '../state/model'

export type Location = { chapter: string; subsection: string }

export function createRun(mode: Mode, title: string, concepts: Concept[], kind: ItemKind = 'practice', form?: Form, location?: Location): StudyRun {
  return {
    id: crypto.randomUUID(), mode, title, cursor: 0, ...(form ? { form } : {}), ...(location ?? {}),
    items: concepts.map(concept => ({ conceptId: concept.id, revision: concept.revision, kind })),
    answers: concepts.map(() => null),
  }
}

export function studied(progress: Progress, concept: Concept) {
  return progress.attempts.some(attempt => attempt.conceptId === concept.id && attempt.revision === concept.revision && attempt.correct)
}

export function lessonFor(sectionId: string, progress: Progress, subsectionId?: string) {
  const all = conceptsIn(sectionId, subsectionId)
  const remaining = all.filter(concept => !studied(progress, concept))
  return (remaining.length ? remaining : all).slice(0, 4)
}

function buildRun(mode: Mode, title: string, items: Item[], extra: Partial<StudyRun> = {}): StudyRun {
  return { id: crypto.randomUUID(), mode, title, cursor: 0, ...extra, items, answers: items.map(() => null) }
}

/**
 * A lesson opened from the printed outline: a group of at least three concepts is
 * taught first, and then one group check reviews all of them.
 */
export function lessonRun(sectionId: string, progress: Progress, subsectionId?: string): StudyRun {
  const chapter = chapterFor(sectionId)
  if (!chapter) throw new Error('Unknown chapter ' + sectionId)
  const subsection = subsectionId === undefined ? undefined : chapter.subsections.find(entry => entry.id === subsectionId)
  const title = subsection?.title ?? chapter.title
  const chosen = lessonFor(sectionId, progress, subsectionId)
  const pool = [...conceptsIn(sectionId, subsectionId), ...conceptsIn(sectionId)]
  const groups = lessonGroups(chosen, pool)
  const items: Item[] = groups.flatMap(group => [
    ...group.map(concept => ({ conceptId: concept.id, revision: concept.revision, kind: 'practice' as const, phase: 'teach' as const })),
    ...group.map(concept => ({ conceptId: concept.id, revision: concept.revision, kind: 'practice' as const, phase: 'check' as const })),
  ])
  return buildRun('lesson', title, items, { chapter: chapter.title, subsection: title })
}

export function nextLesson(progress: Progress) {
  // Road rules come first in the study route, as before: the printed chapter order
  // is what Learn shows, while Today still starts learners on the rules of the road.
  const sequence = ['rules', 'general', 'safe', 'before', 'basic', 'sharing', 'fitness', 'emergencies', 'special', 'license']
  const chapterId = sequence.find(id => conceptsIn(id).some(concept => !studied(progress, concept))) ?? sequence[0]
  return lessonRun(chapterId, progress)
}

export function canResume(run: StudyRun) {
  return run.items.every(item => conceptsById.get(item.conceptId)?.revision === item.revision)
}

export function currentConcept(run: StudyRun) {
  const item = run.items[run.cursor]
  const concept = item ? conceptsById.get(item.conceptId) : undefined
  return concept?.revision === item?.revision ? concept : undefined
}

export function dueForReview(progress: Progress, at = Date.now()) {
  return curriculum.concepts.flatMap(concept => {
    const schedule = scheduleReview(progress.attempts.filter(a => a.conceptId === concept.id && a.revision === concept.revision))
    return schedule && schedule.due <= at ? [{ concept, ...schedule }] : []
  }).sort((a, b) => Number(b.missed) - Number(a.missed) || a.due - b.due)
}

export function quickQuiz(progress: Progress, mode: 'quiz' | 'daily' = 'quiz') {
  const due = dueForReview(progress).map(entry => entry.concept)
  const seen = new Set(progress.attempts.filter(a => !a.retry).map(a => a.conceptId + ':' + a.revision))
  const ordered = [...new Set([...due, ...curriculum.concepts.filter(c => !seen.has(c.id + ':' + c.revision)), ...curriculum.concepts])]
  const selected = ordered.slice(0, 4)
  const dueIds = new Set(due.map(c => c.id))
  const run = createRun(mode, mode === 'daily' ? 'Daily challenge' : 'Quick quiz', selected)
  return { ...run, items: run.items.map(item => dueIds.has(item.conceptId) ? { ...item, kind: 'recall' as const } : item) }
}

export function reviewRun(progress: Progress, at = Date.now()) {
  const due = dueForReview(progress, at).slice(0, 4).map(entry => entry.concept)
  return due.length ? createRun('review', 'Review due', due, 'recall') : undefined
}
