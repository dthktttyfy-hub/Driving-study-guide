import { useState } from 'react'
import { citation, conceptsById } from '../curriculum'
import type { StudyFeature, Tools } from '../study/types'
import { shuffled } from '../study/shuffle'
import './flashcards.css'

const deck = ['following', 'fog', 'lane-change', 'abs', 'parking-hill', 'tire-blowout'].map(id => conceptsById.get(id)!)
const recallPairs = [
  { id: 'following', clue: 'Dry-road following gap', answer: 'At least four seconds' },
  { id: 'fog', clue: 'Headlights in fog', answer: 'Low beams' },
  { id: 'lane-change', clue: 'Check beside your car', answer: 'Look over your shoulder' },
]

function saveCompletion(tools: Tools, id: string, total: number) {
  return tools.update(progress => progress.completed.some(entry => entry.id === id) ? progress : ({
    ...progress,
    completed: [...progress.completed, { id, mode: 'game', at: Date.now(), score: total, total }],
  }))
}

function Flashcards({ tools, back }: { tools: Tools; back: () => void }) {
  const [id] = useState(() => crypto.randomUUID())
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [saving, setSaving] = useState(false)
  const concept = deck[index]
  const advance = async () => {
    setSaving(true)
    try {
      if (index === deck.length - 1) await saveCompletion(tools, id, deck.length)
      setFlipped(false)
      setIndex(index + 1)
    } catch { /* The shared storage status offers a retry. */ }
    finally { setSaving(false) }
  }
  if (!concept) return <section className="session hero"><h1>Deck complete</h1><p>You reviewed {deck.length} driving concepts.</p><button className="action" onClick={tools.leave}>Back to Practice</button></section>
  return <section className="session stack">
    <header className="session-top"><button className="action secondary" onClick={back}>Back</button><span>{index + 1} / {deck.length}</span></header>
    <progress value={index + 1} max={deck.length} aria-label="Deck progress" />
    <article className="panel recall-card stack" aria-live="polite">
      <p className="eyebrow">FLASHCARDS</p><h1>{concept.practice.prompt}</h1>
      {flipped && <><strong>{concept.practice.options[0]}</strong><p>{concept.lesson}</p><p className="source">{citation(concept)}</p></>}
    </article>
    {flipped ? <button className="action" disabled={saving} onClick={() => void advance()}>{index === deck.length - 1 ? 'Finish deck' : 'Next card'}</button>
      : <button className="action" onClick={() => setFlipped(true)}>Reveal answer</button>}
  </section>
}

const board = recallPairs.flatMap(pair => [
  { key: pair.id + '-clue', pair: pair.id, value: pair.clue },
  { key: pair.id + '-answer', pair: pair.id, value: pair.answer },
])

function Memory({ tools, back }: { tools: Tools; back: () => void }) {
  const [id] = useState(() => crypto.randomUUID())
  const arrangement = shuffled(board.map((_, index) => index), id + ':memory')
  const [revealed, setRevealed] = useState<number[]>([])
  const [matched, setMatched] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const done = matched.length === recallPairs.length
  function flip(index: number) {
    if (saving || revealed.length > 1 || revealed.includes(index)) return
    const next = [...revealed, index]
    setRevealed(next)
    if (next.length === 1) { setMessage('Pick a second card.'); return }
    const pair = board[index].pair
    if (pair !== board[next[0]].pair) { setMessage('Those cards do not match.'); return }
    const results = [...matched, pair]
    setMatched(results)
    setRevealed([])
    setMessage(results.length === recallPairs.length ? 'All pairs found!' : 'Match found!')
  }
  const finish = async () => {
    setSaving(true)
    try { await saveCompletion(tools, id, recallPairs.length); tools.leave() }
    catch { setSaving(false) }
  }
  return <section className="session stack">
    <header className="session-top"><button className="action secondary" onClick={back}>Back</button><span>{matched.length} / {recallPairs.length} matched</span></header>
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
    {revealed.length === 2 && <button className="action secondary" onClick={() => { setRevealed([]); setMessage('Pick a card.') }}>Hide cards</button>}
    {done && <button className="action" disabled={saving} onClick={() => void finish()}>Finish activity</button>}
  </section>
}

function Cards(tools: Tools) {
  const [mode, setMode] = useState<'cards' | 'memory'>()
  if (mode === 'cards') return <Flashcards tools={tools} back={() => setMode(undefined)} />
  if (mode === 'memory') return <Memory tools={tools} back={() => setMode(undefined)} />
  return <section className="session stack">
    <button className="action secondary" onClick={tools.leave}>Back to Practice</button>
    <div><p className="eyebrow">RECALL PRACTICE</p><h1>Flashcards and memory</h1><p className="muted">Try recalling each rule before you reveal it.</p></div>
    <button className="action" onClick={() => setMode('cards')}>Review flashcards</button>
    <button className="action secondary" onClick={() => setMode('memory')}>Play memory game</button>
  </section>
}

export default { id: 'cards', section: 'practice', title: 'Flashcards and memory', description: 'Recall the rules with a six-card deck and a hidden-pair game.', symbol: '▣', View: Cards } satisfies StudyFeature
