import { useEffect, useRef, useState } from 'react'
import { playCue } from '../audio/player'
import type { Cue } from '../audio/sound-design'
import { LearnerBadge } from '../profile/LearnerProfile'
import { AnswerCorrection, AnswerOutcome } from '../study/AnswerFeedback'
import { answerHighlight } from '../study/answer-feedback'
import { ManualSource } from '../study/ManualSource'
import { shuffled } from '../study/shuffle'
import { conceptsById } from '../curriculum'
import { beginChapter, campaignStatus, continueStory, saveStoryChoice } from '../story/campaign'
import { chapters, nextChapter } from '../story/chapters'
import type { ChapterId } from '../story/campaign'
import { routeMap } from '../story/map'
import type { LandmarkKey, RouteAction } from '../story/map'
import { LibraryLandmark, PrairieLandmark, RouteMarkerIcon, StoryMapArt } from '../story/StoryArt'
import type { Progress } from '../state/model'
import type { StudyFeature, Tools } from '../study/types'
import { PatchArt, StoryArt } from './StoryArt'
import './story.css'
import '../story/story.css'

const mapHash = '#practice/story'
const tripHash = '#practice/story/trip'
const onTripRoute = () => location.hash === tripHash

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
  const [tripRoute, setTripRoute] = useState(onTripRoute)
  const heading = useRef<HTMLHeadingElement>(null)
  const feedback = useRef<HTMLDivElement>(null)
  const checkpoint = progress.campaign?.checkpoint
  const chapter = chapters.find(entry => entry.id === checkpoint?.chapterId)
  const sceneIndex = chapter?.scenes.findIndex(scene => scene.id === checkpoint?.decisionId) ?? -1
  const scene = chapter && sceneIndex >= 0 ? chapter.scenes[sceneIndex] : undefined
  const concept = scene && conceptsById.get(scene.conceptId)
  const tripActive = tripRoute && checkpoint != null && concept != null
  const route = routeMap(progress.campaign)
  const destination = route.destination
  const destinationAction = destination?.action ?? null
  const { rewards } = campaignStatus(progress.campaign)

  useEffect(() => {
    const sync = () => setTripRoute(onTripRoute())
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  useEffect(() => {
    if (tripRoute && !tripActive) { location.replace(mapHash); return }
    if (tripActive && checkpoint?.lastChoice != null) feedback.current?.focus()
    else heading.current?.focus()
  }, [tripRoute, tripActive, checkpoint?.stage, checkpoint?.lastChoice, scene?.id])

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
      return changed
    } catch { /* Storage shows the retry message. */ }
    finally { setSaving(false) }
  }

  function openMap() { location.hash = mapHash }

  async function choose(action: RouteAction, chapterId: ChapterId) {
    if (action === 'resume' || ((action === 'start' || action === 'replay') &&
      await save(current => beginChapter(current, chapterId, crypto.randomUUID()), 'ignition'))) location.hash = tripHash
  }

  if (tripActive && checkpoint.stage === 'debrief' && chapter?.reward) {
    const destination = nextChapter(chapter.id)
    return <section className="panel stack story-debrief">
      <LearnerBadge profile={progress.profile} />
      <div>
        <p className="eyebrow">{chapter.title} · Route debrief</p>
        <h1 ref={heading} tabIndex={-1}>{chapter.debrief.title}</h1>
        <p>{chapter.debrief.summary}</p>
        <blockquote className="story-passenger-line">{chapter.debrief.passengerLine}</blockquote>
      </div>
      <section className="story-patch" aria-label="Route patch">
        <PatchArt />
        <div>
          <p className="eyebrow">ROUTE PATCH</p>
          <h2>{chapter.reward.title}</h2>
          <p className="muted">{chapter.reward.description}</p>
        </div>
      </section>
      <section className="stack" aria-labelledby="story-clue-recap">
        <h2 id="story-clue-recap">Clue recap</h2>
        <ul className="story-recap">
          {chapter.scenes.map(entry => {
            const entryConcept = conceptsById.get(entry.conceptId)!
            return <li key={entry.id}>
              <h3>{entry.location.name}</h3>
              <p className="muted">You spotted: {entry.choices[0]}</p>
              <p><strong>The clue:</strong> {entry.clue}</p>
              <ManualSource concept={entryConcept} />
            </li>
          })}
        </ul>
      </section>
      {destination && <section className="panel story-next" aria-label="Next destination">
        <h2>Next destination</h2>
        <h3>{destination.title}</h3>
        <p>{destination.id === 'prairie-highway' ? 'Prairie highway opens when you add the route patch.' : destination.summary}</p>
      </section>}
      <button className="action" disabled={saving} onClick={() => void save(current => continueStory(current, checkpoint.token, crypto.randomUUID()), 'reward')}>Add route patch</button>
      <div className="story-trip-actions">
        <button className="action secondary" onClick={openMap}>View route map</button>
        <button className="action secondary" onClick={leave}>Back to Practice</button>
      </div>
    </section>
  }

  if (tripActive && chapter && scene && concept) {
    const choice = checkpoint.lastChoice
    const order = scene.interaction === 'predict' ? shuffled([0, 1, 2], scene.id) : [0, 1, 2]
    return <section className="panel stack story-scene-panel">
      <LearnerBadge profile={progress.profile} />
      <div className="story-scene-head">
        <p className="eyebrow">{chapter.title} · Stop {sceneIndex + 1} of {chapter.scenes.length}</p>
        <p className="source">{scene.location.name}</p>
      </div>
      <h1 ref={heading} tabIndex={-1}>{scene.prompt}</h1>
      <section className="story-dialogue" aria-label={'Passenger ' + chapter.passenger.name}>
        <div className="story-dialogue-head">
          <span className="story-avatar" aria-hidden="true">N</span>
          <div><strong>{chapter.passenger.name}</strong><span>{chapter.passenger.role}</span></div>
        </div>
        <p>{scene.passengerLine}</p>
      </section>
      <StoryArt scene={scene} answer={choice} choose={selected => {
        if (choice !== null || saving) return
        void save(current => saveStoryChoice(current, checkpoint.token, selected, crypto.randomUUID()), selected === 0 ? 'correct' : 'incorrect')
      }} disabled={saving || choice !== null} />
      {scene.interaction === 'predict' && <div className="answers">{order.map(index =>
        <button key={index} className={'answer ' + answerHighlight(choice, index)} aria-pressed={choice === index} disabled={saving || choice !== null}
          onClick={() => void save(current => saveStoryChoice(current, checkpoint.token, index, crypto.randomUUID()), index === 0 ? 'correct' : 'incorrect')}>{scene.choices[index]}</button>
      )}</div>}
      {choice !== null && <div className={'feedback stack ' + (choice === 0 ? 'positive' : 'negative')} ref={feedback} tabIndex={-1} role="status" aria-live="polite">
        <div>
          <AnswerOutcome correct={choice === 0} />
          {choice !== 0 && <AnswerCorrection selected={scene.choices[choice]} correct={scene.choices[0]} />}
          <p className="story-consequence">{scene.outcomes[choice]}</p>
          <p className="story-clue"><strong>The clue:</strong> {scene.clue}</p>
          <p>{concept.lesson}</p>
          <ManualSource concept={concept} />
        </div>
        <button className="action" disabled={saving} onClick={() => void save(current => continueStory(current, checkpoint.token, crypto.randomUUID()))}>
          {choice !== 0 ? 'Try again' : sceneIndex === chapter.scenes.length - 1 ? 'Finish trip' : 'Next decision'}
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
      <h1 ref={heading} tabIndex={-1}>The South Dakota route</h1>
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
        onClick={() => void choose(destinationAction, destination.stopId)}>{destinationLabel(destinationAction, destination.place)}</button>}
    </section>}
    <section className="stack" aria-labelledby="story-route-heading">
      <h2 id="story-route-heading">Route stops</h2>
      <ol className="story-route" aria-label="Story route">
        {route.stops.map((stop, index) => {
          const entry = chapters[index]
          return <li className="story-stop" key={stop.chapterId} data-status={stop.status} aria-current={stop.current ? 'step' : undefined}>
            <div className="story-stop-landmark" aria-hidden="true"><Landmark landmark={stop.landmark} /></div>
            <div className="story-stop-copy">
              <p className="eyebrow">STOP {stop.order}</p>
              <h3>{stop.name}</h3>
              <p className="muted">{stop.place} · {stop.blurb}</p>
              <p className="story-state" data-status={stop.status}>{stop.stateLabel}</p>
              {stop.unlockCondition && <p className="story-unlock">{stop.unlockCondition}</p>}
              {stop.playable && <>
                <p className="eyebrow">{entry.duration}</p>
                <p>{entry.summary}</p>
                <section className="story-dialogue" aria-label={'Passenger ' + entry.passenger.name}>
                  <div className="story-dialogue-head">
                    <span className="story-avatar" aria-hidden="true">N</span>
                    <div><strong>{entry.passenger.name}</strong><span>{entry.passenger.role}</span></div>
                  </div>
                  <p>{entry.passenger.reason}</p>
                </section>
                <ul className="story-locations" aria-label="Trip stops">
                  {entry.scenes.map(scene => <li key={scene.id}>{scene.location.name}</li>)}
                </ul>
                {entry.reward && stop.status !== 'completed' && <p className="source">Reward preview: <strong>{entry.reward.title}</strong>. {entry.reward.description}</p>}
              </>}
            </div>
            {stop.action && <div className="story-stop-action"><button className="action secondary" disabled={saving}
              onClick={() => void choose(stop.action, stop.chapterId)}>{actionLabel(stop.action)}</button></div>}
          </li>
        })}
      </ol>
    </section>
    {route.stops.some(stop => stop.status === 'available' && !stop.playable) && <p className="muted">Route unlocked. The prairie trip is coming in a later chapter.</p>}
    {rewards.length > 0 && <section className="panel"><h2>Earned rewards</h2><ul>{rewards.map(reward => <li key={reward.id}>{reward.title}</li>)}</ul></section>}
  </section>
}

export default { id: 'story', section: 'practice', title: 'Story Mode', description: 'Start a trip or pick up where you left off.', symbol: '◇', View: Story } satisfies StudyFeature