import { Challenge } from '../study/Challenges'
import type { Scene } from '../study/Challenges'
import type { StudyFeature, Tools } from '../study/types'
import './hazards.css'

const hotspots = [['Water pooled across your lane', 57, 71], ['Dry shoulder', 88, 75], ['Clear section of opposing lane', 31, 56]]

function WaterArt({ choose, answered }: { choose: (index: number) => void; answered: boolean }) {
  return <div className="hazard-stage">
    <svg viewBox="0 0 400 220" aria-hidden="true">
      <rect width="400" height="220" fill="#546d8c" />
      <path d="M0 98 74 75l73 25 52-33 65 25 54-20 82 20v128H0Z" fill="#54775f" />
      <path d="M156 85h88l112 135H39Z" fill="#2b2c40" />
      <path d="M200 90v130" stroke="#f5bc69" strokeDasharray="10 8" strokeWidth="2" />
      <path d="M207 146q36-16 67 8l14 16q-32 13-85 5Z" fill="#72dbea" />
      <path d="M217 156h41m-26 11h42" stroke="#b7eff7" strokeWidth="2" />
    </svg>
    {hotspots.map(([label, x, y], index) => <button key={label} className="hotspot" style={{ left: x + '%', top: y + '%' }} disabled={answered} aria-label={'Tap ' + label} onClick={() => choose(index)}>{index + 1}</button>)}
  </div>
}

const scenes: Scene[] = [
  {
    conceptId: 'crosswalk',
    figure: 'crosswalk',
    prompt: 'The figure shows marked and unmarked crossings. A pedestrian is entering the crossing ahead of you. What must you do?',
    choices: ['Stop and let the pedestrian cross', 'Continue because the crossing is unmarked', 'Pass the pedestrian in the next lane'],
  },
  { conceptId: 'hydroplaning', prompt: 'What could make your tires lose traction on this wet road?', choices: ['Water pooled across your lane', 'Dry shoulder', 'Clear section of opposing lane'], visual: (choose, a) => <WaterArt choose={choose} answered={a !== null} /> },
  {
    conceptId: 'school-bus',
    figure: 'school-bus',
    prompt: 'The bus ahead is on an undivided road with its red lights flashing and stop arm out. When may you proceed?',
    choices: ['After the red lights stop flashing and the stop arm is no longer visible', 'As soon as the children step off the bus', 'When the bus starts moving'],
  },
]

function Hazards(tools: Tools) { return <Challenge title="Hazard hunt" scenes={scenes} tools={tools} /> }
export default { id: 'hazards', section: 'practice', title: 'Hazard hunt', description: 'Spot the detail that should change how you drive, using the manual’s own figure.', symbol: '⚠', View: Hazards } satisfies StudyFeature
