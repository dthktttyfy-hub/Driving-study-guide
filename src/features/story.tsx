import { ManualSource } from '../study/ManualSource'
import { useEffect, useRef, useState } from 'react'
import { playCue } from '../audio/player'
import type { Cue } from '../audio/sound-design'
import { LearnerBadge } from '../profile/LearnerProfile'
import { AnswerCorrection, AnswerOutcome } from '../study/AnswerFeedback'
import { answerHighlight } from '../study/answer-feedback'
import { conceptsById, displayOptions } from '../curriculum'
import { beginChapter, campaignStatus, chapters, continueStory, saveStoryChoice } from '../story/campaign'
import type { ChapterId } from '../story/campaign'
import { routeMap } from '../story/map'
import type { LandmarkKey, RouteAction } from '../story/map'
import { LibraryLandmark, PrairieLandmark, RouteMarkerIcon, StoryMapArt } from '../story/StoryArt'
import type { Progress } from '../state/model'
import type { StudyFeature, Tools } from '../study/types'
import '../story/story.css'

type StoryView = 'map' | 'trip'

function viewFromHash(): StoryView {
  return location.hash.split('/')[2] === 'trip' ? 'trip' : 'map'
}

function actionLabel(action: Exclude<RouteAction, null>) {
  return action === 'resume' ? 'Resume trip' : action === 'replay' ? 'Replay trip' : 'Start trip'
}

function destinationLabel(action: Exclude<RouteAction, null>, place: string) {
  return action === 'resume' ? `Resume ${place} trip` : action === 'replay' ? `Replay ${place} trip` : `Start ${place} trip`
}

function Landmark({ landmark }: { landmark: LandmarkKey }) {
  return landmark === 'library' ? <LibraryLandmark /> : <PrairieLandmark />
}

function Story({ progress, update, leave }: Tools) {
  const [saving, setSaving] = useState(false)
  const [view, setView] = useState<StoryView>(viewFromHash)
  const mapHeading = useRef<HTMLHeadingElement>(null)
  const tripHeading = useRef<HTMLHeadingElement>(null)
  const feedback = useRef<HTMLDivElement>(null)
  const checkpoint = progress.campaign?.checkpoint
  const next = chapters.find(chapter => chapter.id === checkpoint?.chapterId)
  const decisionIndex = next?.decisions.findIndex(decision => decision.id === checkpoint?.decisionId) ?? -1
  const decision = next?.decisions[decisionIndex]
  const concept = decision && conceptsById.get(decision.conceptId)
  const tripActive = view === 'trip' && Boolean(checkpoint && next && decision && concept)
  const route = routeMap(progress.campaign)
  const destination = route.destination
  const destinationAction = destination?.action ?? null
  const rewards = campaignStatus(progress.campaign).rewards

  useEffect(() => {
    function sync() { setView(viewFromHash()) }
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  useEffect(() => {
    if (tripActive) {
      if (checkpoint?.lastChoice != null) feedback.current?.focus()
      else tripHeading.current?.focus()
    } else if (view === 'trip') {
      // A checkpoint from another tab may have changed under us.
      setView('map')
    } else {
      mapHeading.current?.focus()
    }
  }, [view, tripActive, checkpoint?.chapterId, checkpoint?.lastChoice, decision?.id])

  async function save(apply: (current: Progress) => Progress, cue?: Cue) {
    setSaving(true)
    let changed = false
    try {
      await update(current => {
        const next = apply(current)
        changed = next !== current
        return next
      })
      if (changed && cue) playCue(cue)
    } catch { /* Storage shows the retry message. */ }
    finally { setSaving(false) }
  }

  function openTrip() {
    setView('trip')
    if (location.hash !== '#practice/story/trip') location.hash = '#practice/story/trip'
  }

  function openMap() {
    setView('map')
    if (location.hash !== '#practice/story') location.hash = '#practice/story'
  }

  async function begin(id: ChapterId) {
    await save(current => beginChapter(current, id, crypto.randomUUID()), 'ignition')
    openTrip()
  }

  function choose(action: RouteAction, chapterId: ChapterId) {
    if (action === 'resume') openTrip()
    else if (action === 'start' || action === 'replay') void begin(chapterId)
  }

  if (view === 'trip' && checkpoint && next && decision && concept) {
    const options = displayOptions(concept, 'practice', decision.id)
    const choice = checkpoint.lastChoice
    return <section className="panel stack story-trip">
      <LearnerBadge profile={progress.profile} />
      <p className="eyebrow">{next.title} · Decision {decisionIndex + 1} of {next.decisions.length}</p>
      <h1 ref={tripHeading} tabIndex={-1}>{concept.practice.prompt}</h1>
      <div className="answers">{options.map(option =>
        <button key={option.index} className={'answer ' + answerHighlight(choice, option.index)} aria-pressed={choice === option.index} disabled={saving || choice !== null}
          onClick={() => void save(current => saveStoryChoice(current, checkpoint.token, option.index, crypto.randomUUID()), option.index === 0 ? 'correct' : 'incorrect')}>{option.text}</button>
      )}</div>
      {choice !== null && <div className={'feedback stack ' + (choice === 0 ? 'positive' : 'negative')} ref={feedback} tabIndex={-1}>
        <div>
          <AnswerOutcome correct={choice === 0} />
          {choice !== 0 && <AnswerCorrection selected={concept.practice.options[choice]} correct={concept.practice.options[0]} />}
          <p>{concept.lesson}</p><ManualSource concept={concept} />
        </div>
        <button className="action" disabled={saving} onClick={() => void save(current => continueStory(current, checkpoint.token, crypto.randomUUID()), choice === 0 && decisionIndex + 1 === next.decisions.length && !progress.campaign?.completed.includes(next.id) ? 'reward' : undefined)}>
          {choice !== 0 ? 'Try again' : decisionIndex + 1 === next.decisions.length ? 'Finish trip' : 'Next decision'}
        </button>
      </div>}
      <div className="story-trip-actions">
        <button className="action secondary" onClick={openMap}>View route map</button>
        <button className="action secondary" onClick={leave}>Back to Practice</button>
      </div>
    </section>
  }

  return <section className="stack story-map-screen">
    <header>
      <p className="eyebrow">STORY MODE</p>
      <h1 ref={mapHeading} tabIndex={-1}>The South Dakota route</h1>
      <p className="muted">Make driving decisions on short trips across South Dakota. Your trip checkpoint is saved as you go.</p>
    </header>
    <LearnerBadge profile={progress.profile} />
    <div className="story-map-art" aria-hidden="true"><StoryMapArt /></div>
    {destination && <section className="panel story-destination" aria-labelledby="story-destination-heading">
      <div className="story-destination-head">
        <span className="story-destination-marker" aria-hidden="true"><RouteMarkerIcon /></span>
        <div><p className="eyebrow">YOUR DESTINATION</p><h2 id="story-destination-heading">{destination.label}</h2></div>
      </div>
      <p className="muted">{destination.detail}</p>
      {destinationAction && <button className="action" disabled={saving}
        onClick={() => choose(destinationAction, destination.stopId)}>{destinationLabel(destinationAction, destination.place)}</button>}
    </section>}
    <section className="stack" aria-labelledby="story-route-heading">
      <h2 id="story-route-heading">Route stops</h2>
      <ol className="story-route" aria-label="Story route">
        {route.stops.map(stop => <li className="story-stop" key={stop.chapterId} data-status={stop.status} aria-current={stop.current ? 'step' : undefined}>
          <div className="story-stop-landmark" aria-hidden="true"><Landmark landmark={stop.landmark} /></div>
          <div className="story-stop-copy">
            <p className="eyebrow">STOP {stop.order}</p>
            <h3>{stop.name}</h3>
            <p className="muted">{stop.place} · {stop.blurb}</p>
            <p className="story-state" data-status={stop.status}>{stop.stateLabel}</p>
            {stop.unlockCondition && <p className="story-unlock">{stop.unlockCondition}</p>}
          </div>
          {stop.action && <div className="story-stop-action"><button className="action secondary" disabled={saving}
            onClick={() => choose(stop.action, stop.chapterId)}>{actionLabel(stop.action)}</button></div>}
        </li>)}
      </ol>
    </section>
    {route.stops.some(stop => stop.status === 'available' && !stop.playable) && <p className="muted">The prairie trip is coming in a later chapter. You can replay the library trip now.</p>}
    {rewards.length > 0 && <section className="panel"><h2>Earned rewards</h2><ul>{rewards.map(reward => <li key={reward.id}>{reward.title}</li>)}</ul></section>}
  </section>
}

export default { id: 'story', section: 'practice', title: 'Story Mode', description: 'Start a trip or pick up where you left off.', symbol: '◇', View: Story } satisfies StudyFeature
