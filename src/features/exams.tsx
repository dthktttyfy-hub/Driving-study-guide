import { ConceptFigures } from '../study/ManualFigure'
import { ManualSource } from '../study/ManualSource'
import { AnswerCorrection, AnswerOutcome } from '../study/AnswerFeedback'
import { conceptsById, curriculum } from '../curriculum'
import type { Form } from '../curriculum'
import { canResume, createRun } from '../study/session'
import type { StudyFeature, Tools } from '../study/types'

function Exams(tools: Tools) {
  const attempts = tools.progress.attempts
  const results = tools.progress.completed.filter(result => result.mode === 'exam').slice().reverse()
  const paused = tools.progress.run && tools.progress.run.mode === 'exam' && canResume(tools.progress.run) ? tools.progress.run : undefined
  return <section className="stack"><header><p className="eyebrow">PRACTICE EXAMS</p><h1>Test</h1><p className="muted">Each form has 25 different questions covering all ten study sections. Check your answers and explanations after submitting.</p></header>
    <div className="activity-grid">
      {(Object.keys(curriculum.forms) as Form[]).map(form => {
        const resuming = paused?.form === form
        return <article className="panel" key={form} data-status={resuming ? 'in-progress' : 'available'}>
          <h2>Practice form {form}</h2>
          {resuming ? <>
            <p className="muted">In progress · Form {form} · Question {paused.cursor + 1} of {paused.items.length} · {paused.answers.filter(answer => answer !== null).length} answered</p>
            <button className="action" onClick={() => tools.resume?.()}>Resume form {form}</button>
          </> : <>
            <p className="muted">25 questions. Work at your own pace.</p>
            <button className="action" onClick={() => tools.start(createRun('exam', 'Practice form ' + form, curriculum.forms[form].map(id => conceptsById.get(id)!), 'variant', form))}>Start form {form}</button>
          </>}
        </article>
      })}
    </div>
    {results.length > 0 && <section className="panel exam-review" aria-label="Practice exam history"><h2>Exam history</h2>
      {results.map(result => <details key={result.id}><summary>Form {result.form} · {result.score}/{result.total} · {new Date(result.at).toLocaleDateString()}</summary>
        <ol>{attempts.filter(attempt => attempt.sessionId === result.id).map(attempt => {
          const concept = conceptsById.get(attempt.conceptId)
          if (!concept?.variant || attempt.revision !== concept.revision) return <li key={attempt.conceptId}>This question has since been revised.</li>
          return <li key={attempt.conceptId}><strong>{concept.variant.prompt}</strong><ConceptFigures concept={concept} item="variant" />
            <div className={'feedback ' + (attempt.correct ? 'positive' : 'negative')}>
              <AnswerOutcome correct={attempt.correct} inReview />
              <AnswerCorrection selected={concept.variant.options[attempt.selected]} correct={concept.variant.options[0]} />
            </div>
            <p>{concept.lesson}</p><ManualSource concept={concept} /></li>
        })}</ol>
      </details>)}
    </section>}
  </section>
}

export default { id: 'exams', section: 'test', title: 'Practice exams', View: Exams } satisfies StudyFeature
