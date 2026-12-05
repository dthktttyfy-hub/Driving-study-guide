import { LearnerBadge } from '../profile/LearnerProfile'
import hero from '../assets/badlands.webp'
import { curriculum } from '../curriculum'
import { conceptsIn, outline, type Chapter } from '../curriculum/outline'
import type { Progress, StudyRun } from '../state/model'
import { canResume, lessonRun, nextLesson, quickQuiz, reviewRun, studied } from './session'
import { learningRewards } from './rewards.ts'
import { localStudyDay } from './review'
import { DailyChallengeArt, DailyChallengeIcon, NextLessonArt, NextLessonIcon, RouteArt, RouteIcon } from './TodayArt'
import { routeMap } from '../story/map'
import { StoryMapArt } from '../story/StoryArt'
import { useStudyClock } from './useStudyClock'
import '../story/story.css'

export function Today({ progress, start, resume }: { progress: Progress; start: (run: StudyRun) => void; resume: () => void }) {
  const now = useStudyClock(progress)
  const rewards = learningRewards(progress, now)
  const next = nextLesson(progress)
  const review = reviewRun(progress, now)
  const resumable = !!progress.run && canResume(progress.run)
  const dailyDone = progress.completed.some(entry => entry.mode === 'daily' && localStudyDay(entry.at) === localStudyDay(now))
  const completed = curriculum.concepts.filter(c => studied(progress, c)).length
  const story = routeMap(progress.campaign)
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

export function Learn({ progress, start }: { progress: Progress; start: (run: StudyRun) => void }) {
  const completed = curriculum.concepts.filter(c => studied(progress, c)).length
  return <div className="stack"><header><p className="eyebrow">YOUR STUDY ROUTE</p><h1>Learn</h1>
    <p className="muted">Every chapter and named subsection of the printed manual, in the manual’s own order. {completed} of {curriculum.concepts.length} concepts answered correctly.</p></header>
    <a className="panel manual-entry" href="#learn/manual">
      <span className="manual-entry-art" aria-hidden="true">PDF</span>
      <span><strong>Read the full manual</strong><span className="source">{curriculum.source.title} · {curriculum.source.edition} · printed pages 2–68</span></span>
      <span className="activity-open">Open</span>
    </a>
    <div className="route">{outline.chapters.map((chapter, index) => {
      const concepts = conceptsIn(chapter.id)
      const correct = concepts.filter(concept => studied(progress, concept)).length
      return <section key={chapter.id} className="panel route-stop chapter">
        <div className="chapter-head">
          <span className="route-number" aria-hidden="true">{index + 1}</span>
          <div><h2>{chapter.title}</h2><p className="muted">{chapterPages(chapter)} · {correct} / {concepts.length} answered correctly</p></div>
          <button className="action secondary" onClick={() => start(lessonRun(chapter.id, progress))}>Study chapter</button>
        </div>
        <ul className="subsections">
          {chapter.subsections.map(subsection => <SubsectionRow key={subsection.id} chapter={chapter} subsection={subsection} progress={progress} start={start} />)}
        </ul>
      </section>
    })}</div>
    <a className="panel review-entry" href="#learn/knowledge-check">
      <span className="review-number" aria-hidden="true">★</span>
      <span><strong>{outline.review.title}</strong><span className="source">The manual’s own review questions · printed p. {outline.review.page}</span></span>
      <span className="activity-open">Open</span>
    </a>
  </div>
}
