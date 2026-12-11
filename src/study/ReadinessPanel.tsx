import { conceptsById, curriculum } from '../curriculum'
import { fullExamLength, readinessExamScore } from './exam-core.ts'
import { evaluateReadiness } from './readiness.ts'
import { day } from './review'
import { useStudyClock } from './useStudyClock'
import { createRun } from './session'
import type { Tools } from './types'

const diagnosticConcepts = curriculum.sections.map(section => curriculum.concepts.find(concept => concept.section === section.id)!)

export function ReadinessPanel(tools: Tools) {
  const now = useStudyClock(tools.progress)
  const result = evaluateReadiness(tools.progress, curriculum.concepts, curriculum.sections, now)
  const passing = result.chapterScores.filter(section => section.passing).length
  const available = result.baseline && now >= (result.recall?.at ?? result.baseline.at) + day
  const priorities = result.chapterScores.filter(section => !section.passing).slice(0, 3)
  function startRecall() {
    const ids = tools.progress.attempts.filter(attempt => attempt.sessionId === result.baseline?.id)
    const concepts = ids.flatMap(attempt => conceptsById.get(attempt.conceptId) ?? [])
    if (concepts.length === 10) tools.start(createRun('recall', 'Delayed recall check', concepts, 'recall'))
  }
  return <section className="panel stack readiness" aria-label="Practice readiness">
    <div><p className="eyebrow">PRACTICE READINESS</p><h2>{result.ready ? 'You met the readiness benchmark' : 'Build evidence for exam day'}</h2>
      <p className="muted">This benchmark measures your performance in Road Ready SD. It cannot predict an official exam result.</p></div>
    <ul className="readiness-list">
      <li><strong>{passing}/10 sections</strong><span>Get at least 4 of the latest 5 distinct concepts right in each section.</span></li>
      <li><strong>{result.recall ? result.recall.score + '/10 on delayed recall' : 'Delayed recall pending'}</strong><span>Score at least 8 of 10 using new questions at least 24 hours after your baseline.</span></li>
      <li><strong>{result.exams}/2 qualifying practice exams</strong><span>Score {readinessExamScore} or higher ({Math.round(readinessExamScore / fullExamLength * 100)}%) on two full practice exams or fixed forms, on different days within 14 days. The practice pass mark is 20, but readiness asks for a safety margin. Repeat fixed forms need a 7-day gap.</span></li>
    </ul>
    {result.baseline && <p className="muted">Baseline {result.baseline.score}/10{result.recall ? ' · Delayed recall ' + result.recall.score + '/10' : ''}</p>}
    {!result.baseline && <button className="action" onClick={() => tools.start(createRun('diagnostic', 'Baseline check', diagnosticConcepts))}>Take a baseline check</button>}
    {result.baseline && !result.recall && !available && <p role="status">Come back at least 24 hours after your baseline to check recall.</p>}
    {available && <button className="action" onClick={startRecall}>Take the delayed recall check</button>}
    {priorities.length > 0 && <section className="readiness-priorities" aria-label="Next areas to practice">
      <p>Next areas to practice:</p>
      <ul className="readiness-priorities-list">
        {priorities.map(section => <li key={section.id}>
          <a className="inline-study-link" href={'#learn/chapter/' + section.id}>{section.title}</a>
          <span>{section.attempted === 0 ? 'No recent answers in this section yet' : section.correct + ' of ' + section.attempted + ' recent answers correct'}</span>
        </li>)}
      </ul>
    </section>}
    {result.exams < 2 && <a className="action secondary" href="#test">Open practice exams</a>}
  </section>
}
