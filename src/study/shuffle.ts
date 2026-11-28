// A stored activity ID reproduces its layout when an attempt is resumed.
export function shuffled<T>(values: readonly T[], seed: string): T[] {
  let state = 2166136261
  for (const character of seed) state = Math.imul(state ^ character.charCodeAt(0), 16777619) >>> 0
  const result = [...values]
  for (let index = result.length - 1; index > 0; index--) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    const target = Math.floor((state / 4294967296) * (index + 1))
    const previous = result[index]
    result[index] = result[target]
    result[target] = previous
  }
  return result
}
