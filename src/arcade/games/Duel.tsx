import { useState } from 'react'
import { advanceDuel, answerDuel, currentPlayer, duelScores, matchScenes, ready, rematch, startDuel } from '../logic/duel'
import { sceneById, sceneIds } from '../scenes'
import { Feedback, GameScreen, SceneAnswers, SceneArt, SceneReview, type GameProps } from '../shared'

export function DuelGame({ seed, exit, leave }: GameProps) {
  const [state, setState] = useState(() => startDuel(sceneIds, seed))
  const player = 'Player ' + (currentPlayer(state) + 1)
  const screen = state.match + '-' + state.step + '-' + (state.phase === 'handoff' ? 'handoff' : 'play')

  if (state.phase === 'handoff') return <GameScreen game="Prediction Duel" title={'Pass the device to ' + player} screen={screen} exit={exit} leave={leave}>
    <p>{player} gets three prompts. The other player looks away until the handover.</p>
    <button className="action" onClick={() => setState(ready)}>I am {player}, show my prompts</button>
  </GameScreen>

  if (state.phase === 'done') {
    const [one, two] = duelScores(state)
    return <GameScreen game="Prediction Duel" title={one === two ? 'It is a tie!' : 'Player ' + (one > two ? 1 : 2) + ' wins!'} screen="finish" exit={exit} leave={leave}>
      <p>Player 1: {one} of 3. Player 2: {two} of 3.</p>
      <button className="action" onClick={() => setState(rematch)}>Rematch</button>
    </GameScreen>
  }

  const scene = sceneById(matchScenes(state)[state.step])
  const answer = state.phase === 'feedback' ? state.answers[state.step] : null

  return <GameScreen game="Prediction Duel" title={scene.prompt} screen={screen} status={player + ' · prompt ' + (state.step % 3 + 1) + ' of 3'} exit={exit} leave={leave}>
    <SceneArt scene={scene} answer={answer} />
    <SceneAnswers scene={scene} seed={seed + ':' + state.match} answer={answer} choose={choice => setState(current => answerDuel(current, choice))} />
    {answer !== null && <Feedback good={answer === 0} key={state.step}>
      <button className="action" onClick={() => setState(advanceDuel)}>{state.step === 5 ? 'See scores' : state.step === 2 ? 'Hand over' : 'Next prompt'}</button>
      <SceneReview scene={scene} answer={answer} />
    </Feedback>}
  </GameScreen>
}
