import { meaningPool, pickDistinct } from '../sign-pools.ts'
import { shuffled } from '../../study/shuffle.ts'

export type Chain = {
  palette: string[]
  sequence: string[]
  round: number
  phase: 'watch' | 'repeat' | 'right' | 'wrong' | 'done'
  entry: string[]
  retries: number
}

export const chainLength = (state: Chain): number => state.round + 2

export function dealChain(seed: string): Chain {
  const palette = pickDistinct(meaningPool, 4, seed)
  const sequence: string[] = []
  for (let index = 0; index < 5; index++) {
    const options = index >= 2 && sequence[index - 1] === sequence[index - 2]
      ? palette.filter(id => id !== sequence[index - 1])
      : palette
    sequence.push(shuffled(options, seed + ':sequence:' + index)[0])
  }
  return { palette, sequence, round: 0, phase: 'watch', entry: [], retries: 0 }
}

export function hideChain(state: Chain): Chain {
  if (state.phase !== 'watch') return state
  return { ...state, phase: 'repeat', entry: [] }
}

export function tapSign(state: Chain, id: string): Chain {
  if (state.phase !== 'repeat' || !state.palette.includes(id)) return state
  const entry = [...state.entry, id]
  if (entry.length < chainLength(state)) return { ...state, entry }
  const correct = entry.every((sign, index) => sign === state.sequence[index])
  return {
    ...state,
    entry,
    phase: correct ? 'right' : 'wrong',
    retries: correct ? state.retries : state.retries + 1,
  }
}

export function undoTap(state: Chain): Chain {
  if (state.phase !== 'repeat' || state.entry.length === 0) return state
  return { ...state, entry: state.entry.slice(0, -1) }
}

export function clearEntry(state: Chain): Chain {
  if (state.phase !== 'repeat' || state.entry.length === 0) return state
  return { ...state, entry: [] }
}

export function continueChain(state: Chain): Chain {
  if (state.phase === 'wrong') return { ...state, phase: 'watch', entry: [] }
  if (state.phase !== 'right') return state
  if (state.round >= 3) return { ...state, phase: 'done', entry: [] }
  return { ...state, round: state.round + 1, phase: 'watch', entry: [] }
}
