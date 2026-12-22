import { useState } from 'react'
import { conceptsById } from '../../curriculum'
import { AnswerOutcome } from '../../study/AnswerFeedback'
import { ManualSource } from '../../study/ManualSource'
import { meaningOf, type Category } from '../sign-pools'
import { dealOdd } from '../logic/odd'
import { Feedback, GameScreen, SignPicture, type GameProps } from '../shared'
import { categoryText } from '../categories'

const other: Record<Category, Category> = { warning: 'regulatory', regulatory: 'warning' }

export function OddGame({ seed, exit, replay, leave }: GameProps) {
  const [rounds] = useState(() => dealOdd(seed))
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const round = rounds[index]

  if (!round) return <GameScreen game="Odd Sign Out" title={'You found ' + score + ' of ' + rounds.length + ' outsiders'} screen="finish" exit={exit} leave={leave}>
    <button className="action" onClick={replay}>Play again</button>
  </GameScreen>

  const outsider = round.signs[round.outsider]
  function pick(slot: number) {
    if (picked !== null) return
    setPicked(slot)
    if (slot === round.outsider) setScore(score + 1)
  }

  return <GameScreen game="Odd Sign Out" title="Which sign does not belong?" screen={'round-' + index} status={'Round ' + (index + 1) + ' of ' + rounds.length} exit={exit} leave={leave}>
    <p className="muted">Three signs share a manual category. Tap the one from a different category.</p>
    <div className="arcade-grid two" role="group" aria-label="Signs">
      {round.signs.map((id, slot) => {
        const mark = picked === null ? '' : slot === round.outsider ? 'Outsider' : slot === picked ? 'Your pick' : ''
        return <button key={id} className={'arcade-tile ' + (mark === 'Outsider' ? 'correct' : mark ? 'incorrect-choice' : '')} disabled={picked !== null} onClick={() => pick(slot)}>
          <SignPicture id={id} />
          <span className="arcade-mark">{mark}</span>
        </button>
      })}
    </div>
    {picked !== null && <Feedback good={picked === round.outsider} key={index}>
      <AnswerOutcome correct={picked === round.outsider} />
      <p>Three are {round.majority} signs. The outsider, “{meaningOf(outsider)}”, is a {other[round.majority]} sign.</p>
      <p>{categoryText[round.majority]}</p>
      <p>{categoryText[other[round.majority]]}</p>
      <button className="action" onClick={() => { setPicked(null); setIndex(index + 1) }}>{index === rounds.length - 1 ? 'See result' : 'Next round'}</button>
      <ManualSource concept={conceptsById.get(outsider)!} />
    </Feedback>}
  </GameScreen>
}
