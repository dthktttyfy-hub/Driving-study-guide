/** A lesson teaches a group of concepts, then checks that group with one question per concept. */
export const minimumGroup = 3

export type PhasedItem = { phase?: 'teach' | 'check' }

/**
 * Split a lesson's concepts into teaching groups of at least three.
 *
 * Groups stay balanced so a leftover one or two concepts never become their own
 * check: four concepts are one group of four, five are one group of five, six are
 * two groups of three, and so on.
 */
export function groupSizes(total: number): number[] {
  if (total <= 0) return []
  if (total <= minimumGroup) return [total]
  const groups = Math.max(1, Math.min(Math.round(total / minimumGroup), Math.floor(total / minimumGroup)))
  const base = Math.floor(total / groups)
  const extra = total % groups
  return Array.from({ length: groups }, (_, index) => base + (index < extra ? 1 : 0))
}

/**
 * Group the concepts a learner is about to study.
 *
 * A learner with fewer than three new concepts left still gets a full lesson: the
 * group is topped up from `pool` (related concepts in the same chapter), newest
 * unfinished concepts first so their earned progress stays intact.
 */
export function lessonGroups<T extends { id: string }>(concepts: T[], pool: T[] = []): T[][] {
  const groups: T[][] = []
  const sizes = groupSizes(concepts.length)
  let offset = 0
  for (const size of sizes) {
    groups.push(concepts.slice(offset, offset + size))
    offset += size
  }
  const first = groups[0]
  if (!first || first.length >= minimumGroup) return groups
  const chosen = new Set(first.map(concept => concept.id))
  for (const candidate of pool) {
    if (first.length >= minimumGroup) break
    if (chosen.has(candidate.id)) continue
    chosen.add(candidate.id)
    first.push(candidate)
  }
  return groups
}

export type Block<T extends PhasedItem> = { teaches: T[]; checks: T[] }
export type PhaseInfo = { phase: 'teach' | 'check'; group: number; groups: number; position: number; length: number; checkNext: boolean }

/** Group the items of a saved run, so resumes and repeats read the same way. */
export function runBlocks<T extends PhasedItem>(items: T[]): Block<T>[] {
  const blocks: Block<T>[] = []
  for (const item of items) {
    const phase = item.phase === 'teach' ? 'teach' : 'check'
    const last = blocks[blocks.length - 1]
    const needsNew = phase === 'teach'
      ? !last || last.checks.length > 0
      : !last || last.teaches.length === 0 || last.checks.length >= last.teaches.length
    if (needsNew) blocks.push({ teaches: [], checks: [] })
    const block = blocks[blocks.length - 1]
    if (phase === 'teach') block.teaches.push(item)
    else block.checks.push(item)
  }
  return blocks
}

/** Where the learner is in the teaching sequence, and whether the group check starts next. */
export function phaseInfo(items: PhasedItem[], cursor: number): PhaseInfo | undefined {
  if (!items[cursor]?.phase) return undefined
  const blocks = runBlocks(items)
  for (let group = 0; group < blocks.length; group++) {
    const block = blocks[group]
    const teachAt = block.teaches.indexOf(items[cursor])
    if (teachAt !== -1) return { phase: 'teach', group, groups: blocks.length, position: teachAt + 1, length: block.teaches.length, checkNext: teachAt === block.teaches.length - 1 }
    const checkAt = block.checks.indexOf(items[cursor])
    if (checkAt !== -1) return { phase: 'check', group, groups: blocks.length, position: checkAt + 1, length: block.checks.length, checkNext: false }
  }
  return undefined
}
