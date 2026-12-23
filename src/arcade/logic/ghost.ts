export const decisions = 5

export type Ghost = {
  run: number[]
  previous: number[] | null
}

export function startGhost(): Ghost {
  return { run: [], previous: null }
}

export function answerGhost(state: Ghost, choice: number, at: number): Ghost {
  if (at !== state.run.length || state.run.length >= decisions) return state
  return { ...state, run: [...state.run, choice] }
}

export function raceGhost(state: Ghost): Ghost {
  if (state.run.length !== decisions) return state
  return { ...state, previous: state.run, run: [] }
}

export function resetGhost(): Ghost {
  return startGhost()
}

export function cumulative(run: readonly number[]): number[] {
  const totals: number[] = []
  let total = 0
  for (const choice of run) {
    if (choice === 0) total++
    totals.push(total)
  }
  return totals
}

export function raceResult(state: Ghost): 'win' | 'loss' | 'tie' | null {
  if (state.previous === null || state.run.length < decisions) return null
  const current = cumulative(state.run).at(-1) ?? 0
  const previous = cumulative(state.previous).at(-1) ?? 0
  if (current > previous) return 'win'
  if (current < previous) return 'loss'
  return 'tie'
}
