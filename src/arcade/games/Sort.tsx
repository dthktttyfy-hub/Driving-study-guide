import { useState } from 'react'
import { categoryName, categoryText } from '../categories'
import { categoryOf, meaningOf, type Category } from '../sign-pools'
import { dealSort, fileCard } from '../logic/sort'
import { GameScreen, SignPicture, type GameProps } from '../shared'

const bins: Category[] = ['warning', 'regulatory']

export function SortGame({ seed, exit, replay, leave }: GameProps) {
  const [state, setState] = useState(() => dealSort(seed))
  const card = state.queue[0]
  const last = state.last
  const message = !last ? 'Tap the bin where this sign belongs.'
    : last.correct ? 'Filed! “' + meaningOf(last.id) + '” is a ' + categoryOf(last.id) + ' sign.'
      : 'Not that bin. The sign went to the back of the pile for another try. ' + categoryText[categoryOf(last.id)!]

  return <GameScreen game="Road Rule Sort" title={card ? 'Sort the signs' : 'All six filed!'} screen={card ? 'play' : 'finish'}
    status={state.filed.length + ' of 6 filed'} exit={exit} leave={leave}>
    {card && <>
      <div className="arcade-card"><SignPicture id={card} /></div>
      <div className="arcade-choice" role="group" aria-label="Category bins">
        {bins.map(bin => <button key={bin} className="action" data-turn={state.filed.length + state.misses} onClick={() => setState(current => fileCard(current, bin))}>{categoryName[bin]}</button>)}
      </div>
    </>}
    <p className="arcade-message" role="status">{message}</p>
    {bins.map(bin => <section key={bin} aria-label={categoryName[bin] + ' bin'}>
      <h2>{categoryName[bin]}</h2>
      <ul className="arcade-chain">
        {state.filed.filter(id => categoryOf(id) === bin).map(id => <li key={id}><SignPicture id={id} /></li>)}
      </ul>
    </section>)}
    {!card && <>
      <p>{state.misses === 0 ? 'No mistakes.' : state.misses + (state.misses === 1 ? ' mistake' : ' mistakes') + ' along the way.'}</p>
      <button className="action" onClick={replay}>Play again</button>
    </>}
  </GameScreen>
}
