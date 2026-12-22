import { useState } from 'react'
import { meaningOf } from '../sign-pools'
import { bingoLines, dealBingo, pickTile } from '../logic/bingo'
import { GameScreen, SignPicture, type GameProps } from '../shared'

const lineNames = ['Top row', 'Middle row', 'Bottom row', 'Left column', 'Middle column', 'Right column', 'Diagonal from top left', 'Diagonal from top right']

export function BingoGame({ seed, exit, replay, leave }: GameProps) {
  const [state, setState] = useState(() => dealBingo(seed))
  const [message, setMessage] = useState('Tap the sign that matches the clue.')
  const done = state.stamped.length === state.board.length

  function pick(tile: number) {
    const next = pickTile(state, tile)
    if (next === state) return
    setState(next)
    if (next.wrong !== null) return setMessage('Not that one. That sign means “' + meaningOf(state.board[tile]) + '”. Try again.')
    const fresh = next.lines.slice(state.lines.length).map(line => lineNames[line])
    setMessage(fresh.length ? 'Bingo! ' + fresh.join(' and ') + ' complete.' : 'Stamped!')
  }

  return <GameScreen game="Sign Bingo" title={done ? 'Board full!' : 'Fill the board'} screen={done ? 'finish' : 'play'}
    status={state.stamped.length + ' of 9 stamped · ' + state.lines.length + ' of ' + bingoLines.length + ' lines'} exit={exit} leave={leave}>
    <p className="arcade-clue" role="status">{done ? 'All nine signs stamped.' : 'Clue: ' + meaningOf(state.clues[state.stamped.length])}</p>
    <div className="arcade-grid" role="group" aria-label="Bingo board">
      {state.board.map((id, tile) => {
        const stamped = state.stamped.includes(tile)
        return <button key={id} className={'arcade-tile' + (state.wrong === tile ? ' incorrect-choice' : '')} aria-pressed={stamped} aria-disabled={stamped || done} onClick={() => pick(tile)}>
          <SignPicture id={id} />
          {stamped && <span className="arcade-stamp" aria-hidden="true">✓</span>}
        </button>
      })}
    </div>
    <p className="arcade-message" aria-live="polite">{message}</p>
    {done && <button className="action" onClick={replay}>Play again</button>}
  </GameScreen>
}
