import { useState } from 'react'
import { conceptsById } from '../../curriculum'
import { AnswerOutcome } from '../../study/AnswerFeedback'
import { ManualSource } from '../../study/ManualSource'
import { categoryOf, meaningOf } from '../sign-pools'
import { guess, nextCase, startDetective, takeHint } from '../logic/detective'
import { Feedback, GameScreen, SignPicture, type GameProps } from '../shared'

const stars = (count: number) => count + (count === 1 ? ' star' : ' stars')

export function DetectiveGame({ seed, exit, replay, leave }: GameProps) {
  const [state, setState] = useState(() => startDetective(seed))
  const current = state.cases[state.index]
  const total = state.stars.reduce((sum, value) => sum + value, 0)

  if (!current) return <GameScreen game="Sign Detective" title={'Case closed: ' + total + ' of ' + state.cases.length * 3 + ' stars'} screen="finish" exit={exit} leave={leave}>
    <button className="action" onClick={replay}>Play again</button>
  </GameScreen>

  const concept = conceptsById.get(current.target)!
  const answered = state.answer !== null
  const correct = state.answer === current.target

  return <GameScreen game="Sign Detective" title="Which sign is it?" screen={'case-' + state.index}
    status={'Case ' + (state.index + 1) + ' of ' + state.cases.length + ' · ' + stars(total)} exit={exit} leave={leave}>
    <p><strong>Clue:</strong> it is a {categoryOf(current.target)} sign.</p>
    <div className="arcade-grid" role="group" aria-label="Suspect signs">
      {current.choices.map(id => {
        const mark = !answered ? '' : id === current.target ? 'The sign' : id === state.answer ? 'Your pick' : ''
        return <button key={id} className={'arcade-tile ' + (mark === 'The sign' ? 'correct' : mark ? 'incorrect-choice' : '')} disabled={answered} onClick={() => setState(guess(state, id))}>
          <SignPicture id={id} />
          <span className="arcade-mark">{mark}</span>
        </button>
      })}
    </div>
    <button className="action secondary" disabled={answered || state.hints === 2} onClick={() => setState(takeHint(state))}>
      {state.hints === 2 ? 'No more hints' : 'Show a hint'} · worth {stars(3 - state.hints)} now
    </button>
    <div aria-live="polite">
      {state.hints > 0 && <p><strong>Meaning hint:</strong> {meaningOf(current.target)}.</p>}
      {state.hints > 1 && <p><strong>Full hint:</strong> {concept.lesson}</p>}
    </div>
    {answered && <Feedback good={correct} key={state.index}>
      <AnswerOutcome correct={correct} />
      <p><span className="arcade-stars" aria-hidden="true">{'★'.repeat(state.stars[state.index])}</span> You earned {stars(state.stars[state.index])}.</p>
      <div className="arcade-card"><SignPicture id={current.target} /></div>
      <p><strong>{meaningOf(current.target)}.</strong> {concept.lesson}</p>
      <button className="action" onClick={() => setState(nextCase(state))}>{state.index === state.cases.length - 1 ? 'See result' : 'Next case'}</button>
      <ManualSource concept={concept} />
    </Feedback>}
  </GameScreen>
}
