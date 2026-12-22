import { useState } from 'react'
import { shuffled } from '../../study/shuffle'
import { answerGhost, cumulative, decisions, raceGhost, raceResult, resetGhost, startGhost } from '../logic/ghost'
import { sceneById, sceneIds } from '../scenes'
import { Feedback, GameScreen, SceneAnswers, SceneArt, SceneReview, type GameProps } from '../shared'

const results = { win: 'You beat your ghost!', loss: 'Your ghost wins this one', tie: 'Tied with your ghost' }

/** Cumulative stars by decision. The ghost is drawn only as far as you have driven. */
function StarChart({ you, ghost }: { you: number[]; ghost: number[] | null }) {
  const line = (totals: number[]) => [[30, 130], ...totals.map((total, index) => [30 + (index + 1) * 70, 130 - total * 22])].map(point => point.join(',')).join(' ')
  return <>
    <svg className="arcade-figure" viewBox="0 0 400 155" aria-hidden="true">
      {[0, 1, 2, 3, 4, 5].map(total => <g key={total}>
        <path d={'M30 ' + (130 - total * 22) + 'H385'} stroke="#ffffff22" />
        <text x="14" y={134 - total * 22} fill="#faf2ff" fontSize="12" textAnchor="middle">{total}</text>
      </g>)}
      {ghost && <polyline points={line(ghost)} fill="none" stroke="#c69dff" strokeWidth="4" strokeDasharray="8 6" />}
      <polyline points={line(you)} fill="none" stroke="#e5ff71" strokeWidth="4" />
    </svg>
    <table className="arcade-table">
      <caption>Stars after each decision{ghost ? ' (solid line: you, dashed line: ghost)' : ''}</caption>
      <thead><tr><th scope="col">Decision</th><th scope="col">You</th>{ghost && <th scope="col">Ghost</th>}</tr></thead>
      <tbody>{you.map((total, index) => <tr key={index}><th scope="row">{index + 1}</th><td>{total}</td>{ghost && <td>{ghost[index]}</td>}</tr>)}</tbody>
    </table>
  </>
}

export function GhostGame({ seed, exit, leave }: GameProps) {
  const [deck, setDeck] = useState({ seed, race: 0 })
  const [state, setState] = useState(startGhost)
  const [index, setIndex] = useState(0)
  const scenes = shuffled(sceneIds, deck.seed).slice(0, decisions)
  const you = cumulative(state.run)
  const ghost = state.previous && cumulative(state.previous).slice(0, you.length)

  function race() {
    setState(raceGhost)
    setDeck(current => ({ ...current, race: current.race + 1 }))
    setIndex(0)
  }
  function reset() {
    setState(resetGhost())
    setDeck(current => ({ seed: current.seed + ':reset', race: 0 }))
    setIndex(0)
  }

  if (index >= decisions) {
    const result = raceResult(state)
    return <GameScreen game="Beat Your Ghost" title={result ? results[result] : 'Your ghost is ready'} screen={'finish-' + deck.race} exit={exit} leave={leave}>
      <p>You earned {you.at(-1)} of {decisions} stars{ghost ? '. Your ghost earned ' + ghost.at(-1) + '.' : '. Run the same five scenes again to race this run.'}</p>
      <StarChart you={you} ghost={ghost} />
      <button className="action" onClick={race}>{result ? 'Race again' : 'Race your ghost'}</button>
      <button className="action secondary" onClick={reset}>Reset ghost</button>
    </GameScreen>
  }

  const scene = sceneById(scenes[index])
  const answer = state.run[index] ?? null
  const ghostAnswer = state.previous?.[index]

  return <GameScreen game="Beat Your Ghost" title={scene.prompt} screen={deck.race + '-' + index}
    status={(state.previous ? 'Race' : 'First run') + ' · scene ' + (index + 1) + ' of ' + decisions} exit={exit} leave={leave}>
    <SceneArt scene={scene} answer={answer} />
    <SceneAnswers scene={scene} seed={deck.seed + ':' + deck.race} answer={answer} choose={choice => setState(current => answerGhost(current, choice, index))} />
    {answer !== null && <Feedback good={answer === 0} key={deck.race + '-' + index}>
      {ghostAnswer !== undefined && <p><strong>Your ghost {ghostAnswer === 0 ? 'got this one' : 'missed this one'}.</strong> Stars: you {you.at(-1)}, ghost {ghost!.at(-1)}.</p>}
      <button className="action" onClick={() => setIndex(index + 1)}>{index === decisions - 1 ? 'See result' : 'Next scene'}</button>
      <SceneReview scene={scene} answer={answer} />
    </Feedback>}
  </GameScreen>
}
