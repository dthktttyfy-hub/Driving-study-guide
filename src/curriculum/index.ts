import data from './content.json'
import recall from './recall.json'
import figures from './manual-figures.json'
import placementsData from './manual-placements.json'
import { indexPlacements, selectFigures } from './placements'
import type { Figure, Placement } from './placements'
import { displayOptions as shuffleOptions, resolveItem } from './resolve'
import type { ItemKind, RecallEntry } from './resolve'

export const curriculum = data
export const conceptsById = new Map(data.concepts.map(concept => [concept.id, concept]))
export type Concept = typeof data.concepts[number]
export type Section = typeof data.sections[number]
export type Form = keyof typeof data.forms
export type { ItemKind, RecallEntry } from './resolve'
export type { Figure, Placement } from './placements'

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
export function figuresFor(concept: Concept, item: ItemKind | null = null): string[] {
  return selectFigures(placementsByConcept, manualFigures, concept.id, item)
}

const recallEntries = recall as Record<string, RecallEntry>

export function itemContent(concept: Concept, kind: ItemKind) {
  return resolveItem(concept, recallEntries, kind)
}

export function citation(concept: Concept) {
  return `${curriculum.source.title}, p${concept.pages.includes('-') || concept.pages.includes(',') ? 'p' : ''}. ${concept.pages}`
}

export function displayOptions(concept: Concept, kind: ItemKind, seed: string) {
  return shuffleOptions(concept, recallEntries, kind, seed)
}
