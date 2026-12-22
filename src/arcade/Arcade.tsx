import { useEffect, useRef, useState, type ComponentType, type MouseEvent, type ReactNode } from 'react'
import { arcadeMeta } from '../features/arcade.meta'
import { FigureGate } from '../study/ManualFigure'
import type { StudyFeature, Tools } from '../study/types'
import { BingoGame } from './games/Bingo'
import { ChainGame } from './games/Chain'
import { DetectiveGame } from './games/Detective'
import { DuelGame } from './games/Duel'
import { GhostGame } from './games/Ghost'
import { OddGame } from './games/Odd'
import { RallyGame } from './games/Rally'
import { RouteGame } from './games/Route'
import { SortGame } from './games/Sort'
import { WagerGame } from './games/Wager'
import type { GameProps } from './shared'
import '../features/signs.css'
import '../features/intersections.css'
import './arcade.css'

type Game = { id: string; title: string; about: string; View: ComponentType<GameProps> }

const groups: { title: string; games: Game[] }[] = [
  {
    title: 'Sign games',
    games: [
      { id: 'bingo', title: 'Sign Bingo', about: 'Stamp a 3 by 3 board from meaning clues.', View: BingoGame },
      { id: 'odd', title: 'Odd Sign Out', about: 'Find the sign from a different category.', View: OddGame },
      { id: 'detective', title: 'Sign Detective', about: 'Name a sign with as few clues as you can.', View: DetectiveGame },
      { id: 'sort', title: 'Road Rule Sort', about: 'File six signs into two manual categories.', View: SortGame },
      { id: 'chain', title: 'Signal Chain', about: 'Remember a growing chain of signs.', View: ChainGame },
    ],
  },
  {
    title: 'Road scene games',
    games: [
      { id: 'route', title: 'Route Builder', about: 'Pick two stops and drive their scenes.', View: RouteGame },
      { id: 'duel', title: 'Prediction Duel', about: 'Two players, one device, three prompts each.', View: DuelGame },
      { id: 'wager', title: 'Confidence Wager', about: 'Play it steady or bold before each answer.', View: WagerGame },
      { id: 'rally', title: 'Rescue Rally', about: 'Help three stranded travelers, with clues after a miss.', View: RallyGame },
      { id: 'ghost', title: 'Beat Your Ghost', about: 'Race your own previous run over five scenes.', View: GhostGame },
    ],
  },
]

const games = groups.flatMap(group => group.games)
const newSeed = () => Math.random().toString(36).slice(2)

function Menu({ returned, play, leave }: { returned: boolean; play: (id: string) => void; leave: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null)
  useEffect(() => { if (returned) heading.current?.focus() }, [returned])
  return <section className="session stack arcade">
    <div className="arcade-actions"><button className="action secondary" onClick={leave}>Back to Practice</button></div>
    <div>
      <p className="eyebrow">JUST FOR FUN</p>
      <h1 ref={heading} tabIndex={-1}>Practice Arcade</h1>
      <p className="muted">Optional games built from the manual’s signs and scenes. No timers. Points last only while you play and never change your study progress.</p>
    </div>
    {groups.map(group => <section className="stack" key={group.title} aria-label={group.title}>
      <h2>{group.title}</h2>
      <ul className="arcade-menu">
        {group.games.map(game => <li key={game.id}>
          <button className="answer" onClick={() => play(game.id)}><span><strong>{game.title}</strong><span className="muted">{game.about}</span></span></button>
        </li>)}
      </ul>
    </section>)}
  </section>
}

function Arcade({ leave }: Tools) {
  const [playing, setPlaying] = useState<{ id: string; seed: string; run: number }>()
  const [returned, setReturned] = useState(false)
  const game = games.find(entry => entry.id === playing?.id)
  if (playing && game) return <game.View key={playing.id + playing.run} seed={playing.seed} leave={leave}
    exit={() => { setReturned(true); setPlaying(undefined) }} replay={() => setPlaying({ id: playing.id, seed: newSeed(), run: playing.run + 1 })} />
  return <Menu returned={returned} leave={leave} play={id => setPlaying({ id, seed: newSeed(), run: 0 })} />
}

/**
 * Drops the second half of a double tap when the first half already changed what
 * is under the finger, so it cannot answer the next round or leave the game.
 * A button that stays put but acts on a new card marks each card with data-turn.
 */
function DoubleTapGuard({ children }: { children: ReactNode }) {
  const touch = useRef(false)
  const last = useRef<{ at: number; x: number; y: number; button: Element | null; turn?: string }>(undefined)
  function check(event: MouseEvent) {
    if (event.detail === 0) return // keyboard and assistive technology
    const button = (event.target as Element).closest('button')
    const tap = { at: event.timeStamp, x: event.clientX, y: event.clientY, button, turn: button?.dataset.turn }
    const before = last.current
    // A mouse reports its own double clicks; a touch screen reports two single ones.
    const repeat = before && (touch.current
      ? tap.at - before.at < 400 && Math.hypot(tap.x - before.x, tap.y - before.y) < 30
      : event.detail > 1)
    if (repeat && (before.button !== button || before.turn !== tap.turn)) event.stopPropagation()
    else last.current = tap
  }
  return <div onPointerDownCapture={event => { touch.current = event.pointerType !== 'mouse' }} onClickCapture={check}>{children}</div>
}

// The catalog loads before any game draws, so answers never move when pictures arrive (#149).
const View = (tools: Tools) => <FigureGate><DoubleTapGuard><Arcade {...tools} /></DoubleTapGuard></FigureGate>

export default { ...arcadeMeta, View } satisfies StudyFeature
