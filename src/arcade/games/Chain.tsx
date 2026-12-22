import { useState } from 'react'
import { chainLength, clearEntry, continueChain, dealChain, hideChain, tapSign, undoTap } from '../logic/chain'
import { Feedback, GameScreen, SignPicture, type GameProps } from '../shared'

export function ChainGame({ seed, exit, replay, leave }: GameProps) {
  const [state, setState] = useState(() => dealChain(seed))
  const length = chainLength(state)

  if (state.phase === 'done') return <GameScreen game="Signal Chain" title={state.retries === 0 ? 'Perfect chain!' : 'Chain complete!'} screen="finish" exit={exit} leave={leave}>
    <p>You repeated all four chains with {state.retries} {state.retries === 1 ? 'retry' : 'retries'}.</p>
    <button className="action" onClick={replay}>Play again</button>
  </GameScreen>

  const status = 'Chain ' + (state.round + 1) + ' of 4 · ' + length + ' signs'

  if (state.phase === 'watch') return <GameScreen game="Signal Chain" title="Remember this chain" screen={'watch-' + state.round + '-' + state.retries} status={status} exit={exit} leave={leave}>
    <p className="muted">Take all the time you need, then hide it.</p>
    <ol className="arcade-chain" aria-label="Chain to remember">
      {state.sequence.slice(0, length).map((id, index) => <li key={index}><span aria-hidden="true">{index + 1}</span><SignPicture id={id} /></li>)}
    </ol>
    <button className="action" onClick={() => setState(hideChain)}>Hide and repeat</button>
  </GameScreen>

  const checked = state.phase !== 'repeat'
  return <GameScreen game="Signal Chain" title="Repeat the chain" screen={'repeat-' + state.round + '-' + state.retries + (checked ? '-checked' : '')} status={status} exit={exit} leave={leave}>
    <p className="muted" role="status">{state.entry.length} of {length} signs entered.</p>
    <ol className="arcade-chain" aria-label="Your chain">
      {Array.from({ length }, (_, index) => <li key={index}>{state.entry[index] ? <SignPicture id={state.entry[index]} /> : <span aria-label="Empty">?</span>}</li>)}
    </ol>
    <div className="arcade-grid four" role="group" aria-label="Sign palette">
      {state.palette.map(id => <button key={id} className="arcade-tile" disabled={checked} onClick={() => setState(current => tapSign(current, id))}><SignPicture id={id} /></button>)}
    </div>
    <div className="arcade-choice">
      <button className="action secondary" aria-disabled={checked || state.entry.length === 0} onClick={() => setState(undoTap)}>Undo</button>
      <button className="action secondary" aria-disabled={checked || state.entry.length === 0} onClick={() => setState(clearEntry)}>Clear</button>
    </div>
    {checked && <Feedback good={state.phase === 'right'}>
      <p>{state.phase === 'right' ? 'Correct chain!' : 'Not quite. Look at the chain once more.'}</p>
      <button className="action" onClick={() => setState(continueChain)}>{state.phase === 'wrong' ? 'Try again' : state.round === 3 ? 'See result' : 'Next chain'}</button>
    </Feedback>}
  </GameScreen>
}
