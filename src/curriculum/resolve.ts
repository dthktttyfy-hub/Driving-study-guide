// Question resolution is kept free of JSON imports so unit tests can exercise
// the real resolver and shuffle conventions with fixtures of their own.
export type RecallEntry = string | { prompt: string; options: string[] }
export type Question = { prompt: string; options: string[] }
export type ItemKind = 'practice' | 'recall' | 'variant'
export type ResolvableConcept = { id: string; practice: Question; variant?: Question }

export function resolveItem(concept: ResolvableConcept, entries: Record<string, RecallEntry>, kind: ItemKind): Question {
  if (kind === 'recall') {
    const entry = entries[concept.id]
    if (typeof entry === 'string') return { prompt: entry, options: concept.practice.options }
    if (entry) return { prompt: entry.prompt, options: entry.options }
    throw new Error('No recall prompt for ' + concept.id)
  }
  return kind === 'variant' && concept.variant ? concept.variant : concept.practice
}

// Stored content keeps the correct option first for easier editorial review.
export function displayOptions(concept: ResolvableConcept, entries: Record<string, RecallEntry>, kind: ItemKind, seed: string) {
  const prompt = resolveItem(concept, entries, kind)
  const hash = [...(seed + concept.id + kind)].reduce((n, ch) => (31 * n + ch.charCodeAt(0)) >>> 0, 0)
  const permutation = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]][hash % 6]
  return permutation.map(index => ({ index, text: prompt.options[index] }))
}
