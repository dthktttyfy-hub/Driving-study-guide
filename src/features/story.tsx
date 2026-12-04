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
import type { StoryChapter, StoryScene } from '../story/chapters'
import type { Progress } from '../state/model'
import type { StudyFeature, Tools } from '../study/types'
import { PatchArt, StoryArt } from './StoryArt'
import './story.css'

function Story({ progress, update, leave }: Tools) {
  const [saving, setSaving] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const feedback = useRef<HTMLDivElement>(null)
  const checkpoint = progress.campaign?.checkpoint
  const chapter = chapters.find(entry => entry.id === checkpoint?.chapterId)
  const sceneIndex = chapter?.scenes.findIndex(scene => scene.id === checkpoint?.decisionId) ?? -1
  const scene = chapter && sceneIndex >= 0 ? chapter.scenes[sceneIndex] : undefined
  const concept = scene && conceptsById.get(scene.conceptId)
  const { unlocked, rewards } = campaignStatus(progress.campaign)

  useEffect(() => {
    if (checkpoint?.stage === 'debrief') heading.current?.focus()
    else if (checkpoint?.lastChoice != null) feedback.current?.focus()
    else heading.current?.focus()
  }, [checkpoint?.chapterId, checkpoint?.stage, checkpoint?.lastChoice, checkpoint?.decisionId, scene?.id])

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

  if (checkpoint?.stage === 'debrief' && chapter?.reward) {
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
      <button className="action secondary" onClick={leave}>Back to Practice</button>
    </section>
  }

  if (checkpoint && chapter && scene && concept) {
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
      <button className="action secondary" onClick={leave}>Back to Practice</button>
    </section>
  }

  return <section className="stack">
    <header><h1 ref={heading} tabIndex={-1}>Story Mode</h1><p>Make driving decisions on short trips across South Dakota.</p></header>
    <LearnerBadge profile={progress.profile} />
    {chapters.map(entry => {
      const available = unlocked.some(chapter => chapter.id === entry.id)
      const complete = progress.campaign?.completed.includes(entry.id)
      return <section className="panel stack story-chapter" key={entry.id}>
        <div>
          <p className="eyebrow">{entry.duration}</p>
          <h2>{entry.title}</h2>
          <p>{entry.summary}</p>
        </div>
        {entry.scenes.length > 0 && <>
          <section className="story-dialogue" aria-label={'Passenger ' + entry.passenger.name}>
            <div className="story-dialogue-head">
              <span className="story-avatar" aria-hidden="true">N</span>
              <div><strong>{entry.passenger.name}</strong><span>{entry.passenger.role}</span></div>
            </div>
            <p>{entry.passenger.reason}</p>
          </section>
          <ul className="story-locations" aria-label="Route stops">
            {entry.scenes.map(scene => <li key={scene.id}>{scene.location.name}</li>)}
          </ul>
          {entry.reward && !complete && <p className="source">Reward preview: <strong>{entry.reward.title}</strong>. {entry.reward.description}</p>}
        </>}
        {available && entry.scenes.length > 0
          ? <button className="action" disabled={saving} onClick={() => void save(current => beginChapter(current, entry.id, crypto.randomUUID()), 'ignition')}>{complete ? 'Replay trip' : 'Start trip'}</button>
          : <p>{available ? 'Route unlocked. The trip is coming in a later chapter.' : 'Complete the library trip to unlock this route.'}</p>}
      </section>
    })}
    {rewards.length > 0 && <section className="panel"><h2>Earned rewards</h2><ul>{rewards.map(reward => <li key={reward.id}>{reward.title}</li>)}</ul></section>}
  </section>
}

export default { id: 'story', section: 'practice', title: 'Story Mode', description: 'Start a trip or pick up where you left off.', symbol: '◇', View: Story } satisfies StudyFeature
