import { useState } from 'react'
import { conceptsById } from '../curriculum'
import { Challenge } from '../study/Challenges'
import type { Scene } from '../study/Challenges'
import { Matching } from '../study/Matching'
import type { StudyFeature, Tools } from '../study/types'
import './signs.css'

const signs = [
  { id: 'stop-sign', shape: 'Red octagon with white STOP lettering', meaning: 'Make a complete stop' },
  { id: 'yield-sign', shape: 'Downward-pointing red-and-white triangle', meaning: 'Let conflicting traffic go first' },
  { id: 'warn-sign', shape: 'Yellow diamond with a black cross', meaning: 'Crossroad ahead' },
  { id: 'rr-sign', shape: 'Round yellow sign marked with an X and two Rs', meaning: 'Railroad crossing ahead' },
  { id: 'slow-triangle', shape: 'An orange triangle bordered in red on the back of a vehicle', meaning: 'Vehicle traveling below 25 mph' },
] as const

type Sign = typeof signs[number]

function SignArt({ sign }: { sign: Sign }) {
  return <svg className="sign-art" role="img" aria-label={sign.shape} viewBox="0 0 100 100">
    {sign.id === 'stop-sign' && <>
      <polygon points="32,5 68,5 95,32 95,68 68,95 32,95 5,68 5,32" fill="#ad1626" stroke="white" strokeWidth="3"/>
      <text x="50" y="58" textAnchor="middle" fill="white" fontSize="25" fontFamily="sans-serif" fontWeight="900">STOP</text>
    </>}
    {sign.id === 'yield-sign' && <>
      <polygon points="6,13 94,13 50,90" fill="#c12132" stroke="white" strokeWidth="2" strokeLinejoin="round"/>
      <polygon points="24,24 76,24 50,70" fill="white"/>
      <text x="50" y="37" textAnchor="middle" fill="#a11222" fontSize="9" fontFamily="sans-serif" fontWeight="900">YIELD</text>
    </>}
    {sign.id === 'warn-sign' && <>
      <path d="M50 4 96 50 50 96 4 50Z" fill="#ffce34" stroke="#211c15" strokeWidth="3"/>
      <path d="M20 50h60M50 20v60" stroke="#211c15" strokeWidth="10"/>
    </>}
    {sign.id === 'rr-sign' && <>
      <circle cx="50" cy="50" r="45" fill="#ffce34" stroke="#211c15" strokeWidth="3"/>
      <path d="m19 19 62 62m0-62L19 81" stroke="#211c15" strokeWidth="5"/>
      <g fill="#211c15" fontSize="20" fontFamily="sans-serif" fontWeight="900" textAnchor="middle"><text x="24" y="57">R</text><text x="76" y="57">R</text></g>
    </>}
    {sign.id === 'slow-triangle' && <>
      <polygon points="50,8 93,87 7,87" fill="#b62a31" stroke="#7d1d1f" strokeWidth="2" strokeLinejoin="round"/>
      <polygon points="50,28 76,76 24,76" fill="#f69735"/>
    </>}
  </svg>
}

const scenes: Scene[] = signs.map(sign => ({
  conceptId: sign.id,
  prompt: 'What is this sign telling you?',
  choices: [sign.meaning, conceptsById.get(sign.id)!.practice.options[1], conceptsById.get(sign.id)!.practice.options[2]],
  visual: () => <div className="sign-stage"><SignArt sign={sign} /></div>,
}))

function Signs(tools: Tools) {
  const [mode, setMode] = useState<'recognize' | 'match'>()
  if (mode === 'recognize') return <Challenge title="Sign recognition" scenes={scenes} tools={tools} />
  if (mode === 'match') return <Matching title="Match the road signs" tools={tools} back={() => setMode(undefined)}
    pairs={signs.map(sign => ({ id: sign.id, clue: <SignArt sign={sign} />, match: sign.meaning }))} />
  return <section className="session stack">
    <button className="action secondary" onClick={tools.leave}>Back to Practice</button>
    <div><p className="eyebrow">VISUAL PRACTICE</p><h1>Road sign arcade</h1><p className="muted">Recognize each sign by shape and color, then match it with the action it calls for.</p></div>
    <div aria-hidden="true" className="sign-strip">{signs.slice(0, 3).map(sign => <SignArt key={sign.id} sign={sign} />)}</div>
    <button className="action" onClick={() => setMode('recognize')}>{tools.progress.activities?.['challenge:Sign recognition'] && !tools.progress.completed.some(row => row.id === tools.progress.activities?.['challenge:Sign recognition'].id) ? 'Resume sign recognition' : 'Recognize signs'}</button>
    <button className="action secondary" onClick={() => setMode('match')}>{tools.progress.activities?.['matching:Match the road signs'] && !tools.progress.completed.some(row => row.id === tools.progress.activities?.['matching:Match the road signs'].id) ? 'Resume sign matching' : 'Match signs'}</button>
  </section>
}

export default { id: 'signs', section: 'practice', title: 'Road sign arcade', description: 'Read signs at a glance and match each one to its meaning.', symbol: '◆', View: Signs } satisfies StudyFeature
