import { meaningPool, pickDistinct } from '../sign-pools.ts'
import { shuffled } from '../../study/shuffle.ts'

/** Rows, columns and diagonals of a 3x3 board. */
export const bingoLines = [
  [0, 1, 2],
  [3, 4, 5],
  [6, 7, 8],
  [0, 3, 6],
  [1, 4, 7],
  [2, 5, 8],
  [0, 4, 8],
  [2, 4, 6],
]

export type Bingo = {
  board: string[]
  clues: string[]
  stamped: number[]
  lines: number[]
  wrong: number | null
}

export function dealBingo(seed: string): Bingo {
  const board = pickDistinct(meaningPool, 9, seed)
  return {
    board,
    clues: shuffled(board, seed + ':clues'),
    stamped: [],
    lines: [],
    wrong: null,
  }
}

export function pickTile(state: Bingo, tile: number): Bingo {
  if (state.stamped.length >= state.board.length) return state
  if (!Number.isInteger(tile) || tile < 0 || tile >= state.board.length) return state
  if (state.stamped.includes(tile)) return state
  const clue = state.clues[state.stamped.length]
  if (state.board[tile] !== clue) return { ...state, wrong: tile }

  const stamped = [...state.stamped, tile]
  const lines = bingoLines
    .map((line, index) => ({ line, index }))
    .filter(({ line }) => line.every(index => stamped.includes(index)))
    .map(({ index }) => index)
    .filter(index => !state.lines.includes(index))
  return { ...state, stamped, lines: [...state.lines, ...lines], wrong: null }
}
