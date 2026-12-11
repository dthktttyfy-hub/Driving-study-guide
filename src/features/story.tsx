import { useEffect, useRef, useState } from 'react'
import { formatRoute, parseRoute } from '../routing'
import { preloadManualContent } from '../curriculum/manual-preload'
import { playCue } from '../audio/player'
import type { Cue } from '../audio/sound-design'
import { LearnerBadge } from '../profile/LearnerProfile'
import { AnswerCorrection, AnswerOutcome } from '../study/AnswerFeedback'
import { answerHighlight } from '../study/answer-feedback'
import { ManualSource } from '../study/ManualSource'
import { shuffled } from '../study/shuffle'
import { conceptsById } from '../curriculum'
import { assistedSkills, beginChapter, continueStory, readCollection, saveStoryChoice, trySkill, useSkill } from '../story/campaign'
import { chapters, nextChapter } from '../story/chapters'
import type { ChapterId } from '../story/campaign'
import { collectionItems, collectionState, itemArtKey, notebookClues } from '../story/collection'
import type { CollectionItem } from '../story/collection'
import { routeMap } from '../story/map'
import type { LandmarkKey, RouteAction } from '../story/map'
import { skills, skillStates, supportsSkill } from '../story/skills'
import type { SkillDefinition, SkillId } from '../story/skills'
import { BadlandsLandmark, LibraryLandmark, PrairieLandmark, RouteMarkerIcon, StoryMapArt } from '../story/StoryArt'
import type { Progress } from '../state/model'
import type { StudyFeature, Tools } from '../study/types'
import { FieldKit } from './FieldKit'
import { NotebookArt, PatchArt } from './KitArt'
import { storyMeta } from './story.meta'
import { StoryArt } from './StoryArt'
import './story.css'
import '../story/story.css'

const mapHash = formatRoute({ screen: 'practice', feature: 'story' })
const tripHash = formatRoute({ screen: 'practice', feature: 'story', trip: true })
const onTripRoute = () => parseRoute(location.hash).trip === true
const skillTitles = new Map(skills.map(skill => [skill.id, skill.title]))

function actionLabel(action: Exclude<RouteAction, null>) {
  return action === 'resume' ? 'Resume trip' : action === 'replay' ? 'Replay trip' : 'Start trip'
}

function destinationLabel(action: Exclude<RouteAction, null>, place: string) {
  return action === 'resume' ? `Resume ${place} trip` : action === 'replay' ? `Replay ${place} trip` : `Start ${place} trip`
}

function assistedLabel(ids: SkillId[]) {
  return ids.map(id => skillTitles.get(id) ?? id).join(', ')
}

function Landmark({ landmark }: { landmark: LandmarkKey }) {
  return landmark === 'library' ? <LibraryLandmark /> : landmark === 'highway' ? <PrairieLandmark /> : <BadlandsLandmark />
}

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(() => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(query.matches)
    query.addEventListener('change', sync)
    return () => query.removeEventListener('change', sync)
  }, [])
  return reduced
}

/** Reveal a scan cue sequence one step at a time, or all at once for reduced motion. */
function useScanReveal(active: boolean, reduced: boolean, cues = 3) {
  const [revealed, setRevealed] = useState(0)
  useEffect(() => {
    if (!active) { setRevealed(0); return }
    if (reduced) { setRevealed(cues); return }
    setRevealed(1)
    const timer = setInterval(() => setRevealed(current => {
      if (current >= cues) { clearInterval(timer); return cues }
      return current + 1
    }), 1100)
    return () => clearInterval(timer)
  }, [active, reduced, cues])
  return revealed
}

function ScanAnnouncement({ choices, revealed, reduced }: { choices: readonly string[]; revealed: number; reduced: boolean }) {
  return <p className="story-sr-only" role="status">
    {revealed === 0 ? '' : reduced ? `Hazard scan cues: ${choices.join('; ')}`
      : `Hazard scan cue ${revealed} of ${choices.length}: ${choices[revealed - 1]}`}
  </p>
}

function SkillTrial({ skill, onClose }: { skill: SkillDefinition; onClose: () => void }) {
  const [run, setRun] = useState(skill.id === 'replay-coach')
  const reduced = usePrefersReducedMotion()
  const revealed = useScanReveal(skill.id === 'hazard-scan' && run, reduced)
  const scene = skill.id === 'hazard-scan' ? chapters[0].scenes[0] : chapters[0].scenes[1]
  return <section className="panel stack story-trial" aria-labelledby={'story-trial-' + skill.id}>
    <div>
      <p className="eyebrow">DRIVER SKILL</p>
      <h3 id={'story-trial-' + skill.id}>{skill.title} trial</h3>
      <p className="muted">{skill.ability}</p>
    </div>
    {skill.id === 'hazard-scan' ? <>
      <StoryArt scene={scene} answer={null} choose={() => undefined} disabled scan={run ? { revealed } : undefined} />
      <ScanAnnouncement choices={scene.choices} revealed={run ? revealed : 0} reduced={reduced} />
      <button className="action secondary" disabled={run} onClick={() => setRun(true)}>{run ? 'Cues revealed' : 'Run the scan'}</button>
    </> : <div className="story-compare-paths" aria-label="Replay Coach trial comparison">
      <article data-path="chosen"><h4>Example choice: {scene.choices[1]}</h4><p>{scene.outcomes[1]}</p></article>
      <article data-path="safest"><h4>Safest path: {scene.choices[0]}</h4><p>{scene.outcomes[0]}</p></article>
    </div>}
    <button className="action" onClick={onClose}>Done</button>
  </section>
}

function Story({ progress, update, leave }: Tools) {
  const [saving, setSaving] = useState(false)
  const [tripRoute, setTripRoute] = useState(onTripRoute)
  const [scanning, setScanning] = useState(false)
  const [comparison, setComparison] = useState(false)
  const [trial, setTrial] = useState<SkillId | null>(null)
  const [reveal, setReveal] = useState<CollectionItem | null>(null)
  const [notebookOpen, setNotebookOpen] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const feedback = useRef<HTMLDivElement>(null)
  const reducedMotion = usePrefersReducedMotion()
  const checkpoint = progress.campaign?.checkpoint
  const chapter = chapters.find(entry => entry.id === checkpoint?.chapterId)
  const sceneIndex = chapter?.scenes.findIndex(scene => scene.id === checkpoint?.decisionId) ?? -1
  const scene = chapter && sceneIndex >= 0 ? chapter.scenes[sceneIndex] : undefined
  const concept = scene && conceptsById.get(scene.conceptId)
  const tripActive = tripRoute && checkpoint != null && concept != null
  const route = routeMap(progress.campaign)
  const destination = route.destination
  const destinationAction = destination?.action ?? null
  const skillState = skillStates(progress)
  const skillById = new Map(skillState.map(entry => [entry.skill.id, entry]))
  const tried = new Set(readCollection(progress.campaign).tried)
  const trialSkill = trial ? skills.find(skill => skill.id === trial) : undefined
  const scanReveal = useScanReveal(scanning && checkpoint?.lastChoice === null, reducedMotion)
  const notebookEarned = collectionState(progress.campaign).items.some(item => item.id === 'observation-notebook' && item.earned)
  const clues = notebookClues(progress.campaign)

  useEffect(() => {
    preloadManualContent()
    const sync = () => setTripRoute(onTripRoute())
    window.addEventListener('hashchange', sync)
    return () => window.removeEventListener('hashchange', sync)
  }, [])

  useEffect(() => {
    if (tripRoute && !tripActive && !reveal) { location.replace(mapHash); return }
    if (tripActive && checkpoint?.lastChoice != null) feedback.current?.focus()
    else heading.current?.focus()
  }, [tripRoute, tripActive, checkpoint?.stage, checkpoint?.lastChoice, scene?.id, reveal])

  useEffect(() => { setScanning(false); setNotebookOpen(false) }, [checkpoint?.decisionId])
  useEffect(() => { if (checkpoint?.lastChoice != null) setScanning(false) }, [checkpoint?.lastChoice])
  useEffect(() => { setComparison(false) }, [checkpoint?.decisionId, checkpoint?.lastChoice])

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

  async function activateScan() {
    if (!checkpoint) return
    setScanning(true)
    // eslint-disable-next-line react-hooks/rules-of-hooks -- useSkill is a pure campaign reducer, not a React hook.
    await save(current => useSkill(current, checkpoint.token, 'hazard-scan'))
  }

  async function activateCoach() {
    if (!checkpoint) return
    setComparison(true)
    // eslint-disable-next-line react-hooks/rules-of-hooks -- useSkill is a pure campaign reducer, not a React hook.
    await save(current => useSkill(current, checkpoint.token, 'replay-coach'))
  }

  function openTrial(skillId: SkillId) {
    setTrial(skillId)
    void save(current => trySkill(current, skillId))
  }

  async function completeTrip() {
    if (!chapter?.reward || !checkpoint) return
    const alreadyOwned = progress.campaign?.completed.includes(chapter.id) ?? false
    const item = collectionItems().find(entry => entry.chapterId === chapter.id)
    const changed = await save(current => continueStory(current, checkpoint.token, crypto.randomUUID()), 'reward')
    if (changed && !alreadyOwned && item) setReveal(item)
  }

  if (tripActive && checkpoint.stage === 'debrief' && chapter?.reward) {
    const destination = nextChapter(chapter.id)
    const rewardItem = collectionItems().find(entry => entry.chapterId === chapter.id)
    const rewardArt = rewardItem ? itemArtKey(rewardItem) : 'patch-library'
    const isTool = chapter.reward.kind === 'tool'
    return <section className="panel stack story-debrief">
      <LearnerBadge profile={progress.profile} />
      <div>
        <p className="eyebrow">{chapter.title} · Route debrief</p>
        <h1 ref={heading} tabIndex={-1}>{chapter.debrief.title}</h1>
        <p>{chapter.debrief.summary}</p>
        <blockquote className="story-passenger-line">{chapter.debrief.passengerLine}</blockquote>
      </div>
      <section className="story-patch" aria-label="Route reward">
        {rewardArt === 'notebook' ? <NotebookArt /> : <PatchArt variant={rewardArt === 'patch-badlands' ? 'badlands' : 'library'} />}
        <div>
          <p className="eyebrow">{isTool ? 'FIELD TOOL' : 'ROUTE PATCH'}</p>
          <h2>{chapter.reward.title}</h2>
          <p className="muted">{chapter.reward.description}</p>
        </div>
      </section>
      <section className="stack" aria-labelledby="story-clue-recap">
        <h2 id="story-clue-recap">Clue recap</h2>
        <ul className="story-recap">
          {chapter.scenes.map(entry => {
            const entryConcept = conceptsById.get(entry.conceptId)!
            const entryAssists = assistedSkills(progress.campaign, entry.id)
            return <li key={entry.id}>
              <h3>{entry.location.name}</h3>
              <p className="muted">You spotted: {entry.choices[0]}</p>
              {entryAssists.length > 0 && <p className="story-assist">Assisted · {assistedLabel(entryAssists)}</p>}
              <p><strong>The clue:</strong> {entry.clue}</p>
              <ManualSource concept={entryConcept} />
            </li>
          })}
        </ul>
      </section>
      {destination && <section className="panel story-next" aria-label="Next destination">
        <h2>Next destination</h2>
        <h3>{destination.title}</h3>
        <p>{destination.summary} {isTool ? 'Add the notebook to open it.' : 'Add the route patch to open it.'}</p>
      </section>}
      <button className="action" disabled={saving} onClick={() => void completeTrip()}>{isTool ? 'Add to field kit' : 'Add route patch'}</button>
      <div className="story-trip-actions">
        <button className="action secondary" onClick={openMap}>View route map</button>
        <button className="action secondary" onClick={leave}>Back to Practice</button>
      </div>
    </section>
  }

  if (reveal) {
    const artKey = itemArtKey(reveal)
    return <section className="panel stack story-reveal">
      <LearnerBadge profile={progress.profile} />
      <div>
        <p className="eyebrow">ROUTE REWARD</p>
        <h1 ref={heading} tabIndex={-1}>{reveal.title}</h1>
        <p className="muted">{reveal.source}</p>
      </div>
      <div className="story-reveal-art" data-motion={reducedMotion ? 'instant' : 'full'}>
        {artKey === 'notebook' ? <NotebookArt /> : <PatchArt variant={artKey === 'patch-badlands' ? 'badlands' : 'library'} />}
      </div>
      <p>{reveal.description}</p>
      <p className="source">{reveal.effect}</p>
      <div className="story-trip-actions">
        <button className="action" onClick={() => setReveal(null)}>Skip reveal</button>
        <button className="action secondary" onClick={() => { setReveal(null); location.hash = mapHash }}>View field kit</button>
      </div>
    </section>
  }

  if (tripActive && chapter && scene && concept) {
    const choice = checkpoint.lastChoice
    const order = scene.interaction === 'predict' ? shuffled([0, 1, 2], scene.id) : [0, 1, 2]
    const canScan = choice === null && supportsSkill(scene, 'hazard-scan') && skillById.get('hazard-scan')?.earned
    const replayCoach = skillById.get('replay-coach')
    const sceneAssists = assistedSkills(progress.campaign, scene.id)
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
      {canScan || notebookEarned ? <div className="story-abilities">
        {canScan && <button className="action secondary" disabled={saving || scanning} onClick={() => void activateScan()}>
          {scanning ? 'Scanning…' : 'Hazard Scan'}{!tried.has('hazard-scan') && <span className="story-new">NEW</span>}
        </button>}
        {notebookEarned && <button className="action secondary" aria-expanded={notebookOpen} onClick={() => setNotebookOpen(open => !open)}>Open notebook</button>}
        {canScan && <span className="source">Reveals the observation cues one at a time.</span>}
      </div> : null}
      <StoryArt scene={scene} answer={choice} choose={selected => {
        if (choice !== null || saving) return
        void save(current => saveStoryChoice(current, checkpoint.token, selected, crypto.randomUUID()), selected === 0 ? 'correct' : 'incorrect')
      }} disabled={saving || choice !== null} scan={scanning && choice === null ? { revealed: scanReveal } : undefined} />
      {canScan && <ScanAnnouncement choices={scene.choices} revealed={scanning ? scanReveal : 0} reduced={reducedMotion} />}
      {notebookOpen && <section className="panel stack story-notebook" aria-label="Observation notebook">
        <h2>Observation notebook</h2>
        {clues.length === 0
          ? <p className="muted">No clues written down yet. They are added as you spot them on a trip.</p>
          : <ul className="story-notebook-clues">{clues.map(clue => <li key={clue.sceneId}>
            <h3>{clue.location}</h3><p>{clue.clue}</p>
          </li>)}</ul>}
      </section>}
      {scene.interaction === 'predict' && <div className="answers">{order.map(index =>
        <button key={index} className={'answer ' + answerHighlight(choice, index)} aria-pressed={choice === index} disabled={saving || choice !== null}
          onClick={() => void save(current => saveStoryChoice(current, checkpoint.token, index, crypto.randomUUID()), index === 0 ? 'correct' : 'incorrect')}>{scene.choices[index]}</button>
      )}</div>}
      {choice !== null && <div className={'feedback stack ' + (choice === 0 ? 'positive' : 'negative')} ref={feedback} tabIndex={-1} role="status" aria-live="polite">
        <div>
          <AnswerOutcome correct={choice === 0} />
          {choice !== 0 && <AnswerCorrection selected={scene.choices[choice]} correct={scene.choices[0]} />}
          {sceneAssists.length > 0 && <p className="story-assist">Assisted · {assistedLabel(sceneAssists)}</p>}
          <p className="story-consequence">{scene.outcomes[choice]}</p>
          <p className="story-clue"><strong>The clue:</strong> {scene.clue}</p>
          <p>{concept.lesson}</p>
          <ManualSource concept={concept} />
        </div>
        {replayCoach?.earned && !comparison && <button className="action secondary" disabled={saving} onClick={() => void activateCoach()}>
          Replay Coach{!tried.has('replay-coach') && <span className="story-new">NEW</span>}
        </button>}
        {comparison && <section className="story-compare" aria-label="Replay Coach comparison">
          <h3>Replay Coach</h3>
          <div className="story-compare-paths">
            <article data-path="chosen"><h4>Your path: {scene.choices[choice]}</h4><p>{scene.outcomes[choice]}</p></article>
            <article data-path="safest"><h4>Safest path: {scene.choices[0]}</h4><p>{scene.outcomes[0]}</p></article>
          </div>
        </section>}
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
    <div className="story-map-art" aria-hidden="true"><StoryMapArt stage={route.stage} /></div>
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
    <section className="stack" aria-labelledby="story-skills-heading">
      <h2 id="story-skills-heading">Driver skills</h2>
      <p className="muted">Abilities you earn as you level up and master their concepts. Use them on a trip for a hint; assisted decisions are marked and never change your study evidence.</p>
      <ul className="story-skills">
        {skillState.map(({ skill, earned, level, masteredCount, total, concepts }) => <li className="panel story-skill" key={skill.id} data-earned={earned}>
          <span className="story-skill-symbol" aria-hidden="true">{skill.symbol}</span>
          <div className="story-skill-copy">
            <h3>{skill.title}</h3>
            <p className="muted">{skill.ability}</p>
            {earned
              ? <p className="story-skill-state">{tried.has(skill.id) ? 'Earned · tried' : 'Earned · ready to try'}</p>
              : <p className="story-skill-progress">Level {skill.level} · you are level {level} · {masteredCount} of {total} concepts mastered</p>}
            <ul className="story-skill-concepts" aria-label={'Concepts for ' + skill.title}>
              {concepts.map(concept => <li key={concept.id} data-mastered={concept.mastered}>
                {conceptsById.get(concept.id)?.title ?? concept.id}{concept.mastered ? ' ✓' : ''}
              </li>)}
            </ul>
          </div>
          {earned && <button className="action secondary" disabled={saving} onClick={() => openTrial(skill.id)}>
            {tried.has(skill.id) ? 'Practice again' : 'Try it now'}
          </button>}
        </li>)}
      </ul>
      {trialSkill && <SkillTrial skill={trialSkill} onClose={() => setTrial(null)} />}
    </section>
    <FieldKit progress={progress} update={update} equip />
  </section>
}

export default { ...storyMeta, View: Story } satisfies StudyFeature
