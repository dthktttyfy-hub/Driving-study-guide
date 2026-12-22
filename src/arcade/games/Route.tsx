import { useState } from 'react'
import { addStop, answerStop, removeStop, routeScenes, routeStops, stampedStops, startRoute } from '../logic/route'
import { sceneById } from '../scenes'
import { Feedback, GameScreen, SceneAnswers, SceneArt, SceneReview, type GameProps } from '../shared'

const places: Record<string, [number, number]> = { town: [70, 40], prairie: [200, 130], badlands: [330, 40] }
const nameOf = (id: string) => routeStops.find(stop => stop.id === id)!.name

function RouteMap({ stops, stamped }: { stops: string[]; stamped: string[] }) {
  const label = stops.length === 0 ? 'Route map with three stops. No route chosen yet.'
    : 'Route map: home, then ' + stops.map(id => nameOf(id) + (stamped.includes(id) ? ' (stamped)' : '')).join(', then ') + '.'
  const points = [[24, 140], ...stops.map(id => places[id])]
  return <svg className="arcade-figure" viewBox="0 0 400 175" role="img" aria-label={label}>
    <rect width="400" height="175" rx="14" fill="#31454a" />
    <polyline points={points.map(point => point.join(',')).join(' ')} fill="none" stroke="#e5ff71" strokeWidth="5" strokeDasharray="10 6" />
    <circle cx="24" cy="140" r="9" fill="#faf2ff" />
    <text x="24" y="165" textAnchor="middle" fill="#faf2ff" fontSize="13">Home</text>
    {routeStops.map(stop => {
      const [x, y] = places[stop.id]
      return <g key={stop.id}>
        <circle cx={x} cy={y} r="17" fill={stamped.includes(stop.id) ? '#86ffcb' : stops.includes(stop.id) ? '#c69dff' : '#1d1530'} stroke="#faf2ff" strokeWidth="2" />
        <text x={x} y={y + 6} textAnchor="middle" fill="#1d1530" fontSize="18" fontWeight="900">{stamped.includes(stop.id) ? '✓' : stops.includes(stop.id) ? stops.indexOf(stop.id) + 1 : ''}</text>
        <text x={x} y={y + 34} textAnchor="middle" fill="#faf2ff" fontSize="13">{stop.name}</text>
      </g>
    })}
  </svg>
}

export function RouteGame({ seed, exit, replay, leave }: GameProps) {
  const [state, setState] = useState(startRoute)
  const [index, setIndex] = useState<number>()
  const stamped = stampedStops(state)
  const scenes = routeScenes(state)

  if (index === undefined) return <GameScreen game="Route Builder" title="Choose two stops" screen="plan" exit={exit} leave={leave}>
    <p className="muted">Tap two stops in the order you want to drive them. Tap a chosen stop to remove it.</p>
    <RouteMap stops={state.stops} stamped={stamped} />
    <div className="answers" role="group" aria-label="Stops">
      {routeStops.map(stop => {
        const order = state.stops.indexOf(stop.id)
        return <button key={stop.id} className={'answer' + (order >= 0 ? ' selected' : '')} aria-pressed={order >= 0}
          disabled={order < 0 && state.stops.length === 2}
          onClick={() => setState(current => order >= 0 ? removeStop(current, stop.id) : addStop(current, stop.id))}>
          {stop.name}{order >= 0 ? ' · stop ' + (order + 1) : ''}
        </button>
      })}
    </div>
    <button className="action" disabled={state.stops.length < 2} onClick={() => setIndex(0)}>Start the trip</button>
  </GameScreen>

  if (index >= scenes.length) return <GameScreen game="Route Builder" title="Trip complete!" screen="finish" exit={exit} leave={leave}>
    <RouteMap stops={state.stops} stamped={stamped} />
    <p>Both stops stamped. {state.answers.filter(choice => choice === 0).length} of {scenes.length} correct on the first try.</p>
    <button className="action" onClick={replay}>Play again</button>
  </GameScreen>

  const scene = sceneById(scenes[index])
  const answer = state.answers[index] ?? null
  const stop = state.stops[Math.floor(index / 2)]

  return <GameScreen game="Route Builder" title={scene.prompt} screen={'scene-' + index}
    status={nameOf(stop) + ' · scene ' + (index + 1) + ' of ' + scenes.length} exit={exit} leave={leave}>
    <SceneArt scene={scene} answer={answer} />
    <SceneAnswers scene={scene} seed={seed} answer={answer} choose={choice => setState(current => answerStop(current, choice, index))} />
    {answer !== null && <Feedback good={answer === 0} key={index}>
      {index % 2 === 1 && <p><strong>{nameOf(stop)} stamped!</strong></p>}
      <RouteMap stops={state.stops} stamped={stamped} />
      <button className="action" onClick={() => setIndex(index + 1)}>{index === scenes.length - 1 ? 'Finish the trip' : 'Drive on'}</button>
      <SceneReview scene={scene} answer={answer} />
    </Feedback>}
  </GameScreen>
}
