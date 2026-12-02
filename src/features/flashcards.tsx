import { ManualSource } from '../study/ManualSource'
import { useLayoutEffect, useRef, useState } from 'react'
import { conceptsById } from '../curriculum'
import type { StudyFeature, Tools } from '../study/types'
import { shuffled } from '../study/shuffle'
import { completeActivity, saveActivity } from '../state/activity'
import { ActivityStatus, OpeningActivity, useActivity } from '../study/useActivity'
import { shouldAnimateFlip } from './flashcards-motion'
import './flashcards.css'

const deck = ['following', 'fog', 'lane-change', 'abs', 'parking-hill', 'tire-blowout'].map(id => conceptsById.get(id)!)
const recallPairs = [
  { id: 'following', clue: 'Dry-road following gap', answer: 'At least four seconds' },
  { id: 'fog', clue: 'Headlights in fog', answer: 'Low beams' },
  { id: 'lane-change', clue: 'Check beside your car', answer: 'Look over your shoulder' },
]

function Flashcards({ tools, back }: { tools: Tools; back: () => void }) {
  const items = deck.map(concept => ({ conceptId: concept.id, revision: concept.revision, kind: 'practice' as const }))
  const { activity, saving, error, commit, restart } = useActivity(tools, 'flashcards', 'flashcards', items, deck.length)
  const question = useRef<HTMLDivElement>(null)
  const answer = useRef<HTMLElement>(null)
  const focusReveal = useRef(false)
  const focusAdvance = useRef(false)
  const [animated, setAnimated] = useState<number | null>(null)
  useLayoutEffect(() => {
    if (!activity) return
    if (activity.flipped && focusReveal.current) {
      focusReveal.current = false
      answer.current?.focus()
    } else if (!activity.flipped && focusAdvance.current) {
      focusAdvance.current = false
      question.current?.focus()
    }
  }, [activity?.flipped, activity?.index])
  if (!activity) return <OpeningActivity error={error} back={tools.leave} />
  const { index, flipped } = activity
  const concept = deck[index]
  const motion = animated === index ? 'full' : 'instant'
  function reveal() {
    const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches
    setAnimated(shouldAnimateFlip({ resumed: false, reduceMotion }) ? index : null)
    focusReveal.current = true
    void commit((current, progress) => saveActivity(progress, 'flashcards', { ...current, flipped: true }))
      .then(saved => { if (!saved) focusReveal.current = false })
  }
  const advance = () => {
    setAnimated(null)
    if (index < deck.length - 1) focusAdvance.current = true
    void commit((current, progress) => {
      const next = { ...current, flipped: false, index: index + 1, score: index + 1 }
      return index === deck.length - 1 ? completeActivity(progress, 'flashcards', next) : saveActivity(progress, 'flashcards', next)
    }).then(saved => { if (!saved) focusAdvance.current = false })
  }
  if (!concept) return <section className="session hero"><h1>Deck complete</h1><p>You reviewed {deck.length} driving concepts.</p><button className="action" onClick={tools.leave}>Back to Practice</button></section>
  return <section className="session stack">
    <header className="session-top"><button className="action secondary" onClick={back}>Back</button><ActivityStatus error={error} restart={() => void restart()} saving={saving} /><span>{index + 1} / {deck.length}</span></header>
    <progress value={index + 1} max={deck.length} aria-label="Deck progress" />
    <article className="panel recall-card" data-flipped={flipped} data-motion={motion}>
      <p className="recall-announcement" aria-live="polite" aria-atomic="true">{flipped ? 'Answer: ' + concept.practice.options[0] : ''}</p>
      <div className="recall-flip">
        <div ref={question} className="recall-face recall-front" tabIndex={-1} aria-label="Question" aria-hidden={flipped || undefined} inert={flipped}>
          <p className="eyebrow">FLASHCARDS</p><h1>{concept.practice.prompt}</h1>
        </div>
        <section ref={answer} className="recall-face recall-back" tabIndex={-1} aria-label="Answer" aria-hidden={flipped ? undefined : true} inert={!flipped}>
          <strong>{concept.practice.options[0]}</strong>
          <p>{concept.lesson}</p>
          <ManualSource concept={concept} />
        </section>
      </div>
    </article>
    {flipped ? <button className="action" disabled={saving} onClick={() => void advance()}>{index === deck.length - 1 ? 'Finish deck' : 'Next card'}</button>
      : <button className="action" disabled={saving} onClick={reveal}>Reveal answer</button>}
  </section>
}

const board = recallPairs.flatMap(pair => [
  { key: pair.id + '-clue', pair: pair.id, value: pair.clue },
  { key: pair.id + '-answer', pair: pair.id, value: pair.answer },
])

function Memory({ tools, back }: { tools: Tools; back: () => void }) {
  const [message, setMessage] = useState('')
  const items = recallPairs.map(pair => ({ conceptId: pair.id, revision: conceptsById.get(pair.id)!.revision, kind: 'practice' as const }))
  const { activity, saving, error, commit, restart } = useActivity(tools, 'memory', 'memory', items, recallPairs.length)
  if (!activity) return <OpeningActivity error={error} back={tools.leave} />
  const { id, revealed, matched } = activity
  const arrangement = shuffled(board.map((_, index) => index), id + ':memory')
  const done = matched.length === recallPairs.length
  function flip(index: number) {
    if (saving || revealed.length > 1 || revealed.includes(index)) return
    const next = [...revealed, index]
    const pair = board[index].pair
    const found = next.length === 2 && pair === board[next[0]].pair
    void commit((current, progress) => saveActivity(progress, 'memory', {
      ...current, revealed: found ? [] : next, matched: found ? [...current.matched, pair] : current.matched,
      score: current.matched.length + Number(found),
    })).then(saved => {
      if (saved) setMessage(next.length === 1 ? 'Pick a second card.' : found ? matched.length + 1 === recallPairs.length ? 'All pairs found!' : 'Match found!' : 'Those cards do not match.')
    })
  }
  const finish = async () => {
    if (await commit((current, progress) => completeActivity(progress, 'memory', current))) tools.leave()
  }
  return <section className="session stack">
    <header className="session-top"><button className="action secondary" onClick={back}>Back</button><ActivityStatus error={error} restart={() => void restart()} saving={saving} /><span>{matched.length} / {recallPairs.length} matched</span></header>
    <div><p className="eyebrow">MEMORY GAME</p><h1>Find the pairs</h1><p className="muted">Flip two cards to match a cue with its rule.</p></div>
    <div className="memory-board" aria-label="Memory cards">
      {arrangement.map((index, position) => {
        const card = board[index]
        const found = matched.includes(card.pair)
        const visible = revealed.includes(index) || found
        return <button type="button" key={card.key} className="answer memory-card" data-visible={visible} data-matched={found} disabled={found || revealed.length > 1 || saving || revealed.includes(index)}
          aria-label={visible ? card.value : 'Face-down card ' + (position + 1)} onClick={() => flip(index)}>{visible ? card.value : '◆'}</button>
      })}
    </div>
    <p role="status">{message}</p>
    {revealed.length === 2 && <button className="action secondary" disabled={saving} onClick={() => { void commit((current, progress) => saveActivity(progress, 'memory', { ...current, revealed: [] })).then(saved => { if (saved) setMessage('Pick a card.') }) }}>Hide cards</button>}
    {done && <button className="action" disabled={saving} onClick={() => void finish()}>Finish activity</button>}
    {matched.length > 0 && <section className="panel stack" aria-label="Sources for matched cards">
      {recallPairs.filter(pair => matched.includes(pair.id)).map(pair => <div key={pair.id}>
        <p><strong>{pair.clue}</strong></p>
        <ManualSource concept={conceptsById.get(pair.id)!} />
      </div>)}
    </section>}
  </section>
}

function Cards(tools: Tools) {
  const [mode, setMode] = useState<'cards' | 'memory'>()
  if (mode === 'cards') return <Flashcards tools={tools} back={() => setMode(undefined)} />
  if (mode === 'memory') return <Memory tools={tools} back={() => setMode(undefined)} />
  return <section className="session stack">
    <button className="action secondary" onClick={tools.leave}>Back to Practice</button>
    <div><p className="eyebrow">RECALL PRACTICE</p><h1>Flashcards and memory</h1><p className="muted">Try recalling each rule before you reveal it.</p></div>
    <button className="action" onClick={() => setMode('cards')}>{tools.progress.activities?.flashcards && !tools.progress.completed.some(row => row.id === tools.progress.activities?.flashcards.id) ? 'Resume flashcards' : 'Review flashcards'}</button>
    <button className="action secondary" onClick={() => setMode('memory')}>{tools.progress.activities?.memory && !tools.progress.completed.some(row => row.id === tools.progress.activities?.memory.id) ? 'Resume memory game' : 'Play memory game'}</button>
  </section>
}

export default { id: 'cards', section: 'practice', title: 'Flashcards and memory', description: 'Recall the rules with a six-card deck and a hidden-pair game.', symbol: '▣', View: Cards } satisfies StudyFeature
