import { useState } from 'react'
import { shuffled } from '../../study/shuffle'
import { answerWager, decisions, lockStake, nextWager, startWager } from '../logic/wager'
import { sceneById, sceneIds } from '../scenes'
import { Feedback, GameScreen, SceneAnswers, SceneArt, SceneReview, type GameProps } from '../shared'

const stars = (count: number) => count + (count === 1 ? ' star' : ' stars')
const stakes = [['steady', 'Steady: win 1'], ['bold', 'Bold: win 2, risk 1']] as const

export function WagerGame({ seed, exit, replay, leave }: GameProps) {
  const [scenes] = useState(() => shuffled(sceneIds, seed).slice(0, decisions))
  const [state, setState] = useState(startWager)

  if (state.index >= decisions) return <GameScreen game="Confidence Wager" title={'You finished with ' + stars(state.stars)} screen="finish" exit={exit} leave={leave}>
    <button className="action" onClick={replay}>Play again</button>
  </GameScreen>

  const scene = sceneById(scenes[state.index])
  const { stake, answer } = state
  const result = answer === null ? ''
    : answer === 0 ? 'You won ' + stars(stake === 'bold' ? 2 : 1) + '.'
      : stake === 'bold' ? 'Bold miss: one star lost, never below zero.' : 'No star this time, and none lost.'

  return <GameScreen game="Confidence Wager" title={scene.prompt} screen={'decision-' + state.index}
    status={'Decision ' + (state.index + 1) + ' of ' + decisions + ' · ' + stars(state.stars)} exit={exit} leave={leave}>
    <SceneArt scene={scene} answer={answer} />
    <p className="arcade-note muted" role="status">{stake ? 'Stake locked: ' + stake + '. Now answer.' : 'Choose your stake first. It locks before you answer.'}</p>
    <div className="arcade-choice" role="group" aria-label="Stake">
      {stakes.map(([id, label]) => <button key={id} className="action secondary" aria-pressed={stake === id} aria-disabled={stake !== null}
        onClick={() => setState(current => lockStake(current, id))}>{label}</button>)}
    </div>
    <SceneAnswers scene={scene} seed={seed} answer={answer} disabled={stake === null} choose={choice => setState(current => answerWager(current, choice))} />
    {answer !== null && <Feedback good={answer === 0} key={state.index}>
      <p><strong>{result}</strong></p>
      <button className="action" onClick={() => setState(nextWager)}>{state.index === decisions - 1 ? 'See result' : 'Next decision'}</button>
      <SceneReview scene={scene} answer={answer} />
    </Feedback>}
  </GameScreen>
}
