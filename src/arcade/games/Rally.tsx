import { useState } from 'react'
import { shuffled } from '../../study/shuffle'
import { AnswerOutcome } from '../../study/AnswerFeedback'
import { answerRally, continueRally, startRally } from '../logic/rally'
import { sceneById, sceneIds } from '../scenes'
import { Feedback, GameScreen, SceneAnswers, SceneArt, SceneReview, sceneClue, type GameProps } from '../shared'

const travelers = ['Sam', 'Alex', 'Jo']

export function RallyGame({ seed, exit, replay, leave }: GameProps) {
  const [scenes] = useState(() => shuffled(sceneIds, seed).slice(0, travelers.length))
  const [state, setState] = useState(startRally)
  // The choice just made, kept while its feedback is on screen.
  const [choice, setChoice] = useState<number | null>(null)
  const [stopped, setStopped] = useState(false)
  const rescued = state.rescued.length
  const shown = state.last?.traveler ?? state.queue[0]

  if (stopped || shown === undefined) return <GameScreen game="Rescue Rally" title={rescued === travelers.length ? 'Everyone rescued!' : 'Rally stopped'} screen="finish" exit={exit} leave={leave}>
    <p>You rescued {rescued} of {travelers.length} travelers in {state.attempts} {state.attempts === 1 ? 'try' : 'tries'}.</p>
    <button className="action" onClick={replay}>Play again</button>
  </GameScreen>

  const scene = sceneById(scenes[shown])
  const misses = state.misses[shown]
  const name = travelers[shown]
  const answered = state.last !== null && choice !== null
  // The order of answers changes on each retry.
  const attempt = misses - (state.last && !state.last.correct ? 1 : 0)
  const waiting = state.queue.filter(traveler => traveler !== shown).map(traveler => travelers[traveler])

  return <GameScreen game="Rescue Rally" title={scene.prompt} screen={'try-' + (state.attempts - (answered ? 1 : 0))}
    status={'Helping ' + name + ' · ' + rescued + ' of ' + travelers.length + ' rescued'} exit={exit} leave={leave}>
    <p className="muted">{waiting.length ? 'Waiting next: ' + waiting.join(', ') + '.' : 'No one else is waiting.'}</p>
    {attempt > 0 && <p className="feedback"><strong>Clue:</strong> {sceneClue(scene)}</p>}
    <SceneArt scene={scene} answer={answered ? choice : null} />
    <SceneAnswers scene={scene} seed={seed + ':' + attempt} answer={answered && state.last!.correct ? choice : null} disabled={answered}
      choose={picked => { setChoice(picked); setState(current => answerRally(current, picked)) }} />
    {answered ? <Feedback good={state.last!.correct} key={state.attempts}>
      {state.last!.correct ? <p><strong>{name} is rescued!</strong></p> : <>
        <AnswerOutcome correct={false} />
        <p>Not yet. {name} moves to the back of the queue, and a clue unlocks for the next try.</p>
      </>}
      <button className="action" onClick={() => { setChoice(null); setState(continueRally) }}>{state.queue.length === 0 ? 'See result' : 'Next traveler'}</button>
      {state.last!.correct && <SceneReview scene={scene} answer={0} />}
    </Feedback> : <button className="action secondary" onClick={() => setStopped(true)}>Stop the rally</button>}
  </GameScreen>
}
