import { useEffect, useState } from 'react'
import { ConceptFigures } from '../study/ManualFigure'
import { ManualSource } from '../study/ManualSource'
import { AnswerCorrection, AnswerOutcome } from '../study/AnswerFeedback'
import { conceptsById, curriculum, itemContent } from '../curriculum'
import type { Form } from '../curriculum'
import { canResume, createRun } from '../study/session'
import {
  attemptKind, attemptLevel, breakdownFor, examPool, fullExamRun, historyStats, levelScope, nextLevel,
  percentLabel, poolBySection, practicePassScore, recommendSections, sectionExamLimit, sectionExamRun,
  type HistoryFilter,
} from '../study/exam'
import type { Completion, Progress, StudyRun } from '../state/model'
import type { StudyFeature, Tools } from '../study/types'
import '../study/exam.css'

const scopeName = (completion: Completion) => {
  const kind = attemptKind(completion)
  if (kind === 'legacy') return 'Practice form ' + completion.form
  if (kind === 'section') return 'Section test · ' + sectionTitle(completion.section!)
  if (kind === 'full') return 'Full practice exam'
  return 'Practice exam'
}

function sectionTitle (id: string) {
  return curriculum.sections.find(section => section.id === id)?.title ?? id
}

/** The section a deep link such as #test/exams/section/rules points at. */
function sectionFromHash () {
  const [screen, feature, kind, id] = location.hash.split('/')
  if (screen !== '#test' || feature !== 'exams' || kind !== 'section' || !id) return undefined
  return curriculum.sections.some(section => section.id === id) ? id : undefined
}

function useSectionLink () {
  const [section, setSection] = useState(sectionFromHash)
  useEffect(() => {
    const update = () => setSection(sectionFromHash())
    window.addEventListener('hashchange', update)
    return () => window.removeEventListener('hashchange', update)
  }, [])
  return section
}

function Exams (tools: Tools) {
  const { progress } = tools
  const paused = progress.run && progress.run.mode === 'exam' && canResume(progress.run) ? progress.run : undefined
  const bySection = poolBySection(examPool(), curriculum.sections)
  const focus = useSectionLink()

  if (focus) {
    const entries = bySection.get(focus) ?? []
    const size = Math.min(sectionExamLimit, entries.length)
    const resuming = paused?.scope === 'section' && paused.section === focus
    return <section className="stack exam-focus">
      <button className="action secondary" onClick={tools.leave}>Back to all tests</button>
      <header className="stack">
        <p className="eyebrow">SECTION TEST</p>
        <h1>{sectionTitle(focus)}</h1>
        <p className="muted">{size} {size === 1 ? 'question' : 'questions'} from this section. Retake it as often as you like; each attempt rotates through the pool.</p>
      </header>
      <article className="panel stack">
        {resuming
          ? <><p className="muted">In progress · Question {paused.cursor + 1} of {paused.items.length} · {paused.answers.filter(answer => answer !== null).length} answered</p>
            <button className="action" onClick={() => tools.resume?.()}>Resume section test</button></>
          : <button className="action" onClick={() => tools.start(sectionExamRun(progress, focus))}>Start section test ({size} questions)</button>}
        <p className="source">Questions come from the manual’s {sectionTitle(focus)} pages and are scored when you submit.</p>
      </article>
    </section>
  }

  return <section className="stack"><header className="stack"><p className="eyebrow">PRACTICE EXAMS</p><h1>Test</h1>
    <p className="muted">A full simulation has 25 questions: two from each of the ten study sections plus five rotating slots. The even ten-section weighting is an app design choice; the state’s operator knowledge test passes at 80% (20/25). Check your answers and explanations after submitting.</p></header>
    <article className="panel stack exam-full" data-status={paused?.scope === 'full' ? 'in-progress' : 'available'}>
      <div className="exam-card-head"><h2>Full practice exam</h2><span className="exam-pill">25 questions</span></div>
      <p className="muted">Unlimited retakes. Each attempt rotates through the question pool, and a fresh attempt starts immediately after you submit.</p>
      {paused?.scope === 'full'
        ? <><p className="muted">In progress · Question {paused.cursor + 1} of {paused.items.length} · {paused.answers.filter(answer => answer !== null).length} answered</p>
          <button className="action" onClick={() => tools.resume?.()}>Resume full exam</button></>
        : <button className="action" onClick={() => tools.start(fullExamRun(progress))}>Start full practice exam</button>}
      <p className="source">Practice pass mark: {practicePassScore} of 25 correct (80%).</p>
    </article>
    <section className="stack" aria-labelledby="section-tests">
      <div><h2 id="section-tests">Section tests</h2><p className="muted">Focus on one section. Each test shows its question count before you start.</p></div>
      <div className="activity-grid">
        {curriculum.sections.map(section => {
          const entries = bySection.get(section.id) ?? []
          const size = Math.min(sectionExamLimit, entries.length)
          const resuming = paused?.scope === 'section' && paused.section === section.id
          return <article className="panel" key={section.id} data-status={resuming ? 'in-progress' : 'available'}>
            <h3>{section.title}</h3>
            <p className="muted">{size} {size === 1 ? 'question' : 'questions'}{resuming ? ` · ${paused.answers.filter(answer => answer !== null).length} answered` : ''}</p>
            {resuming
              ? <button className="action" onClick={() => tools.resume?.()}>Resume section test</button>
              : <button className="action secondary" onClick={() => tools.start(sectionExamRun(progress, section.id))}>Start {section.title} test</button>}
          </article>
        })}
      </div>
    </section>
    <section className="stack" aria-labelledby="fixed-forms">
      <div><h2 id="fixed-forms">Fixed practice forms</h2><p className="muted">The three original forms, each with its own 25 reserved questions.</p></div>
      <div className="activity-grid">
        {(Object.keys(curriculum.forms) as Form[]).map(form => {
          const resuming = paused?.form === form
          return <article className="panel" key={form} data-status={resuming ? 'in-progress' : 'available'}>
            <h3>Practice form {form}</h3>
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
    </section>
    <AttemptHistory progress={progress} />
  </section>
}

function SectionBreakdown ({ completion, attempts }: { completion: Completion; attempts: Progress['attempts'] }) {
  const counts = breakdownFor(completion, attempts, conceptId => conceptsById.get(conceptId)?.section)
  if (!counts) return <p className="muted">The section breakdown is not stored for this attempt.</p>
  const rows = curriculum.sections.filter(section => counts[section.id])
  return <table className="exam-table">
    <caption className="source">Correct answers of the questions asked in each section</caption>
    <thead><tr><th scope="col">Section</th><th scope="col">Correct</th><th scope="col">Asked</th></tr></thead>
    <tbody>{rows.map(section => <tr key={section.id}><th scope="row">{section.title}</th><td>{counts[section.id].correct}</td><td>{counts[section.id].total}</td></tr>)}</tbody>
  </table>
}

function AttemptQuestions ({ completion, attempts }: { completion: Completion; attempts: Progress['attempts'] }) {
  const rows = attempts.filter(attempt => attempt.sessionId === completion.id)
  if (!rows.length) return <p className="muted">The questions for this attempt are not stored.</p>
  return <ol className="exam-questions">{rows.map(attempt => {
    const concept = conceptsById.get(attempt.conceptId)
    // The scored item is the reserved variant or the source-backed practice
    // question; both resolve and route their manual figure here.
    const kind = attempt.kind === 'variant' ? 'variant' : 'practice'
    const scored = concept && (kind === 'practice' || concept.variant)
    if (!concept || !scored || attempt.revision !== concept.revision) {
      return <li key={attempt.conceptId}><p className="muted">This question has since been revised, so its historical detail is not shown.</p></li>
    }
    const question = itemContent(concept, kind)
    return <li key={attempt.conceptId}><strong>{question.prompt}</strong><ConceptFigures concept={concept} item={kind} />
      <div className={'feedback ' + (attempt.correct ? 'positive' : 'negative')}>
        <AnswerOutcome correct={attempt.correct} inReview />
        <AnswerCorrection selected={question.options[attempt.selected]} correct={question.options[0]} />
      </div>
      <p>{concept.lesson}</p><ManualSource concept={concept} /></li>
  })}</ol>
}

const filterLabel = (filter: HistoryFilter) => {
  if (filter.kind === 'full') return 'Full exams'
  if (filter.kind === 'legacy') return 'Fixed forms (A–C)'
  if (filter.kind === 'section') return 'Section: ' + sectionTitle(filter.section)
  return 'All tests'
}

function AttemptChart ({ attempts }: { attempts: Completion[] }) {
  if (!attempts.length) return null
  const height = 120
  const gap = 6
  // A long history widens the viewBox instead of clipping the last bars; the
  // chart still scales to the container.
  const bar = Math.max(6, Math.min(34, (320 - gap * (attempts.length + 1)) / attempts.length))
  const width = gap + attempts.length * (bar + gap)
  const label = 'Scores over time: ' + attempts.map((row, index) => `${index + 1}) ${row.score}/${row.total}`).join(', ')
  return <div className="exam-chart-wrap">
    <svg className="exam-chart" viewBox={`0 0 ${width} ${height + 18}`} role="img" aria-label={label}>
      <line x1="0" y1={height} x2={width} y2={height} stroke="var(--border)" />
      {attempts.map((row, index) => {
        const ratio = row.score / row.total
        const barHeight = Math.max(2, ratio * height)
        const x = gap + index * (bar + gap)
        return <g key={row.id}>
          <rect x={x} y={height - barHeight} width={bar} height={barHeight} rx="3" fill={ratio >= 0.8 ? 'var(--accent)' : 'var(--purple)'} />
          <text x={x + bar / 2} y={height + 14} textAnchor="middle" fontSize="9" fill="var(--muted)">{new Date(row.at).toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' })}</text>
        </g>
      })}
    </svg>
    <table className="exam-table">
      <caption className="source">Every comparable attempt in this view</caption>
      <thead><tr><th scope="col">Date</th><th scope="col">Test</th><th scope="col">Score</th><th scope="col">Percent</th><th scope="col">Level</th></tr></thead>
      <tbody>{attempts.map(row => <tr key={row.id}>
        <th scope="row">{new Date(row.at).toLocaleDateString()}</th>
        <td>{scopeName(row)}</td>
        <td>{row.score} / {row.total}</td>
        <td>{percentLabel(row.score, row.total)}</td>
        <td>{attemptLevel(row.score, row.total).label}</td>
      </tr>)}</tbody>
    </table>
  </div>
}

function AttemptHistory ({ progress }: { progress: Progress }) {
  const [filter, setFilter] = useState<HistoryFilter>({ kind: 'all' })
  const stats = historyStats(progress.completed, filter)
  const all = historyStats(progress.completed, { kind: 'all' })
  if (!all.attempts.length) return <section className="panel stack exam-history" aria-label="Practice exam history">
    <h2>Your test history</h2>
    <p className="muted">No completed tests yet. Finish a full exam or a section test to see your scores, levels and progress here.</p>
  </section>
  const change = stats.change
  return <section className="panel stack exam-history" aria-label="Practice exam history">
    <h2>Your test history</h2>
    <label className="exam-filter">Show
      <select value={filter.kind === 'section' ? 'section:' + filter.section : filter.kind} onChange={event => {
        const value = event.currentTarget.value
        setFilter(value.startsWith('section:') ? { kind: 'section', section: value.slice(8) } : { kind: value as 'all' | 'full' | 'legacy' })
      }}>
        <option value="all">All tests</option>
        <option value="full">Full exams</option>
        {curriculum.sections.map(section => <option key={section.id} value={'section:' + section.id}>Section: {section.title}</option>)}
        <option value="legacy">Fixed forms (A–C)</option>
      </select>
    </label>
    {!stats.attempts.length
      ? <p className="muted">No {filterLabel(filter).toLowerCase()} yet.</p>
      : <>
        <p className="source">{filterLabel(filter)} · {stats.attempts.length} {stats.attempts.length === 1 ? 'attempt' : 'attempts'}</p>
        <ul className="exam-stats">
          <li><span>Latest</span><strong>{stats.latest!.score} / {stats.latest!.total}</strong><em>{percentLabel(stats.latest!.score, stats.latest!.total)}</em></li>
          <li><span>Personal best</span><strong>{stats.best!.score} / {stats.best!.total}</strong><em>{percentLabel(stats.best!.score, stats.best!.total)}</em></li>
          <li><span>Change vs previous</span><strong>{change === undefined ? 'First attempt' : (change > 0 ? 'up ' : change < 0 ? 'down ' : 'no change ') + Math.abs(change).toFixed(1).replace(/\.0$/, '') + ' pts'}</strong>{stats.changeFrom && <em>from {new Date(stats.changeFrom.at).toLocaleDateString()}</em>}</li>
        </ul>
        <AttemptChart attempts={stats.attempts} />
        <ol className="exam-attempts">
          {stats.attempts.slice().reverse().map(row => <li key={row.id}>
            <details>
              <summary>
                <span>{new Date(row.at).toLocaleDateString()} · {scopeName(row)}</span>
                <strong>{row.score} / {row.total} · {percentLabel(row.score, row.total)} · {attemptLevel(row.score, row.total).label}</strong>
              </summary>
              <SectionBreakdown completion={row} attempts={progress.attempts} />
              <AttemptQuestions completion={row} attempts={progress.attempts} />
            </details>
          </li>)}
        </ol>
      </>}
  </section>
}

/**
 * The results screen after a submission: score and percent, the practice pass
 * result for a full exam, every tested section and the sections to practise.
 * The open callback lets a recommendation win even when it points at the
 * section that was just tested and the hash does not change.
 */
export function ExamResults ({ progress, completion, start, open, back }: { progress: Progress; completion: Completion; start: (run: StudyRun) => void; open: (section: string) => void; back: () => void }) {
  const level = attemptLevel(completion.score, completion.total)
  const next = nextLevel(completion.score, completion.total)
  const counts = breakdownFor(completion, progress.attempts, conceptId => conceptsById.get(conceptId)?.section) ?? {}
  const recommendations = recommendSections(counts, curriculum.sections)
  const full = attemptKind(completion) !== 'section'
  return <section className="stack exam-results">
    <header className="stack">
      <p className="eyebrow">TEST COMPLETE</p>
      <h1>{completion.score} / {completion.total} correct</h1>
      <p className="muted">{percentLabel(completion.score, completion.total)} · {scopeName(completion)}</p>
    </header>
    <div className="stats-grid">
      <article className="panel stat"><p>Level</p><strong>{level.label}</strong><span className="source">{levelScope(completion)}</span></article>
      {full && <article className="panel stat"><p>Practice result</p><strong>{completion.score >= practicePassScore ? 'Passed' : 'Not yet'}</strong><span className="source">{practicePassScore} of 25 passes</span></article>}
      <article className="panel stat"><p>Next level</p><strong>{next ? next.needed + ' more' : 'Complete'}</strong><span className="source">{next ? (next.needed === 1 ? '1 correct answer reaches ' : next.needed + ' correct answers reach ') + next.label : 'Complete accuracy'}</span></article>
    </div>
    <section className="panel stack" aria-labelledby="results-sections">
      <h2 id="results-sections">By section</h2>
      <SectionBreakdown completion={completion} attempts={progress.attempts} />
    </section>
    <section className="panel stack exam-review" aria-labelledby="results-review">
      <h2 id="results-review">Review your answers</h2>
      <details>
        <summary>Show all {completion.total} questions and the manual passages</summary>
        <AttemptQuestions completion={completion} attempts={progress.attempts} />
      </details>
    </section>
    <section className="panel stack" aria-labelledby="results-next">
      <h2 id="results-next">{recommendations.length ? 'Practise next' : 'Complete accuracy'}</h2>
      {recommendations.length
        ? <ul className="exam-recommendations">{recommendations.map(row => <li key={row.section.id}>
          <span>{row.section.title}</span><em>{row.correct} / {row.total} correct</em>
          <a className="action secondary" href={'#test/exams/section/' + row.section.id}
            onClick={event => { event.preventDefault(); open(row.section.id) }}>Practise {row.section.title}</a>
        </li>)}</ul>
        : <p className="muted">Nothing to review in this attempt{full ? ' — every section was perfect.' : '.'} Take another full exam to keep your skills sharp.</p>}
      <div className="exam-controls">
        <button className="action" onClick={() => start(fullExamRun(progress))}>Start another full exam</button>
        <button className="action secondary" onClick={back}>Back to Test</button>
      </div>
    </section>
  </section>
}

export default { id: 'exams', section: 'test', title: 'Practice exams', View: Exams } satisfies StudyFeature
