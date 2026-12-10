import data from './content.json'
import recall from './recall.json'
import { displayOptions as shuffleOptions, resolveItem } from './resolve'
import type { ItemKind, RecallEntry } from './resolve'

export const curriculum = data
export const conceptsById = new Map(data.concepts.map(concept => [concept.id, concept]))
export type Concept = typeof data.concepts[number]
export type Section = typeof data.sections[number]
export type Form = keyof typeof data.forms
export type { ItemKind, RecallEntry } from './resolve'
export type { Figure, Placement } from './placements'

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
