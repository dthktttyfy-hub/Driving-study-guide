export const decisions = 5

export type Wager = {
  index: number
  stake: 'steady' | 'bold' | null
  answer: number | null
  stars: number
}

export function startWager(): Wager {
  return { index: 0, stake: null, answer: null, stars: 0 }
}

export function lockStake(state: Wager, stake: 'steady' | 'bold'): Wager {
  if (state.stake !== null || state.index >= decisions) return state
  return { ...state, stake }
}

export function answerWager(state: Wager, choice: number): Wager {
  if (state.stake === null || state.answer !== null || state.index >= decisions) return state
  const change = choice === 0
    ? state.stake === 'bold' ? 2 : 1
    : state.stake === 'bold' ? -1 : 0
  return { ...state, answer: choice, stars: Math.max(0, state.stars + change) }
}

export function nextWager(state: Wager): Wager {
  if (state.answer === null || state.index >= decisions) return state
  return { ...state, index: state.index + 1, stake: null, answer: null }
}
