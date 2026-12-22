import { Suspense, lazy } from 'react'
import { Challenge } from '../study/Challenges'
import type { Scene } from '../study/Challenges'
import type { StudyFeature, Tools } from '../study/types'
import approachArt from '../assets/intersection/prairie-approach.webp'
import { TurnScene } from '../study/TurnScene'
import { roundaboutScene, turnLeftScene } from '../study/scene-data'
import './intersections.css'

// The walkthrough board loads on demand; the service worker precaches its
// chunk and artwork, so it works offline (#128, #150, #151).
const IntersectionDemo = lazy(() => import('./IntersectionArt'))

const demo = (kind: 'roundabout' | 'crossroads') =>
  <Suspense fallback={<div className="demo-loading" role="status">Loading the walkthrough…</div>}><IntersectionDemo kind={kind} /></Suspense>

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
    ...turnLeftScene,
    visual: (_, a) => <TurnScene answered={a !== null} />,
  },
  {
    ...roundaboutScene,
    demo: demo('roundabout'),
  },
]

function Intersections(tools: Tools) {
  return <Challenge title="Intersection decisions" scenes={scenes} tools={tools} />
}
export default { id: 'intersections', section: 'practice', title: 'Intersection decisions', description: 'Decide who goes first, then watch how it plays out.', symbol: '✚', art: approachArt, View: Intersections } satisfies StudyFeature
