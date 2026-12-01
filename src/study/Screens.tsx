import { LearnerBadge } from '../profile/LearnerProfile'
import hero from '../assets/badlands.webp'
import { curriculum } from '../curriculum'
import type { Progress, StudyRun } from '../state/model'
import { canResume, createRun, lessonFor, nextLesson, quickQuiz, reviewRun, studied } from './session'
import { learningRewards } from './rewards.ts'
import { localStudyDay } from './review'
import { useStudyClock } from './useStudyClock'

export function Today({ progress, start, resume }: { progress: Progress; start: (run: StudyRun) => void; resume: () => void }) {
  const now = useStudyClock(progress)
  const rewards = learningRewards(progress, now)
  const next = nextLesson(progress)
  const review = reviewRun(progress, now)
  const resumable = !!progress.run && canResume(progress.run)
  const dailyDone = progress.completed.some(entry => entry.mode === 'daily' && localStudyDay(entry.at) === localStudyDay(now))
  const completed = curriculum.concepts.filter(c => studied(progress, c)).length
  return <div className="stack home">
    <section className="hero home-hero">
      <div className="hero-copy"><p className="eyebrow">SOUTH DAKOTA DRIVER PREP</p>
        <h1>Road Ready <em>SD</em></h1>
        <p>Build the skills for your test and the road ahead.</p>
        <button className="action" onClick={() => resumable ? resume() : start(review ?? next)}>{resumable ? 'Resume activity' : review ? 'Review due' : 'Start studying'}</button>
      </div>
      <img className="hero-art" src={hero} alt="" />
    </section>
    <LearnerBadge profile={progress.profile} />
    {progress.run && !resumable && <p className="notice">The curriculum changed a question in your paused activity. Start a fresh activity to use the updated questions. Your recorded answers are still saved.</p>}
    <a className="panel home-stats" href="#progress"><span>LEVEL {rewards.level}</span><strong>{rewards.xp} XP</strong><span>{rewards.streak.current} day streak</span></a>
    <div className="home-grid">
      <section className="panel"><p className="eyebrow">DAILY CHALLENGE</p><h2>{dailyDone ? 'Complete for today' : 'Four questions for today'}</h2>
        <p className="muted">{dailyDone ? 'Come back tomorrow for another challenge.' : 'A quick mix of new material and concepts worth revisiting.'}</p>
        {!dailyDone && <button className="action secondary" onClick={() => start(quickQuiz(progress, 'daily'))}>Play daily challenge</button>}</section>
      <section className="panel"><p className="eyebrow">NEXT LESSON</p><h2>{next.title}</h2><p className="muted">Up to four short questions, with guidance as you go.</p><button className="action secondary" onClick={() => start(next)}>Open lesson</button></section>
      <section className="panel"><p className="eyebrow">YOUR ROUTE</p><h2>{completed} of {curriculum.concepts.length} concepts</h2><progress value={completed} max={curriculum.concepts.length} aria-label="Concepts answered correctly" /><a className="action secondary" href="#learn">View study route</a></section>
    </div>
  </div>
}

export function Learn({ progress, start }: { progress: Progress; start: (run: StudyRun) => void }) {
  return <div className="stack"><header><p className="eyebrow">YOUR STUDY ROUTE</p><h1>Learn</h1><p className="muted">Explore the South Dakota manual one short lesson at a time.</p></header>
    <a className="panel manual-entry" href="#learn/manual">
      <span className="manual-entry-art" aria-hidden="true">PDF</span>
      <span><strong>Read the full manual</strong><span className="source">{curriculum.source.title} · {curriculum.source.edition} · printed pages 2–68</span></span>
      <span className="activity-open">Open</span>
    </a>
    <div className="route">{curriculum.sections.map((section, index) => {
      const concepts = curriculum.concepts.filter(c => c.section === section.id)
      const correct = concepts.filter(c => studied(progress, c)).length
      return <section key={section.id} className="panel route-stop"><span className="route-number" aria-hidden="true">{index + 1}</span><div><h2>{section.title}</h2><p className="muted">{section.summary}</p><p className="source">{correct} / {concepts.length} answered correctly</p></div>
        <button className="action secondary" onClick={() => start(createRun('lesson', section.title, lessonFor(section.id, progress)))}>Study</button>
      </section>
    })}</div>
  </div>
}
