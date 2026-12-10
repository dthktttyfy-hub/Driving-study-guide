import { ConceptFigures } from './ManualFigure'
import { useLayoutEffect, useRef, useState, useEffect } from 'react'
import { displayOptions, itemContent } from '../curriculum'
import { preloadManualContent } from '../curriculum/manual-preload'
import { moveExam, setExamAnswer, submitExam } from '../state/model'
import type { StudyRun, Update } from '../state/model'
import { currentConcept } from './session'
import './exam.css'

export function ExamRunView({ run, update, close, finished }: { run: StudyRun; update: Update; close: () => void; finished: (resultId?: string) => void }) {
  const [saving, setSaving] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => { heading.current?.focus() }, [run.id, run.cursor])
  useEffect(() => { preloadManualContent() }, [])
  const concept = currentConcept(run)
  const item = run.items[run.cursor]
  const index = run.cursor
  const answered = run.answers.filter(answer => answer !== null).length
  const selected = run.answers[index]
  const ready = answered === run.items.length

  async function save(action: () => Promise<void>) {
    setSaving(true)
    try { await action() } catch { /* Storage shows a retry action. */ }
    finally { setSaving(false) }
  }
  function move(target: number) {
    void save(() => update(progress => moveExam(progress, run.id, index, target)))
  }

  if (!concept) return <section className="panel stack"><h1>Practice exam updated</h1><p>Start a new form to use the current curriculum.</p><button className="action" onClick={close}>Save and exit</button></section>
  return <section className="session stack">
    <header className="session-top"><button className="action secondary" onClick={close}>Save and exit</button><span>{answered} of {run.items.length} answered</span></header>
    <progress aria-label="Exam questions answered" value={answered} max={run.items.length} />
    <article className="panel lesson-card stack">
      <div><p className="eyebrow">{run.title} · QUESTION {index + 1}</p><h1 ref={heading} tabIndex={-1}>{itemContent(concept, item.kind).prompt}</h1></div>
      <ConceptFigures concept={concept} item={item.kind} />
      <div className="answers">{displayOptions(concept, item.kind, run.id).map(({ index: option, text }) =>
        <button key={option} className={'answer ' + (selected === option ? 'selected' : '')} aria-pressed={selected === option} disabled={saving}
          onClick={() => void save(() => update(progress => setExamAnswer(progress, run.id, index, option)))}>{text}</button>)}</div>
      <div className="exam-controls">
        <button className="action secondary" disabled={saving || index === 0} onClick={() => move(index - 1)}>Previous question</button>
        <button className="action secondary" disabled={saving || index === run.items.length - 1} onClick={() => move(index + 1)}>Next question</button>
      </div>
      <label className="jump-label">Go to question
        <select value={index} disabled={saving} onChange={event => move(Number(event.currentTarget.value))}>
          {run.answers.map((answer, i) => <option value={i} key={i}>{i + 1} {answer === null ? '· unanswered' : '· answered'}</option>)}
        </select>
      </label>
      {ready && <button className="action" disabled={saving} onClick={() => void save(async () => {
        await update(progress => submitExam(progress, run.id, Date.now()))
        finished(run.id)
      })}>Submit exam</button>}
    </article>
  </section>
}
