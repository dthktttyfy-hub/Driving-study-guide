import { useState } from 'react'
import { conceptsById } from '../curriculum'
import { figuresFor } from '../curriculum/figure-catalog'
import { signsMeta } from './signs.meta'
import { Challenge } from '../study/Challenges'
import type { Scene } from '../study/Challenges'
import { FigureGate, ManualFigure } from '../study/ManualFigure'
import { Matching } from '../study/Matching'
import type { StudyFeature, Tools } from '../study/types'
import './signs.css'

/** Every sign the manual prints, in printed order: the seven original signs
 * first, then the warning and regulatory signs added from the sign charts. */
const signs = [
  { id: 'stop-sign', meaning: 'Make a complete stop' },
  { id: 'yield-sign', meaning: 'Let conflicting traffic go first' },
  { id: 'warn-sign', meaning: 'Crossroad ahead' },
  { id: 'rr-sign', meaning: 'Railroad crossing ahead' },
  { id: 'slow-triangle', meaning: 'Vehicle traveling below 25 mph' },
  { id: 'divided-highway-begins', meaning: 'A divided highway begins' },
  { id: 'sharp-curve-sign', meaning: 'A sharp curve' },
  { id: 'side-road-sign', meaning: 'A side road enters from the right' },
  { id: 't-intersection-sign', meaning: 'The road ends at another road' },
  { id: 'y-intersection-sign', meaning: 'The road splits ahead' },
  { id: 'curvy-road-sign', meaning: 'A series of curves' },
  { id: 'right-curve-sign', meaning: 'A curve to the right' },
  { id: 'divided-highway-ends', meaning: 'The divided highway ends' },
  { id: 'lane-ends-sign', meaning: 'The right lane ends ahead' },
  { id: 'merging-traffic-sign', meaning: 'Traffic merges into your lane' },
  { id: 'added-lane-sign', meaning: 'A new lane joins from the left without a merge' },
  { id: 'signal-ahead-sign', meaning: 'A traffic signal controls the intersection' },
  { id: 'stop-ahead-sign', meaning: 'A stop sign is ahead' },
  { id: 'school-crossing-sign', meaning: 'Children may be crossing' },
  { id: 'pedestrian-crossing-sign', meaning: 'Pedestrians may cross here' },
  { id: 'share-road-bicycles-sign', meaning: 'Bicycles use this road' },
  { id: 'bicycle-crossing-sign', meaning: 'Bicycles cross the road here' },
  { id: 'slippery-when-wet-sign', meaning: 'The road is slippery when wet' },
  { id: 'steep-hill-sign', meaning: 'A steep hill ahead' },
  { id: 'roundabout-ahead-sign', meaning: 'A roundabout is ahead' },
  { id: 'low-clearance-sign', meaning: 'The clearance height of the structure' },
  { id: 'advisory-speed-plate', meaning: 'A recommended speed for the hazard' },
  { id: 'crossbuck-sign', meaning: 'The place where the tracks cross' },
  { id: 'rail-emergency-sign', meaning: 'Report an emergency at the crossing' },
  { id: 'road-closed-sign', meaning: 'The road is closed' },
  { id: 'rail-crossing-tracks', meaning: 'How many tracks there are' },
  { id: 'active-crossing-lights', meaning: 'A train is coming' },
  { id: 'no-right-turn-sign', meaning: 'No right turn' },
  { id: 'no-u-turn-sign', meaning: 'No U-turn' },
  { id: 'straight-only-sign', meaning: 'Continue straight' },
  { id: 'left-turn-only-sign', meaning: 'Turn left' },
  { id: 'straight-or-right-sign', meaning: 'Go straight or turn right' },
  { id: 'no-parking-sign', meaning: 'No parking' },
  { id: 'do-not-enter-sign', meaning: 'Do not enter this road' },
  { id: 'fines-double-sign', meaning: 'Speeding fines are doubled in a work zone' },
  { id: 'left-turn-yield-sign', meaning: 'Yield before turning left on green' },
  { id: 'speed-limit-signs', meaning: 'A maximum and a minimum speed' },
  { id: 'do-not-pass-sign', meaning: 'Passing is prohibited' },
  { id: 'no-passing-pennant', meaning: 'A no-passing zone begins' },
  { id: 'one-way', meaning: 'Travel only in the direction shown' },
  { id: 'regulatory-signs', meaning: 'A rule you must obey' },
  { id: 'center-lane-only-sign', meaning: 'Left turns from either direction' },
] as const

function SignArt({ id }: { id: string }) {
  const concept = conceptsById.get(id)
  const figure = concept ? figuresFor(concept.id, null)[0] : undefined
  return figure ? <ManualFigure id={figure} className="sign-art" /> : null
}

const scenes: Scene[] = signs.map(sign => ({
  conceptId: sign.id,
  prompt: 'What is this sign telling you?',
  choices: [sign.meaning, conceptsById.get(sign.id)!.practice.options[1], conceptsById.get(sign.id)!.practice.options[2]],
  visual: () => <div className="sign-stage"><SignArt id={sign.id} /></div>,
}))

/** The match drill keeps a short, distinct set so the board stays readable. */
const originalSigns = signs.slice(0, 7)
const originalScenes = scenes.slice(0, originalSigns.length)
const expandedScenes = scenes.slice(originalSigns.length)
const expandedTitle = 'More road sign recognition'

function Signs(tools: Tools) {
  const [mode, setMode] = useState<'recognize' | 'expanded' | 'match'>()
  if (mode === 'recognize') return <Challenge title="Sign recognition" scenes={originalScenes} tools={tools} />
  if (mode === 'expanded') return <Challenge title={expandedTitle} scenes={expandedScenes} tools={tools} />
  if (mode === 'match') return <Matching title="Match the road signs" tools={tools} back={() => setMode(undefined)}
    pairs={originalSigns.map(sign => ({ id: sign.id, clue: <SignArt id={sign.id} />, match: sign.meaning }))} />
  return <section className="session stack">
    <button className="action secondary" onClick={tools.leave}>Back to Practice</button>
    <div><p className="eyebrow">VISUAL PRACTICE</p><h1>Road sign arcade</h1><p className="muted">Recognize each sign by shape and color, then match it with the action it calls for.</p></div>
    <div aria-hidden="true" className="sign-strip">{signs.slice(0, 3).map(sign => <SignArt key={sign.id} id={sign.id} />)}</div>
    <button className="action" onClick={() => setMode('recognize')}>{tools.progress.activities?.['challenge:Sign recognition'] && !tools.progress.completed.some(row => row.id === tools.progress.activities?.['challenge:Sign recognition'].id) ? 'Resume sign recognition' : 'Recognize signs'}</button>
    <button className="action secondary" onClick={() => setMode('expanded')}>{tools.progress.activities?.['challenge:' + expandedTitle] && !tools.progress.completed.some(row => row.id === tools.progress.activities?.['challenge:' + expandedTitle].id) ? 'Resume more road signs' : 'Recognize more road signs'}</button>
    <button className="action secondary" onClick={() => setMode('match')}>{tools.progress.activities?.['matching:Match the road signs'] && !tools.progress.completed.some(row => row.id === tools.progress.activities?.['matching:Match the road signs'].id) ? 'Resume sign matching' : 'Match signs'}</button>
  </section>
}

const View = (tools: Tools) => <FigureGate><Signs {...tools} /></FigureGate>

export default { ...signsMeta, View } satisfies StudyFeature
