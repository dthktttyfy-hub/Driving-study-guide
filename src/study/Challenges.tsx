import { useLayoutEffect, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { citation, conceptsById } from '../curriculum'
import type { Tools } from './types'
import { shuffled } from './shuffle'

export type Scene = {
  conceptId: string
  prompt: string
  choices: readonly [string, string, string]
  visual: (choose: (index: number) => void, answer: number | null) => ReactNode
}

export function Challenge({ title, scenes, tools }: { title: string; scenes: Scene[]; tools: Tools }) {
  const [id] = useState(() => crypto.randomUUID())
  const [round, setRound] = useState(0)
  const [answer, setAnswer] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [score, setScore] = useState(0)
  const heading = useRef<HTMLHeadingElement>(null)
  const feedback = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { heading.current?.focus() }, [round])
  useLayoutEffect(() => { if (answer !== null) feedback.current?.focus() }, [answer])
  const scene = scenes[round]
  const concept = scene ? conceptsById.get(scene.conceptId)! : null

  function choose(selected: number) {
    if (answer !== null || saving || !concept) return
    setSaving(true)
    void tools.update(progress => {
      if (progress.attempts.some(a => a.sessionId === id && a.conceptId === concept.id)) return progress
      return { ...progress, attempts: [...progress.attempts, {
        sessionId: id, mode: 'game', conceptId: concept.id, revision: concept.revision, kind: 'practice',
        selected, correct: selected === 0, at: Date.now(),
      }] }
    }).then(() => {
      if (selected === 0) setScore(count => count + 1)
      setAnswer(selected)
    }).catch(() => undefined).finally(() => setSaving(false))
  }

  function next() {
    setSaving(true)
    const done = round === scenes.length - 1
    const advance = done ? tools.update(progress => progress.completed.some(x => x.id === id) ? progress : ({
      ...progress, completed: [...progress.completed, { id, mode: 'game', score, total: scenes.length, at: Date.now() }],
    })) : Promise.resolve()
    void advance.then(() => { setAnswer(null); setRound(round + 1) })
      .catch(() => undefined).finally(() => setSaving(false))
  }

  if (!scene || !concept) return <section className="hero"><p className="eyebrow">CHALLENGE COMPLETE</p><h1 ref={heading} tabIndex={-1}>Nice work!</h1><p>{score} / {scenes.length} correct on the first try.</p><button className="action" onClick={tools.leave}>Back to Practice</button></section>

  const order = shuffled([0, 1, 2], id + ':choices:' + round)
  return <section className="session stack">
    <header className="session-top"><button className="action secondary" onClick={tools.leave}>Back to Practice</button><span>{round + 1} / {scenes.length}</span></header>
    <progress aria-label="Challenge progress" value={round + 1} max={scenes.length} />
    <article className="panel lesson-card stack">
      <div><p className="eyebrow">{title}</p><h1 ref={heading} tabIndex={-1}>{scene.prompt}</h1></div>
      {scene.visual(choose, answer)}
      <div className="answers">{order.map(index => <button className={'answer ' + (answer !== null && index === 0 ? 'correct' : answer === index ? 'selected' : '')} key={index} disabled={answer !== null || saving} onClick={() => choose(index)}>{scene.choices[index]}</button>)}</div>
      {answer !== null && <div ref={feedback} tabIndex={-1} className={'feedback ' + (answer === 0 ? 'positive' : '')} aria-live="polite">
        <h2>{answer === 0 ? 'Correct!' : 'Here’s what to do'}</h2>
        <p>{answer !== 0 && <>Correct: {scene.choices[0]}<br /></>}{concept.lesson}</p>
        <p className="source">{citation(concept)}</p>
        <button className="action" disabled={saving} onClick={next}>{round === scenes.length - 1 ? 'Finish challenge' : 'Next challenge'}</button>
      </div>}
    </article>
  </section>
}
