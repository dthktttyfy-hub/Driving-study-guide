import { lazy, Suspense, useEffect, useRef, useState } from 'react'
import { ErrorBoundary } from './ErrorBoundary'
import { formatRoute, parseRoute, type Route, type Screen } from './routing'
import { OfflineStatus } from './offline/OfflineStatus'
import { useProgress } from './state/storage'
import type { StudyRun, Update } from './state/model'
import { setAudioMenu, watchSound } from './audio/player'
import { SoundSettings } from './audio/SoundSettings'
import { ProfileSettings } from './profile/LearnerProfile'
import { AboutBuild } from './study/AboutBuild'
import { Learn, Today } from './study/Screens'
import { ExamRunView } from './study/ExamRunView'
import { FigureGate } from './study/ManualFigure'
import { ExamResults } from './features/exams'
import { storyMeta } from './features/story.meta'
import { signsMeta } from './features/signs.meta'
import { arcadeMeta } from './features/arcade.meta'
import { ManualReader } from './study/ManualReader'
import { KnowledgeCheck } from './study/KnowledgeCheck'
import { SessionView } from './study/SessionView'
import { canResume } from './study/session'
import type { StudyFeature, Tools } from './study/types'
import type { ReactNode } from 'react'

export const screens: readonly (readonly [Screen, string, string])[] = [
  ['today', 'Today', 'M12 2 3 10v11h6v-7h6v7h6V10z'],
  ['learn', 'Learn', 'M3 5h6a3 3 0 0 1 3 3v13a3 3 0 0 0-3-3H3zM21 5h-6a3 3 0 0 0-3 3v13a3 3 0 0 1 3-3h6z'],
  ['practice', 'Practice', 'm13 2-9 12h7l-1 8 10-12h-7z'],
  ['test', 'Test', 'M8 5H5v16h14V5h-3M9 3h6v4H9zM8 12h8m-8 4h5'],
  ['progress', 'Progress', 'M4 20h16M6 16v-4m6 4V8m6 8V4'],
  ['settings', 'Settings', 'M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2m0-14-2 2M7 17l-2 2M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0z'],
]

/**
 * The Practice directory, grouped by what the learner wants to do. Every
 * practice feature appears in exactly one group; ids match the feature registry.
 */
export const practiceGroups = [
  { id: 'recall', title: 'Recall and review', members: ['cards', 'quiz'] },
  { id: 'road', title: 'Read the road', members: ['hazards', 'intersections', 'road-scenes', 'signs'] },
  { id: 'trip', title: 'Take a trip', members: ['story'] },
  { id: 'fun', title: 'Just for fun', members: ['arcade'] },
] as const

export function Icon({ path }: { path: string }) {
  return <svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round"><path d={path} /></svg>
}

export function Shell({ children, screen }: { children: ReactNode; screen: Screen }) {
  return <>
    <a className="skip" href="#main-content" onClick={event => {
      event.preventDefault()
      document.getElementById('main-content')?.focus()
    }}>Skip to content</a>
    <header className="site-header"><div className="frame masthead">
      <a className="brand" href="#today"><span className="brand-mark"><Icon path="M5 20 9 4m10 16L15 4m-3 2v2m0 3v2m0 3v2" /></span>Road Ready <b>SD</b></a>
      <a className="icon-button" href="#settings" aria-label="Settings" aria-current={screen === 'settings' ? 'page' : undefined}><Icon path={screens[5][2]} /></a>
    </div></header>
    <main className="frame main" id="main-content" tabIndex={-1}>{children}</main>
    <nav className="site-nav" aria-label="Main"><div className="frame nav-inner">
      {screens.slice(0, 5).map(([id, label, path]) => <a key={id} href={'#' + id} aria-current={screen === id ? 'page' : undefined}><Icon path={path} /><span>{label}</span></a>)}
    </div></nav>
  </>
}

/** Show the canonical hash in the address bar when a route was normalized (#129). */
function canonicalizeHash () {
  if (!location.hash || location.hash === '#main-content') return
  const canonical = formatRoute(parseRoute(location.hash))
  if (location.hash !== canonical) history.replaceState(null, '', canonical)
}

/**
 * The one hashchange listener that drives app routing (#129). It parses the
 * route through parseRoute, canonicalizes normalized hashes, and runs the view
 * reset in the same update so a route change never lands in two steps.
 */
export function useRoute (resetView: () => void): Route {
  const [route, setRoute] = useState(() => parseRoute(location.hash))
  const reset = useRef(resetView)
  useEffect(() => { reset.current = resetView }, [resetView])
  useEffect(() => {
    canonicalizeHash()
    function change() {
      if (location.hash === '#main-content') return
      canonicalizeHash()
      setRoute(parseRoute(location.hash))
      reset.current()
      document.getElementById('main-content')?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  return route
}

const eagerFeatures = Object.values(import.meta.glob<StudyFeature>(['./features/*.tsx', '!./features/StoryArt.tsx', '!./features/KitArt.tsx', '!./features/FieldKit.tsx', '!./features/IntersectionArt.tsx', '!./features/story.tsx', '!./features/signs.tsx'], { eager: true, import: 'default' }))

/** A feature view that loads on demand, while its registry metadata stays eager (#128). */
function lazyView (load: () => Promise<{ default: StudyFeature }>) {
  return lazy(async () => ({ default: (await load()).default.View }))
}

// Story Mode and the sign arcade are the heaviest views (the arcade renders
// through the shared figure catalog, which is loaded on demand too), so their
// views load on demand. The service worker precaches every chunk, so the first
// offline visit still renders (#128).
const features: StudyFeature[] = [
  ...eagerFeatures,
  { ...storyMeta, View: lazyView(() => import('./features/story')) },
  { ...signsMeta, View: lazyView(() => import('./features/signs')) },
  { ...arcadeMeta, View: lazyView(() => import('./arcade/Arcade')) },
]

export function App() {
  const { progress, problem, refresh, update, durability, meta, damaged, recordBackup, dismissBackupReminder } = useProgress()
  const [playing, setPlaying] = useState<string | null>(null)
  const [startChanged, setStartChanged] = useState(false)
  const [finished, setFinished] = useState('')
  const route = useRoute(() => {
    setPlaying(null)
    setFinished('')
    setStartChanged(false)
  })
  const screen = route.screen

  useEffect(watchSound, [])
  useEffect(() => { setAudioMenu(screen === 'today' && playing === null && !finished && !startChanged) }, [screen, playing, finished, startChanged])

  function focusMain() {
    requestAnimationFrame(() => {
      const main = document.getElementById('main-content')
      if (!main?.contains(document.activeElement)) main?.focus({ preventScroll: true })
      window.scrollTo(0, 0)
    })
  }

  function start(run: StudyRun) {
    if (progress?.run && canResume(progress.run) && !confirm('Start a different activity? Your completed answers will be kept, and the paused activity will be replaced.')) return
    const expectedId = progress?.run?.id
    let started = false
    void update(previous => {
      // Check inside the transaction: another tab may have changed the activity
      // before its broadcast arrived, or while the replacement dialog was open.
      if (previous.run?.id !== expectedId) return previous
      started = true
      return { ...previous, run }
    }).then(() => {
      setStartChanged(!started)
      if (started) {
        setFinished('')
        setPlaying(run.id)
      }
      focusMain()
    }).catch(() => undefined)
  }

  const name = screens.find(([id]) => id === screen)?.[1]
  const available = features.filter(feature => feature.section === screen)
  const selected = route.feature ? available.find(feature => feature.id === route.feature) : undefined
  const single = available.length === 1 && !available[0].description ? available[0] : undefined
  const destination = selected ?? single
  const displayedRun = progress?.run?.id === playing ? progress.run : undefined
  const interrupted = playing !== null && !displayedRun
  const sessionUpdate: Update = async apply => {
    let changed = false
    await update(previous => {
      if (!displayedRun || previous.run?.id !== displayedRun.id || previous.run.cursor !== displayedRun.cursor) return previous
      const next = apply(previous)
      changed = next !== previous
      return next
    })
    // A rejected stale action must not invoke the session's success callback.
    if (!changed) throw new Error('This activity changed in another tab.')
  }
  const ActiveSession = displayedRun?.mode === 'exam' ? ExamRunView : SessionView
  const finishedExam = progress?.completed.find(completion => completion.id === finished && completion.mode === 'exam')
  const leave = () => { location.hash = formatRoute({ screen }); focusMain() }
  // A results recommendation must open even when it points at the section that
  // was just tested, where assigning the same hash fires no hashchange.
  const openSection = (sectionId: string) => { setFinished(''); location.hash = formatRoute({ screen: 'test', examSection: sectionId }); focusMain() }
  const resumeRun = () => { if (progress?.run) { setPlaying(progress.run.id) } focusMain() }
  const tools: Tools | undefined = progress ? { progress, update, start, leave, resume: resumeRun, backup: { durability, meta, damaged, recordBackup, dismissBackupReminder } } : undefined

  /** The screen content, one early return per state (#129). */
  function renderContent() {
    if (!progress) return screen === 'settings' ? null : <h1>Road Ready SD</h1>
    if (interrupted || startChanged) return <section className="panel stack" role="status">
      <h1>Activity changed in another tab</h1>
      <p>{interrupted && progress.completed.some(entry => entry.id === playing)
        ? 'This activity was finished in another tab.'
        : interrupted ? 'Another tab replaced or removed this activity.' : 'Another tab changed the activity before your new activity could start.'} Your earlier scored answers are still saved.</p>
      <p>Return to Today to choose what to study next.</p>
      <button className="action" onClick={() => { setPlaying(null); setStartChanged(false); setFinished(''); location.hash = 'today'; focusMain() }}>Back to Today</button>
    </section>
    if (displayedRun) return <FigureGate><ActiveSession key={displayedRun.id + '/' + displayedRun.cursor} run={displayedRun} update={sessionUpdate}
      close={() => { setPlaying(null); focusMain() }}
      finished={(resultId?: string) => {
        setPlaying(null)
        if (displayedRun.mode === 'exam') setFinished(resultId ?? displayedRun.id)
        else setFinished(displayedRun.title)
        focusMain()
      }} /></FigureGate>
    if (finishedExam) return <ExamResults progress={progress} completion={finishedExam} start={start} open={openSection}
      back={() => { setFinished(''); location.hash = 'test'; focusMain() }} />
    if (finished) return <section className="hero"><p className="eyebrow">SESSION COMPLETE</p><h1>Nice work!</h1><p>{finished} is saved to your progress.</p><button className="action" onClick={() => { setFinished(''); location.hash = 'today'; focusMain() }}>Back to Today</button></section>
    if (screen === 'today') return <Today progress={progress} start={start} resume={resumeRun} backup={{
      durability, lastBackupAt: meta.lastBackupAt, reminderDismissedAt: meta.reminderDismissedAt,
      dismiss: () => void dismissBackupReminder(),
    }} />
    if (screen === 'learn') {
      if (route.manual) return <ManualReader progress={progress} resume={resumeRun} />
      if (route.knowledgeCheck) return <KnowledgeCheck />
      return <Learn progress={progress} start={start} chapterId={route.chapterId ?? ''} />
    }
    if (destination && tools) return <destination.View {...tools} />
    if (screen === 'practice') return <section className="stack">
      <header><h1>{name}</h1><p className="muted">Pick an activity to work on your road skills.</p></header>
      {practiceGroups.map(group => {
        const members = group.members.flatMap(id => available.filter(feature => feature.id === id))
        if (!members.length) return null
        return <section className="practice-group" key={group.id} aria-labelledby={'practice-group-' + group.id}>
          <h2 id={'practice-group-' + group.id}>{group.title}</h2>
          <ul className="practice-rows">{members.map(feature => <li key={feature.id}>
            <a className={'panel practice-row' + (feature.art ? ' has-art' : '')} href={'#' + screen + '/' + feature.id}>
              {feature.art ? <img className="practice-row-art" src={feature.art} alt="" draggable={false} /> : feature.symbol && <span className="activity-icon" aria-hidden="true">{feature.symbol}</span>}
              <span className="practice-row-copy"><strong>{feature.title}</strong><span className="muted">{feature.description}</span></span>
              <span className="activity-open" aria-hidden="true">Open</span>
            </a>
          </li>)}</ul>
        </section>
      })}
    </section>
    return <section className="stack"><header><h1>{name}</h1>{available.length > 0 && <p className="muted">Pick an activity to work on your road skills.</p>}</header>
      <div className="activity-grid">{available.map(feature => <a className="panel activity-link" key={feature.id} href={'#' + screen + '/' + feature.id}>
        {feature.symbol && <span className="activity-icon" aria-hidden="true">{feature.symbol}</span>}<h2>{feature.title}</h2><p>{feature.description}</p><span className="activity-open">Open activity</span>
      </a>)}</div>
    </section>
  }

  const browsing = playing !== null || !!selected || route.manual === true || route.knowledgeCheck === true || route.examSection !== undefined
  return <Shell screen={screen}>
    <ErrorBoundary resetKey={formatRoute(route)} fallback={reset => <section className="panel stack" role="alert">
      <h1>This screen couldn't load</h1>
      <p>Something went wrong while drawing this screen. Your saved progress is safe.</p>
      <button className="action" onClick={() => { location.hash = 'today'; reset() }}>Back to Today</button>
      <button className="action secondary" onClick={reset}>Try again</button>
    </section>}>
    <div className="stack">
    {screen === 'settings' && <h1 className="settings-heading">Settings</h1>}
    <OfflineStatus busy={browsing} settings={screen === 'settings'} />
    {problem && <div className="notice" role="alert">{problem} <button className="action secondary" onClick={refresh}>Retry</button></div>}
    <Suspense fallback={<section className="panel stack"><p className="muted">Loading activity…</p></section>}>
      {renderContent()}
    </Suspense>
    {screen === 'settings' && <><AboutBuild /><SoundSettings /></>}
    {screen === 'settings' && progress && <ProfileSettings profile={progress.profile} update={update} />}
    </div>
    </ErrorBoundary>
  </Shell>
}
