export type Rally = {
  queue: number[]
  misses: number[]
  rescued: number[]
  attempts: number
  last: { traveler: number; correct: boolean } | null
}

export function startRally(): Rally {
  return { queue: [0, 1, 2], misses: [0, 0, 0], rescued: [], attempts: 0, last: null }
}

export function answerRally(state: Rally, choice: number): Rally {
  const traveler = state.queue[0]
  if (traveler === undefined || state.last !== null) return state
  const correct = choice === 0
  const misses = correct ? state.misses : state.misses.map((count, index) => index === traveler ? count + 1 : count)
  return {
    ...state,
    queue: correct ? state.queue.slice(1) : [...state.queue.slice(1), traveler],
    misses,
    rescued: correct ? [...state.rescued, traveler] : state.rescued,
    attempts: state.attempts + 1,
    last: { traveler, correct },
  }
}

export function continueRally(state: Rally): Rally {
  if (state.last === null) return state
  return { ...state, last: null }
}
