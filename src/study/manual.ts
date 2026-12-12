export type ManualTable = {
  table: boolean
  caption?: string
  headers: readonly string[]
  rows: readonly (readonly string[])[]
}
/** A printed page is a sequence of prose lines and, where the PDF prints a
 * table, a structured row/column block so the reader can keep the relationships
 * a screen reader or a reflowing layout would otherwise lose (#140). */
export type ManualLine = string | ManualTable
export type ManualText = { edition: string; pages: { page: number; lines: readonly ManualLine[] }[] }
export type Chapter = { id: string; title: string; pages: readonly number[] }

/** The printed pages of the pinned manual that carry instructional text. */
export const manualWindow = { first: 1, last: 68, pageCount: 72 } as const

/** Pixel size of every bundled page scan. */
export const manualPageScan = { width: 1275, height: 1650 }

/** Printed pages whose original layout must be visible: image-only pages and
 * pages whose questions or sign lists depend on the printed figures. */
export const manualPageImages: Readonly<Record<number, string>> = {
  1: 'Cover of the South Dakota Driver License Manual: the Department of Public Safety logo, a Mount Rushmore photograph inside the state outline, the title and the Pierre office address.',
  17: 'Printed page 17 is blank in the manual; only the page number appears.',
  33: 'Traffic signs page: warning signs in printed order, including cross road, side road, T-intersection, Y-intersection, curvy road, right curve, divided highway begins and ends, lane ends, merging traffic, added lane, traffic signal, stop sign ahead, sharp curve, advisory speed, school and pedestrian crossings, share the road with bicycles, bicycle crossing, slippery when wet, deer, steep hill, roundabout, low clearance and advisory speed plate, with the railroad crossing signs below.',
  68: 'Test Your Knowledge questions 1 to 10 in printed order. Question 4 shows the three divided-highway sign choices a, b and c, and question 5 shows the sharp-curve chevron beside its choices.',
}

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

/** Printed page range covered by a chapter, from its table-of-contents pages. */
export function chapterRange(sectionId: string, chapters: readonly Chapter[]): [number, number] {
  const chapter = chapters.find(candidate => candidate.id === sectionId)
  if (!chapter) throw new Error('Unknown section ' + sectionId)
  return [chapter.pages[0], chapter.pages[1]]
}
