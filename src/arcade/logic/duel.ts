import { shuffled } from '../../study/shuffle.ts'

export type Duel = {
  order: string[]
  starter: 0 | 1
  step: number
  phase: 'handoff' | 'answer' | 'feedback' | 'done'
  answers: number[]
  match: number
}

export function startDuel(sceneIds: readonly string[], seed: string): Duel {
  return {
    order: shuffled(sceneIds, seed),
    starter: 0,
    step: 0,
    phase: 'handoff',
    answers: [],
    match: 0,
  }
}

/** Six prompts a match. Once the deck runs out the halves swap, so each player gets the other player's old prompts. */
export function matchScenes(state: Duel): string[] {
  if (state.order.length === 0) return []
  const first = state.match * 6
  const swap = Math.floor(first / state.order.length) % 2 ? 3 : 0
  return Array.from({ length: 6 }, (_, index) => state.order[(first + (index + swap) % 6) % state.order.length])
}

const otherPlayer = (player: 0 | 1): 0 | 1 => (player === 0 ? 1 : 0)

export function currentPlayer(state: Duel): 0 | 1 {
  return state.step < 3 ? state.starter : otherPlayer(state.starter)
}

export function ready(state: Duel): Duel {
  if (state.phase !== 'handoff') return state
  return { ...state, phase: 'answer' }
}

export function answerDuel(state: Duel, choice: number): Duel {
  if (state.phase !== 'answer') return state
  return { ...state, phase: 'feedback', answers: [...state.answers, choice] }
}

export function advanceDuel(state: Duel): Duel {
  if (state.phase !== 'feedback') return state
  if (state.answers.length >= 6) return { ...state, step: 5, phase: 'done' }
  if (state.answers.length === 3) return { ...state, step: 3, phase: 'handoff' }
  return { ...state, step: state.answers.length, phase: 'answer' }
}

export function duelScores(state: Duel): [number, number] {
  const scores: [number, number] = [0, 0]
  state.answers.forEach((choice, index) => {
    if (choice !== 0) return
    const player = index < 3 ? state.starter : otherPlayer(state.starter)
    scores[player]++
  })
  return scores
}

export function rematch(state: Duel): Duel {
  if (state.phase !== 'done') return state
  return {
    ...state,
    starter: otherPlayer(state.starter),
    step: 0,
    phase: 'handoff',
    answers: [],
    match: state.match + 1,
  }
}
