import { categoryOf, regulatorySigns, warningSigns } from '../sign-pools.ts'
import { shuffled } from '../../study/shuffle.ts'

export type Sort = {
  queue: string[]
  filed: string[]
  misses: number
  last: { id: string; correct: boolean } | null
}

export function dealSort(seed: string): Sort {
  const queue = shuffled([
    ...shuffled(warningSigns, seed + ':warning').slice(0, 3),
    ...shuffled(regulatorySigns, seed + ':regulatory').slice(0, 3),
  ], seed + ':queue')
  return { queue, filed: [], misses: 0, last: null }
}

export function fileCard(state: Sort, bin: 'warning' | 'regulatory'): Sort {
  const card = state.queue[0]
  if (card === undefined) return state
  if (categoryOf(card) === bin) {
    return {
      ...state,
      queue: state.queue.slice(1),
      filed: [...state.filed, card],
      last: { id: card, correct: true },
    }
  }
  return {
    ...state,
    queue: [...state.queue.slice(1), card],
    misses: state.misses + 1,
    last: { id: card, correct: false },
  }
}
