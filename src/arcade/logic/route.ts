export const routeStops = [
  { id: 'town', name: 'Library trip', scenes: ['library-crosswalk', 'library-backup'] },
  { id: 'prairie', name: 'Prairie highway', scenes: ['prairie-deer', 'prairie-pass'] },
  { id: 'badlands', name: 'Badlands weather', scenes: ['badlands-fog', 'badlands-wet'] },
]

export type Route = {
  stops: string[]
  answers: number[]
}

export function startRoute(): Route {
  return { stops: [], answers: [] }
}

export function addStop(state: Route, id: string): Route {
  if (state.answers.length > 0 || state.stops.length >= 2) return state
  if (state.stops.includes(id) || !routeStops.some(stop => stop.id === id)) return state
  return { ...state, stops: [...state.stops, id] }
}

export function removeStop(state: Route, id: string): Route {
  if (state.answers.length > 0 || !state.stops.includes(id)) return state
  return { ...state, stops: state.stops.filter(stop => stop !== id) }
}

export function routeScenes(state: Route): string[] {
  if (state.stops.length < 2) return []
  return state.stops.flatMap(id => routeStops.find(stop => stop.id === id)!.scenes)
}

export function answerStop(state: Route, choice: number, at: number): Route {
  if (state.stops.length < 2 || state.answers.length >= routeScenes(state).length) return state
  if (at !== state.answers.length) return state
  return { ...state, answers: [...state.answers, choice] }
}

export function stampedStops(state: Route): string[] {
  return state.stops.filter((id, index) => state.answers.length >= (index + 1) * 2)
}
