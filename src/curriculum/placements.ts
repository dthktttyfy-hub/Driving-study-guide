// Manual placement selection is kept free of JSON imports so unit tests can
// exercise the real lookup with the shipped inventory and figure catalog.
import type { ItemKind } from './resolve'

export type Figure = {
  page: number
  alt: string
  /** Pixel size of the image file, so a screen can reserve its room (#149). */
  width: number
  height: number
  file?: string
  format?: 'jpeg'
  crop?: readonly number[]
  review?: boolean
  question?: boolean
  enlarge?: boolean
  placement?: string
  placements?: readonly string[]
}

export type Placement = {
  id: string
  page: number
  index: number
  bbox: readonly number[]
  status: 'instructional' | 'reference'
  asset: string | null
  concept: string | null
  item: ItemKind | 'review' | null
  question?: number
  panels?: readonly string[]
  rationale?: string
}

export type PlacementIndex = Map<string, Placement[]>

/** Groups the instructional rows of the inventory by the lesson they teach. */
export function indexPlacements (placements: readonly Placement[]): PlacementIndex {
  const byConcept = new Map<string, Placement[]>()
  for (const placement of placements) {
    if (placement.status !== 'instructional' || !placement.concept || !placement.asset) continue
    const list = byConcept.get(placement.concept)
    if (list) list.push(placement)
    else byConcept.set(placement.concept, [placement])
  }
  return byConcept
}

/**
 * The figures the manual prints for a concept. Teaching and review show all of
 * them; a question shows the ones the inventory records for that item, falling
 * back to every figure of the concept. Concepts outside the inventory keep the
 * legacy lookup by concept id.
 */
export function selectFigures (index: PlacementIndex, catalog: Readonly<Record<string, Figure>>, conceptId: string, item: ItemKind | null = null): string[] {
  const list = index.get(conceptId)
  if (!list) return catalog[conceptId] ? [conceptId] : []
  const selected = item === null ? list : list.filter(entry => entry.item === item)
  return [...new Set((selected.length ? selected : list).map(entry => entry.asset!))]
}
