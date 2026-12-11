import { useEffect, useRef } from 'react'
import { LearnerBadge } from '../profile/LearnerProfile'
import hero from '../assets/badlands.webp'
import { curriculum } from '../curriculum'
import { conceptsIn, outline, type Chapter } from '../curriculum/outline'
import { hasProgress } from '../state/backup'
import { backupDue } from '../state/durability'
import type { StorageDurability } from '../state/durability'
import type { Progress, StudyRun } from '../state/model'
import { canResume, lessonRun, nextLesson, quickQuiz, reviewRun, studied } from './session'
import { learningRewards } from './rewards.ts'
import { day, localStudyDay } from './review'
import { DailyChallengeArt, DailyChallengeIcon, NextLessonArt, NextLessonIcon, RouteArt, RouteIcon } from './TodayArt'
import { routeMap } from '../story/map'
import { StoryMapArt } from '../story/StoryArt'
import { useStudyClock } from './useStudyClock'
import '../story/story.css'

export function Today({ progress, start, resume, backup }: {
  progress: Progress
  start: (run: StudyRun) => void
  resume: () => void
  backup?: { durability: StorageDurability | undefined; lastBackupAt?: number; reminderDismissedAt?: number; dismiss: () => void }
}) {
  const now = useStudyClock(progress)
  const rewards = learningRewards(progress, now)
  const next = nextLesson(progress)
  const review = reviewRun(progress, now)
  const dismissed = backup?.reminderDismissedAt !== undefined && now - backup.reminderDismissedAt < 7 * day
  const backupReminder = backup?.durability !== undefined && backup.durability !== 'persisted' && !dismissed &&
    backupDue(backup.lastBackupAt, hasProgress(progress), now)
  const resumable = progress.run && canResume(progress.run) ? progress.run : undefined
  const activity = resumable
    ? { eyebrow: 'PAUSED ACTIVITY', title: resumable.title, action: 'Resume activity', begin: resume }
    : review
      ? { eyebrow: 'REVIEW DUE', title: review.title, action: 'Review due', begin: () => start(review) }
      : { eyebrow: 'NEXT LESSON', title: next.title, action: 'Start studying', begin: () => start(next) }
  const dailyDone = progress.completed.some(entry => entry.mode === 'daily' && localStudyDay(entry.at) === localStudyDay(now))
  const completed = curriculum.concepts.filter(c => studied(progress, c)).length
  const story = routeMap(progress.campaign)
  return <div className="stack home">
    <section className="hero home-hero">
      <div className="hero-copy"><p className="eyebrow">SOUTH DAKOTA DRIVER PREP</p>
        <h1>Road Ready <em>SD</em></h1>
        <p>Build the skills for your test and the road ahead.</p>
        <div className="hero-activity">
          <p className="eyebrow">{activity.eyebrow}</p>
          <h2>{activity.title}</h2>
          <button className="action" onClick={activity.begin}>{activity.action}</button>
        </div>
      </div>
      <img className="hero-art" src={hero} alt="" />
    </section>
    <LearnerBadge profile={progress.profile} />
    {backupReminder && <p className="notice" role="status">Your progress is not backed up yet. <a href="#settings">Back up your progress</a> <button className="action secondary" onClick={backup.dismiss}>Dismiss</button></p>}
    {progress.run && !resumable && <p className="notice">The curriculum changed a question in your paused activity. Start a fresh activity to use the updated questions. Your recorded answers are still saved.</p>}
    <a className="panel home-stats" href="#progress"><span>LEVEL {rewards.level}</span><strong>{rewards.xp} XP</strong><span>{rewards.streak.current} day streak</span></a>
    <div className="home-grid">
      <section className="panel today-card">
        <div className="today-art" aria-hidden="true"><DailyChallengeArt /></div>
        <div className="today-card-head"><span className="today-icon"><DailyChallengeIcon /></span><p className="eyebrow">DAILY CHALLENGE</p></div>
        <h2>{dailyDone ? 'Complete for today' : 'Four questions for today'}</h2>
        <p className="muted">{dailyDone ? 'Come back tomorrow for another challenge.' : 'A quick mix of new material and concepts worth revisiting.'}</p>
        {!dailyDone && <button className="action secondary" onClick={() => start(quickQuiz(progress, 'daily'))}>Play daily challenge</button>}
      </section>
      <section className="panel today-card">
        <div className="today-art" aria-hidden="true"><NextLessonArt /></div>
        <div className="today-card-head"><span className="today-icon"><NextLessonIcon /></span><p className="eyebrow">NEXT LESSON</p></div>
        <h2>{next.title}</h2>
        <p className="muted">{next.chapter} · up to four short lessons, with guidance as you go.</p>
        <button className="action secondary" onClick={() => start(next)}>Open lesson</button>
      </section>
      <section className="panel today-card">
        <div className="today-art" aria-hidden="true"><RouteArt /></div>
        <div className="today-card-head"><span className="today-icon"><RouteIcon /></span><p className="eyebrow">YOUR ROUTE</p></div>
        <h2>{completed} of {curriculum.concepts.length} concepts</h2>
        <progress value={completed} max={curriculum.concepts.length} aria-label="Concepts answered correctly" />
        <a className="action secondary" href="#learn">View study route</a>
      </section>
    </div>
    <section className="panel story-entry" aria-labelledby="today-story-heading">
      <div className="story-entry-art" aria-hidden="true"><StoryMapArt stage={story.stage} /></div>
      <div className="story-entry-copy">
        <p className="eyebrow">STORY MODE</p>
        <h2 id="today-story-heading">{story.destination?.label ?? 'Explore the South Dakota route'}</h2>
        <p className="muted">{story.destination?.detail ?? 'Take short trips across the state and practice real driving decisions.'}</p>
        <div className="story-entry-actions">
          {story.checkpoint
            ? <a className="action" href="#practice/story/trip">Resume trip</a>
            : <a className="action" href="#practice/story">Explore the route map</a>}
          {story.checkpoint && <a className="action secondary" href="#practice/story">View route map</a>}
        </div>
      </div>
    </section>
  </div>
}

/** The printed page range of a chapter, taken from the next chapter's starting page. */
export function chapterPages(chapter: Chapter) {
  const index = outline.chapters.findIndex(entry => entry.id === chapter.id)
  const end = (outline.chapters[index + 1]?.page ?? outline.review.page) - 1
  return chapter.page === end ? `p. ${chapter.page}` : `pp. ${chapter.page}–${end}`
}

function SubsectionRow({ chapter, subsection, progress, start }: {
  chapter: Chapter; subsection: Chapter['subsections'][number]; progress: Progress; start: (run: StudyRun) => void
}) {
  const concepts = conceptsIn(chapter.id, subsection.id)
  const correct = concepts.filter(concept => studied(progress, concept)).length
  const citation = <p className="source">{chapter.title} · printed p. {subsection.page}</p>
  if (!concepts.length) return <li className="subsection-row reference">
    <div><h3>{subsection.title}</h3>{citation}<p className="source">{subsection.reference ? 'Reference material in the manual' : 'No lesson yet — read the manual page'}</p></div>
    <a className="action secondary" href={'#learn/manual/' + subsection.page}>Read p. {subsection.page}</a>
  </li>
  return <li className="subsection-row">
    <div><h3>{subsection.title}</h3>{citation}<p className="source">{correct} / {concepts.length} answered correctly</p></div>
    <button className="action secondary" onClick={() => start(lessonRun(chapter.id, progress, subsection.id))}>Study</button>
  </li>
}

/**
 * Learn is a browsable outline: ten native disclosures in printed order. The
 * URL `#learn/chapter/<section id>` is the stable direct link; opening a chapter
 * pushes it, and returning from a subsection reopens the chapter from the URL.
 */
export function Learn({ progress, start, chapterId = '' }: { progress: Progress; start: (run: StudyRun) => void; chapterId?: string }) {
  const completed = curriculum.concepts.filter(c => studied(progress, c)).length
  const headings = useRef(new Map<string, HTMLHeadingElement>())

  useEffect(() => {
    if (!chapterId) return
    const frame = requestAnimationFrame(() => headings.current.get(chapterId)?.focus())
    return () => cancelAnimationFrame(frame)
  }, [chapterId])

  return <div className="stack"><header className="stack"><p className="eyebrow">YOUR STUDY ROUTE</p><h1>Learn</h1>
    <p className="muted">Every chapter and named subsection of the printed manual, in the manual’s own order. {completed} of {curriculum.concepts.length} concepts answered correctly.</p>
    <div className="learn-links">
      <a className="action secondary" href="#learn/manual">Read the full manual</a>
      <a className="action secondary" href="#learn/knowledge-check">Test Your Knowledge review</a>
    </div></header>
    <div className="route">{outline.chapters.map((chapter, index) => {
      const concepts = conceptsIn(chapter.id)
      const correct = concepts.filter(concept => studied(progress, concept)).length
      const open = chapterId === chapter.id
      return <details key={chapter.id} id={'chapter-' + chapter.id} className="panel route-stop chapter" open={open}
        onToggle={event => {
          if (event.currentTarget.open !== open) location.hash = event.currentTarget.open ? 'learn/chapter/' + chapter.id : 'learn'
        }}>
        <summary className="chapter-summary">
          <span className="route-number" aria-hidden="true">{index + 1}</span>
          <span className="chapter-summary-copy">
            <h2 tabIndex={-1} ref={node => { if (node) headings.current.set(chapter.id, node); else headings.current.delete(chapter.id) }}>{chapter.title}</h2>
            <span className="source">{chapterPages(chapter)} · {correct} / {concepts.length} answered correctly</span>
          </span>
          <span className="chapter-chevron" aria-hidden="true">▸</span>
        </summary>
        <div className="chapter-body">
          <button className="action secondary" onClick={() => start(lessonRun(chapter.id, progress))}>Study chapter</button>
          <ul className="subsections">
            {chapter.subsections.map(subsection => <SubsectionRow key={subsection.id} chapter={chapter} subsection={subsection} progress={progress} start={start} />)}
          </ul>
        </div>
      </details>
    })}</div>
    <p className="source">The manual’s own review questions are on printed p. {outline.review.page}.</p>
  </div>
}
