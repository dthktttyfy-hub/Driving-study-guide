import figures from './manual-figures.json'
import placementsData from './manual-placements.json'
import { indexPlacements, selectFigures } from './placements'
import type { Figure, Placement } from './placements'
import type { ItemKind } from './resolve'

/**
 * The figure catalog and its printed-placement inventory. Both are large and
 * only needed when a figure is actually shown, so this module loads on demand
 * (#128). ManualFigure and the sign arcade are the only consumers.
 */

/** The figure catalog: every crop the manual prints, keyed by figure id. */
export const manualFigures = figures as Readonly<Record<string, Figure>>

/** The versioned inventory of every image printed in the pinned manual. */
export const placements = (placementsData as { placements: Placement[] }).placements

const placementsByConcept = indexPlacements(placements)

/**
 * The figures the manual prints for a concept. Teaching and review show all of
 * them; a question shows the ones the inventory records for that item, falling
 * back to every figure of the concept. Concepts outside the inventory keep the
 * legacy lookup by concept id.
 */
export function figuresFor(conceptId: string, item: ItemKind | null = null): string[] {
  return selectFigures(placementsByConcept, manualFigures, conceptId, item)
}
