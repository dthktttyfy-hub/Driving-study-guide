import { useState } from 'react'
import type { ReactNode } from 'react'
import type { Tools } from './types'
import { shuffled } from './shuffle'
import { conceptsById } from '../curriculum'
import { ManualSource } from './ManualSource'
import { completeActivity, saveActivity } from '../state/activity'
import { ActivityStatus, OpeningActivity, useActivity } from './useActivity'

export type Pair = { id: string; clue: ReactNode; match: string }

export function Matching({ title, pairs, tools, back }: { title: string; pairs: Pair[]; tools: Tools; back: () => void }) {
  const [message, setMessage] = useState('')
  const key = 'matching:' + title
  const items = pairs.map(pair => ({ conceptId: pair.id, revision: conceptsById.get(pair.id)!.revision, kind: 'practice' as const }))
  const { activity, saving, error, commit, restart } = useActivity(tools, key, 'matching', items, pairs.length)
  if (!activity) return <OpeningActivity error={error} back={tools.leave} />
  const { id, selected, matched } = activity
  const done = matched.length === pairs.length
  const left = shuffled(pairs, id + ':cards')
  const right = shuffled(pairs, id + ':matches')

  function match(pair: Pair) {
    if (!selected || saving) return
    if (selected !== pair.id) { setMessage('Try another match.'); return }
    void commit((current, progress) => {
      const next = { ...current, selected: null, matched: [...current.matched, pair.id], score: current.matched.length + 1 }
      return next.matched.length === pairs.length ? completeActivity(progress, key, next) : saveActivity(progress, key, next)
    }).then(saved => { if (saved) setMessage(matched.length + 1 === pairs.length ? 'All matches found!' : 'Match found!') })
  }

  return <section className="session stack"><button className="action secondary" onClick={back}>Back</button><ActivityStatus error={error} restart={() => void restart()} saving={saving} />
    <div><p className="eyebrow">{matched.length} / {pairs.length} MATCHED</p><h1>{title}</h1><p className="muted">Choose a card, then pick its match.</p></div>
    <div className="match-board"><div aria-label="Cards" className="stack">
      {left.map(pair => <button className="answer match-card" key={pair.id} aria-pressed={selected === pair.id} disabled={matched.includes(pair.id) || saving} onClick={() => { void commit((current, progress) => saveActivity(progress, key, { ...current, selected: pair.id })); setMessage('') }}>{pair.clue}</button>)}
    </div><div aria-label="Matches" className="stack">
      {right.map(pair => <button className="answer match-card" key={pair.id} disabled={!selected || matched.includes(pair.id) || saving} onClick={() => match(pair)}>{pair.match}</button>)}
    </div></div>
    <p role="status" className="match-message">{message}</p>
    {matched.length > 0 && <section className="panel stack" aria-label="Sources for matched cards">
      {pairs.filter(pair => matched.includes(pair.id)).map(pair => <div key={pair.id}>
        <p><strong>{pair.match}</strong></p>
        <ManualSource concept={conceptsById.get(pair.id)!} />
      </div>)}
    </section>}
    {done && <button className="action" onClick={tools.leave}>Finish activity</button>}
  </section>
}
