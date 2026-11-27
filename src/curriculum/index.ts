import data from './content.json'
import recall from './recall.json'

export const curriculum = data
export const conceptsById = new Map(data.concepts.map(concept => [concept.id, concept]))
export type Concept = typeof data.concepts[number]
export type Section = typeof data.sections[number]
export type Form = keyof typeof data.forms
export type ItemKind = 'practice' | 'recall' | 'variant'

export function itemContent(concept: Concept, kind: ItemKind) {
  if (kind === 'recall') return { prompt: recall[concept.id as keyof typeof recall], options: concept.practice.options }
  return kind === 'variant' && concept.variant ? concept.variant : concept.practice
}

export function citation(concept: Concept) {
  return `${curriculum.source.title}, p${concept.pages.includes('-') || concept.pages.includes(',') ? 'p' : ''}. ${concept.pages}`
}

// Stored content keeps the correct option first for easier editorial review.
export function displayOptions(concept: Concept, kind: ItemKind, seed: string) {
  const prompt = itemContent(concept, kind)
  const hash = [...(seed + concept.id + kind)].reduce((n, ch) => (31 * n + ch.charCodeAt(0)) >>> 0, 0)
  const permutation = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]][hash % 6]
  return permutation.map(index => ({ index, text: prompt.options[index] }))
}
