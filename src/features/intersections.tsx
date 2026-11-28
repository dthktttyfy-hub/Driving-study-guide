import { useLayoutEffect, useRef } from 'react'
import { Challenge } from '../study/Challenges'
import type { Scene } from '../study/Challenges'
import type { StudyFeature, Tools } from '../study/types'
import './intersections.css'

type Junction = 'stop' | 'turn' | 'round'

function RoadScene({ junction, answered }: { junction: Junction; answered: boolean }) {
  const label = junction === 'stop' ? 'Top-down four-way stop. Your lime car faces north. The violet car on your right faces west.' :
    junction === 'turn' ? 'Your lime car approaches headed north for a left turn. A violet car approaches straight from the opposite direction.' :
    'Your lime car waits at the bottom roundabout entry. A violet car is already circulating from your left.'
  const animateRoundabout = junction === 'round' && answered && !matchMedia('(prefers-reduced-motion: reduce)').matches
  const motion = useRef<SVGAnimationElement>(null)
  useLayoutEffect(() => {
    // The diagram's SVG timeline starts before the learner answers.
    // Begin relative to feedback, even after a long reading pause.
    if (animateRoundabout) motion.current?.beginElement()
  }, [animateRoundabout])
  return <svg className="junction" role="img" aria-label={label} data-play={answered} viewBox="0 0 400 222">
    <rect width="400" height="222" fill="#31454a"/>
    {junction === 'round' ?
      <><path d="M0 111h400M200 0v222" stroke="#252a3c" strokeWidth="56"/><circle cx="200" cy="111" r="68" fill="#252a3c"/><circle cx="200" cy="111" r="33" fill="#47695b"/><circle cx="200" cy="111" r="52" fill="none" stroke="#858297" strokeDasharray="6 8"/><path d="M196 185h28" stroke="#eee9ff" strokeWidth="3" strokeDasharray="3 4"/></> :
      <><path d="M0 111h400M200 0v222" stroke="#252a3c" strokeWidth="75"/><path d="M0 111h160m80 0h160M200 0v72m0 78v72" stroke="#ebc271" strokeWidth="2" strokeDasharray="8 5"/>
      <path d="M203 153h34m4-40v32" stroke="#eee9ff" strokeWidth="3"/></>}
    {junction === 'stop' && <g fill="#d24758" stroke="#ffddd9"><path d="M245 171h9l6 6v9l-6 6h-9l-6-6v-9z"/><path d="M260 79h9l6 6v9l-6 6h-9l-6-6v-9z"/></g>}
    {junction === 'turn' && <g><rect x="245" y="151" width="15" height="33" rx="4" fill="#121628"/><circle cx="252.5" cy="175" r="4" fill="#86ffcb"/></g>}
    <g transform={junction === 'round' ? 'translate(215 199)' : 'translate(220 184)'}>
      <rect x="-9" y="-16" width="18" height="32" rx="5" fill="#e5ff71"/><path d="M-6-7h12v7H-6zM-5-13h10" fill="#283024" stroke="#283024" strokeWidth="2"/>
    </g>
    <g transform={junction === 'stop' ? 'translate(295 95) rotate(180)' : junction === 'turn' ? 'translate(180 34) rotate(90)' : animateRoundabout ? undefined : 'translate(155 142) rotate(53)'}>
      {animateRoundabout && <animateMotion ref={motion} begin="indefinite" path="M155 142 A55 55 0 0 0 245 142" dur="1.5s" rotate="auto" fill="freeze" />}
      <g className={'junction-vehicle junction-' + junction}><rect x="-16" y="-9" width="32" height="18" rx="5" fill="#c69dff"/><path d="M4-6h7V6H4z" fill="#403467"/></g>
    </g>
  </svg>
}

const scenes: Scene[] = [
  { conceptId: 'equal-arrival', prompt: 'You both stop at the same time. Who goes first?', choices: ['The car on your right', 'Your car', 'The larger car'], visual: (_, a) => <RoadScene junction="stop" answered={a !== null} /> },
  { conceptId: 'turn-left', prompt: 'You want to turn left on steady green. What do you do?', choices: ['Let the oncoming car clear, then turn when safe', 'Turn in front of the oncoming car', 'Stop in the oncoming lane'], visual: (_, a) => <RoadScene junction="turn" answered={a !== null} /> },
  { conceptId: 'roundabout', prompt: 'When can your car enter the roundabout?', choices: ['After the circulating car passes and there is a safe gap', 'Immediately because the other car is on your left', 'When the other car stops to let you enter'], visual: (_, a) => <RoadScene junction="round" answered={a !== null} /> },
]

function Intersections(tools: Tools) {
  return <Challenge title="Intersection decisions" scenes={scenes} tools={tools} />
}
export default { id: 'intersections', section: 'practice', title: 'Intersection decisions', description: 'Decide who goes first and see the other vehicle’s path.', symbol: '✚', View: Intersections } satisfies StudyFeature
