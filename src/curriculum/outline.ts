import data from './outline.json'
import { curriculum } from './index'
import type { Concept } from './index'

export type Subsection = { id: string; title: string; page: number; reference?: boolean }
export type Chapter = { id: string; title: string; page: number; subsections: Subsection[] }
export type Outline = { sourcePage: string; review: { title: string; page: number; chapter: string }; chapters: Chapter[] }

/**
 * The printed table of contents (pp. 3–4) of the pinned manual, in printed order.
 * Chapter and subsection names and starting pages are copied verbatim from it.
 */
export const outline = data as Outline

export function chapterFor(sectionId: string): Chapter | undefined {
  return outline.chapters.find(chapter => chapter.id === sectionId)
}

export function subsectionFor(concept: Concept): Subsection | undefined {
  return chapterFor(concept.section)?.subsections.find(subsection => subsection.id === concept.subsection)
}

export function conceptsIn(sectionId: string, subsectionId?: string): Concept[] {
  return curriculum.concepts.filter(concept =>
    concept.section === sectionId && (subsectionId === undefined || concept.subsection === subsectionId))
}

/** The printed page a subsection starts on, used for the manual link under each entry. */
export function subsectionPage(sectionId: string, subsectionId: string): number | undefined {
  return chapterFor(sectionId)?.subsections.find(subsection => subsection.id === subsectionId)?.page
}

/**
 * The concepts the manual's own review (p. 68) checks, resolved from the
 * concepts that teach the same rule. Used by the final review entry.
 */
export const reviewPage = outline.review.page
