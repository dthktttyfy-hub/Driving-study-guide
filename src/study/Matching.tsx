import { useState } from 'react'
import type { ReactNode } from 'react'
import type { Tools } from './types'
import { shuffled } from './shuffle'

export type Pair = { id: string; clue: ReactNode; match: string }

export function Matching({ title, pairs, tools, back }: { title: string; pairs: Pair[]; tools: Tools; back: () => void }) {
  const [id] = useState(() => crypto.randomUUID())
  const [selected, setSelected] = useState<string>()
  const [matched, setMatched] = useState<string[]>([])
  const [message, setMessage] = useState('')
  const [saving, setSaving] = useState(false)
  const done = matched.length === pairs.length
  const left = shuffled(pairs, id + ':cards')
  const right = shuffled(pairs, id + ':matches')

  function match(pair: Pair) {
    if (!selected || saving) return
    if (selected !== pair.id) { setMessage('Try another match.'); return }
    const next = [...matched, pair.id]
    if (next.length < pairs.length) {
      setMatched(next)
      setSelected(undefined)
      setMessage('Match found!')
      return
    }
    setSaving(true)
    void tools.update(progress => progress.completed.some(c => c.id === id) ? progress : ({
      ...progress, completed: [...progress.completed, { id, mode: 'game', score: pairs.length, total: pairs.length, at: Date.now() }],
    })).then(() => {
      setMatched(next)
      setSelected(undefined)
      setMessage('All matches found!')
    }).catch(() => undefined).finally(() => setSaving(false))
  }

  return <section className="session stack"><button className="action secondary" onClick={back}>Back</button>
    <div><p className="eyebrow">{matched.length} / {pairs.length} MATCHED</p><h1>{title}</h1><p className="muted">Choose a card, then pick its match.</p></div>
    <div className="match-board"><div aria-label="Cards" className="stack">
      {left.map(pair => <button className="answer match-card" key={pair.id} aria-pressed={selected === pair.id} disabled={matched.includes(pair.id) || saving} onClick={() => { setSelected(pair.id); setMessage('') }}>{pair.clue}</button>)}
    </div><div aria-label="Matches" className="stack">
      {right.map(pair => <button className="answer match-card" key={pair.id} disabled={!selected || matched.includes(pair.id) || saving} onClick={() => match(pair)}>{pair.match}</button>)}
    </div></div>
    <p role="status" className="match-message">{message}</p>
    {done && <button className="action" onClick={tools.leave}>Finish activity</button>}
  </section>
}
