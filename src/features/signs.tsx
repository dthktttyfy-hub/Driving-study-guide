import { useState } from 'react'
import { conceptsById } from '../curriculum'
import { figuresFor } from '../curriculum/figure-catalog'
import { signsMeta } from './signs.meta'
import { Challenge } from '../study/Challenges'
import type { Scene } from '../study/Challenges'
import { FigureGate, ManualFigure } from '../study/ManualFigure'
import { Matching } from '../study/Matching'
import type { StudyFeature, Tools } from '../study/types'
import { signs } from '../study/sign-meanings'
import './signs.css'

/** Every sign the manual prints, in printed order: the seven original signs
 * first, then the warning and regulatory signs added from the sign charts. */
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
