export type ManualText = { edition: string; pages: { page: number; lines: string[] }[] }
export type Chapter = { id: string; title: string; pages: readonly number[] }

/** The printed pages of the pinned manual that carry instructional text. */
export const manualWindow = { first: 1, last: 68, pageCount: 73 } as const

/**
 * The chapter label for a printed manual page. Pages outside the ten
 * instructional chapters keep their own front-matter, review and back-matter labels.
 */
export function chapterForPage(page: number, chapters: readonly Chapter[]): string {
  const chapter = chapters.find(candidate => page >= candidate.pages[0] && page <= candidate.pages[1])
  if (chapter) return chapter.title
  if (page === manualWindow.last) return 'Test your knowledge'
  if (page > manualWindow.last) return 'Back matter'
  return 'Front matter'
}

export function clampPage(page: number, total: number): number {
  if (!Number.isFinite(page)) return manualWindow.first
  return Math.min(Math.max(Math.round(page), manualWindow.first), total)
}

/** The printed page requested by a reader link such as `#learn/manual/35`. */
export function pageFromHash(hash: string): number | undefined {
  const segment = hash.split('/')[2]
  if (!segment || !/^\d+$/.test(segment)) return undefined
  return Number(segment)
}

/** Printed page range covered by a chapter, from its table-of-contents pages. */
export function chapterRange(sectionId: string, chapters: readonly Chapter[]): [number, number] {
  const chapter = chapters.find(candidate => candidate.id === sectionId)
  if (!chapter) throw new Error('Unknown section ' + sectionId)
  return [chapter.pages[0], chapter.pages[1]]
}
