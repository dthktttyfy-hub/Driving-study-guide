import { ConceptFigures } from './ManualFigure'
import { ManualSource } from './ManualSource'
import { useLayoutEffect, useRef, useState, useEffect, lazy, Suspense } from 'react'
import { citation, displayOptions, itemContent } from '../curriculum'
import { preloadManualContent } from '../curriculum/manual-preload'
import { advance, advanceTeaching, recordAnswer } from '../state/model'
import type { StudyRun, Update } from '../state/model'
import { playCue } from '../audio/player'
import { AnswerCorrection, AnswerOutcome } from './AnswerFeedback'
import { answerHighlight, answerOutcome } from './answer-feedback'
import { phaseInfo } from './grouping'
import { currentConcept } from './session'
import { demoKindFor } from '../features/intersection-links'

// The supplemental intersection walkthroughs load on demand (#151).
const IntersectionDemo = lazy(() => import('../features/IntersectionArt'))

/**
 * A user-initiated view of the supplemental walkthrough for this concept,
 * offered from the matching Learn material without a graded attempt (#151).
 * It expands in place, so the lesson position, return path and saved progress
 * are untouched.
 */
function WalkthroughInvite ({ conceptId }: { conceptId: string }) {
  const kind = demoKindFor(conceptId)
  const [open, setOpen] = useState(false)
  if (!kind) return null
  return <div className="learn-walkthrough">
    <button type="button" className="action secondary" aria-expanded={open} onClick={() => setOpen(value => !value)}>{open ? 'Hide the walkthrough' : 'See how it works'}</button>
    {open && <Suspense fallback={<div className="demo-loading" role="status">Loading the walkthrough…</div>}><IntersectionDemo kind={kind} /></Suspense>}
  </div>
}

export function SessionView({ run, update, close, finished }: { run: StudyRun; update: Update; close: () => void; finished: () => void }) {
  const [showPrompt, setShowPrompt] = useState(run.mode !== 'lesson')
  const [saving, setSaving] = useState(false)
  const feedback = useRef<HTMLDivElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const answer = run.answers[run.cursor]
  const concept = currentConcept(run)
  const item = run.items[run.cursor]
  const info = item ? phaseInfo(run.items, run.cursor) : undefined
  // Grouped lessons teach a group first and then check it. Runs saved before
  // grouping still show their one teaching card until the learner answers.
  const teaching = info ? info.phase === 'teach' : !showPrompt && answer === null
  useLayoutEffect(() => {
    if (teaching || answer === null) heading.current?.focus()
    else feedback.current?.focus()
  }, [run.id, run.cursor, showPrompt, answer, teaching])
  useEffect(() => { preloadManualContent() }, [])
  if (!concept || !item) return <section className="panel"><h1>Activity updated</h1><p>Return to Today to start with the revised curriculum.</p><button className="action" onClick={close}>Back to Today</button></section>

  const prompt = itemContent(concept, item.kind)
  const retryWillBeAdded = (run.mode === 'quiz' || run.mode === 'daily' || run.mode === 'review') && !item.retry && answer !== null && answer !== 0
  const last = run.cursor === run.items.length - 1 && !retryWillBeAdded
  const options = displayOptions(concept, item.kind, run.id)
  const where = run.chapter ? run.chapter + (run.subsection && run.subsection !== run.chapter ? ' · ' + run.subsection : '') : run.title
  const step = info
    ? (info.phase === 'teach' ? 'Lesson ' : 'Check ') + info.position + ' of ' + info.length
    : 'Concept ' + (run.cursor + 1) + ' of ' + run.items.length
  async function save(action: () => Promise<void>) {
    setSaving(true)
    try { await action() } catch { /* Storage displays a retry message. */ }
    finally { setSaving(false) }
  }
  return <article className="session stack">
    <header className="session-top"><button className="action secondary" onClick={close}>Save and exit</button><span>{step}</span></header>
    <progress aria-label="Activity progress" value={run.cursor + 1} max={run.items.length} />
    {teaching ? <section className="panel lesson-card">
      <p className="eyebrow">{where}</p>
      {info && <p className="source">{info.checkNext ? 'Last concept before the group check' : 'Concept ' + info.position + ' of ' + info.length} · printed p. {concept.pages}</p>}
      <h1 ref={heading} tabIndex={-1}>{concept.title}</h1>
      <p>{concept.lesson}</p>
      <ConceptFigures concept={concept} teaching />
      <p className="source">{citation(concept)}</p>
      <WalkthroughInvite key={concept.id} conceptId={concept.id} />
      <button className="action" disabled={saving} onClick={() => void save(async () => {
        if (info) {
          await update(previous => advanceTeaching(previous, run.id, run.cursor, Date.now()))
          if (last) finished()
        } else setShowPrompt(true)
      })}>{info ? (info.checkNext ? 'Start the group check (' + info.length + ' questions)' : 'Next concept') : 'Check what I learned'}</button>
    </section> : <section className="panel lesson-card stack">
      <div><p className="eyebrow">{item.retry ? 'TRY A NEW ANGLE' : info ? 'GROUP CHECK ' + (info.group + 1) + ' OF ' + info.groups : where}</p>
        {info && <p className="source">{where}</p>}
        <h1 ref={heading} tabIndex={-1}>{prompt.prompt}</h1></div>
      <ConceptFigures concept={concept} item={item.kind} />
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
