import { Challenge } from '../study/Challenges'
import type { Scene } from '../study/Challenges'
import type { StudyFeature, Tools } from '../study/types'
import './hazards.css'

type Hazard = 'crosswalk' | 'water' | 'bus'

function HazardArt({ kind, choose, answered }: { kind: Hazard; choose: (index: number) => void; answered: boolean }) {
  const hotspots = kind === 'crosswalk' ? [['Person stepping into crosswalk', 64, 60], ['Parked empty car', 84, 54], ['Tree away from road', 14, 27]] :
    kind === 'water' ? [['Standing water across your lane', 57, 71], ['Dry shoulder', 88, 75], ['Clear section of opposing lane', 31, 56]] :
    [['School bus with red lights and stop arm', 59, 40], ['Fence beside the road', 14, 51], ['Empty shoulder', 88, 74]]
  return <div className="hazard-stage">
    <svg viewBox="0 0 400 220" aria-hidden="true">
      <rect width="400" height="220" fill="#546d8c" />
      <path d="M0 98 74 75l73 25 52-33 65 25 54-20 82 20v128H0Z" fill="#54775f"/>
      <path d="M156 85h88l112 135H39Z" fill="#2b2c40"/>
      <path d="M200 90v130" stroke="#f5bc69" strokeDasharray="10 8" strokeWidth="2"/>
      {kind === 'crosswalk' && <><path d="M119 145h172M123 151h165" stroke="#fff4dc" strokeWidth="3" strokeDasharray="10 7"/><g transform="translate(256 130)" stroke="#ffe2a7" strokeWidth="4" strokeLinecap="round"><circle cy="-10" r="4" fill="#ffe2a7"/><path d="M0-3v12m-6-5 6-5 6 5M0 9l-5 9m5-9 5 9"/></g><path d="M317 112h29v16h-29z" fill="#c99bfe"/><circle cx="54" cy="60" r="16" fill="#375b43"/></>}
      {kind === 'water' && <><path d="M207 146q36-16 67 8l14 16q-32 13-85 5Z" fill="#72dbea"/><path d="M217 156h41m-26 11h42" stroke="#b7eff7" strokeWidth="2"/></>}
      {kind === 'bus' && <><g transform="translate(-28 0)"><path d="M234 70h55v37h-55z" fill="#ffd155"/><path d="M239 74h45v14h-45z" fill="#303247"/><path d="M224 90l3-3h5l3 3v5l-3 3h-5l-3-3z" fill="#bd203d" stroke="#fff2da"/><circle cx="240" cy="92" r="4" fill="#ff5660"/><circle cx="282" cy="92" r="4" fill="#ff5660"/></g><path d="M15 104h75m-68-8v29m22-29v29m22-29v29" stroke="#b29c80" strokeWidth="3"/></>}
    </svg>
    {hotspots.map(([label, x, y], index) => <button key={label} className="hotspot" style={{ left: x + '%', top: y + '%' }} disabled={answered} aria-label={'Tap ' + label} onClick={() => choose(index)}>{index + 1}</button>)}
  </div>
}

const scenes: Scene[] = [
  { conceptId: 'crosswalk', prompt: 'Which hazard needs your attention first?', choices: ['Person stepping into the marked crosswalk', 'Parked car beside the road', 'Tree away from the road'], visual: (choose, a) => <HazardArt kind="crosswalk" choose={choose} answered={a !== null} /> },
  { conceptId: 'hydroplaning', prompt: 'What could make your tires lose traction?', choices: ['Standing water across your lane', 'Dry shoulder', 'Clear section of opposing lane'], visual: (choose, a) => <HazardArt kind="water" choose={choose} answered={a !== null} /> },
  { conceptId: 'school-bus', prompt: 'What signals that you must stop on this undivided road?', choices: ['School bus with red lights and stop arm', 'Fence beside the road', 'Empty shoulder'], visual: (choose, a) => <HazardArt kind="bus" choose={choose} answered={a !== null} /> },
]

function Hazards(tools: Tools) { return <Challenge title="Hazard hunt" scenes={scenes} tools={tools} /> }
export default { id: 'hazards', section: 'practice', title: 'Hazard hunt', description: 'Spot the detail that should change how you drive.', symbol: '⚠', View: Hazards } satisfies StudyFeature
