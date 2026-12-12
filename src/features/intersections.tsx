import { Suspense, lazy } from 'react'
import { Challenge } from '../study/Challenges'
import type { Scene } from '../study/Challenges'
import type { StudyFeature, Tools } from '../study/types'
import approachArt from '../assets/intersection/prairie-approach.webp'
import './intersections.css'

// The walkthrough board loads on demand; the service worker precaches its
// chunk and artwork, so it works offline (#128, #150, #151).
const IntersectionDemo = lazy(() => import('./IntersectionArt'))

const demo = (kind: 'roundabout' | 'crossroads') =>
  <Suspense fallback={<div className="demo-loading" role="status">Loading the walkthrough…</div>}><IntersectionDemo kind={kind} /></Suspense>

function TurnScene({ answered }: { answered: boolean }) {
  const label = 'Your lime car approaches headed north for a left turn. A violet car approaches straight from the opposite direction.'
  return <svg className="junction" role="img" aria-label={label} data-play={answered} viewBox="0 0 400 222">
    <rect width="400" height="222" fill="#31454a" />
    <path d="M0 111h400M200 0v222" stroke="#252a3c" strokeWidth="75" />
    <path d="M0 111h160m80 0h160M200 0v72m0 78v72" stroke="#ebc271" strokeWidth="2" strokeDasharray="8 5" />
    <path d="M203 153h34m4-40v32" stroke="#eee9ff" strokeWidth="3" />
    <g><rect x="245" y="151" width="15" height="33" rx="4" fill="#121628" /><circle cx="252.5" cy="175" r="4" fill="#86ffcb" /></g>
    <g transform="translate(220 184)">
      <rect x="-9" y="-16" width="18" height="32" rx="5" fill="#e5ff71" /><path d="M-6-7h12v7H-6zM-5-13h10" fill="#283024" stroke="#283024" strokeWidth="2" />
    </g>
    <g transform="translate(180 34) rotate(90)">
      <g className="junction-vehicle junction-turn"><rect x="-16" y="-9" width="32" height="18" rx="5" fill="#c69dff" /><path d="M4-6h7V6H4z" fill="#403467" /></g>
    </g>
  </svg>
}

const scenes: Scene[] = [
  {
    conceptId: 'equal-arrival',
    figure: 'equal-arrival',
    prompt: 'You and another car reach a four-way stop at the same time, and the other car is on your right. Which car moves first?',
    choices: [
      'The car on your right',
      'The car on the left',
      'The car that arrived first',
    ],
    demo: demo('crossroads'),
  },
  {
    conceptId: 'turn-left',
    prompt: 'You want to turn left on steady green. What do you do?',
    choices: ['Let the oncoming car clear, then turn when safe', 'Turn in front of the oncoming car', 'Stop in the oncoming lane'],
    visual: (_, a) => <TurnScene answered={a !== null} />,
  },
  {
    conceptId: 'roundabout',
    figure: 'roundabout',
    prompt: 'A car is already circulating as you wait at the roundabout entry. When may your car enter?',
    choices: ['After the circulating car passes and there is a safe gap', 'Immediately because the other car is on your left', 'When the other car stops to let you enter'],
    demo: demo('roundabout'),
  },
]

function Intersections(tools: Tools) {
  return <Challenge title="Intersection decisions" scenes={scenes} tools={tools} />
}
export default { id: 'intersections', section: 'practice', title: 'Intersection decisions', description: 'Decide who goes first, then watch how it plays out.', symbol: '✚', art: approachArt, View: Intersections } satisfies StudyFeature
