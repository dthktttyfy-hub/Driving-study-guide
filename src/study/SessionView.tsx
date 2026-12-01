import { ManualFigure } from './ManualFigure'
import { ManualSource } from './ManualSource'
import { useLayoutEffect, useRef, useState } from 'react'
import { citation, displayOptions, itemContent } from '../curriculum'
import { advance, recordAnswer } from '../state/model'
import type { StudyRun, Update } from '../state/model'
import { playCue } from '../audio/player'
import { AnswerCorrection, AnswerOutcome } from './AnswerFeedback'
import { answerHighlight, answerOutcome } from './answer-feedback'
import { currentConcept } from './session'

export function SessionView({ run, update, close, finished }: { run: StudyRun; update: Update; close: () => void; finished: () => void }) {
  const [showPrompt, setShowPrompt] = useState(run.mode !== 'lesson')
  const [saving, setSaving] = useState(false)
  const feedback = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const answer = run.answers[run.cursor]
  useLayoutEffect(() => {
    if (answer === null) heading.current?.focus()
    else feedback.current?.focus()
  }, [run.id, run.cursor, showPrompt, answer])
  const concept = currentConcept(run)
  if (!concept) return <section className="panel"><h1>Activity updated</h1><p>Return to Today to start with the revised curriculum.</p><button className="action" onClick={close}>Back to Today</button></section>

  const item = run.items[run.cursor]
  const prompt = itemContent(concept, item.kind)
  const retryWillBeAdded = (run.mode === 'quiz' || run.mode === 'daily' || run.mode === 'review') && !item.retry && answer !== null && answer !== 0
  const last = run.cursor === run.items.length - 1 && !retryWillBeAdded
  const options = displayOptions(concept, item.kind, run.id)
  const where = run.chapter ? run.chapter + (run.subsection && run.subsection !== run.chapter ? ' · ' + run.subsection : '') : run.title
  async function save(action: () => Promise<void>) {
    setSaving(true)
    try { await action() } catch { /* Storage displays a retry message. */ }
    finally { setSaving(false) }
  }
  return <article className="session stack">
    <header className="session-top"><button className="action secondary" onClick={close}>Save and exit</button><span>Concept {run.cursor + 1} of {run.items.length}</span></header>
    <progress aria-label="Activity progress" value={run.cursor + 1} max={run.items.length} />
    {!showPrompt && answer === null ? <section className="panel lesson-card">
      <p className="eyebrow">{run.chapter ? run.chapter : run.title}</p>
      {run.chapter && <p className="source">{run.subsection} · printed p. {concept.pages}</p>}
      <h1 ref={heading} tabIndex={-1}>{concept.title}</h1><p>{concept.lesson}</p><p className="source">{citation(concept)}</p>
      <button className="action" onClick={() => setShowPrompt(true)}>Check what I learned</button>
    </section> : <section className="panel lesson-card stack">
      <div><p className="eyebrow">{item.retry ? 'TRY A NEW ANGLE' : where}</p><h1 ref={heading} tabIndex={-1}>{prompt.prompt}</h1></div>
      <ManualFigure id={concept.id} />
      <div className="answers">{options.map(({ index, text }, position) =>
        <button key={index} className={'answer ' + answerHighlight(answer, index)} disabled={answer !== null || saving}
          onClick={() => void save(async () => {
            await update(previous => recordAnswer(previous, run.id, run.cursor, index, Date.now()))
            playCue(index === 0 ? 'correct' : 'incorrect')
          })}>
          <span className="answer-letter" aria-hidden="true">{'ABC'[position]}</span><span>{text}</span>
        </button>
      )}</div>
      {answer !== null && <div ref={feedback} tabIndex={-1} className={'feedback ' + (answerOutcome(answer) === 'correct' ? 'positive' : 'negative')}>
        <AnswerOutcome correct={answer === 0} />
        {answer !== 0 && <AnswerCorrection selected={prompt.options[answer]} correct={prompt.options[0]} />}
        <p>{concept.lesson}</p>
        <button className="action" disabled={saving} onClick={() => void save(async () => {
          await update(previous => advance(previous, run.id, run.cursor, Date.now()))
          if (last) finished()
        })}>{last ? 'Finish activity' : 'Continue'}</button>
        <ManualSource concept={concept} />
      </div>}
    </section>}
  </article>
}
