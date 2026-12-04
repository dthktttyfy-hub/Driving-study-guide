import { answerHighlight } from '../study/answer-feedback'
import type { StoryScene } from '../story/chapters'
import './story.css'

const hotspotPosition = {
  'library-crosswalk': [
    [64, 58],
    [83, 60],
    [14, 26],
  ],
  'library-backup': [
    [69, 84],
    [30, 84],
    [85, 50],
  ],
} as const

function MapleStreet({ answered }: { answered: boolean }) {
  return <svg className="story-scene" role="img" viewBox="0 0 400 220" aria-label="Neighborhood perspective on Maple Street with a marked crosswalk, an empty parked car, a lawn and tree, and a person stepping out between parked cars.">
    <rect width="400" height="220" fill="#546d8c"/>
    <path d="M0 92 78 72l58 15 58-24 67 21 63-17 76 20v133H0Z" fill="#54775f"/>
    <path d="M0 154h400v66H0Z" fill="#2b2c40"/>
    <path d="M0 146h400" stroke="#c9b99f" strokeWidth="8"/>
    <path d="M0 142h400" stroke="#e6dcc4" strokeWidth="2" strokeDasharray="14 9"/>
    <path d="M300 102h52l12 14v30h-64z" fill="#c99bfe" stroke="#f1d8ff" strokeWidth="2"/>
    <path d="M304 108h42v20h-42z" fill="#78b6d8"/>
    <circle cx="315" cy="148" r="8" fill="#151022"/><circle cx="350" cy="148" r="8" fill="#151022"/>
    <path d="M205 142h57l9 14v22h-66z" fill="#b0627c" stroke="#ffd9e6" strokeWidth="2"/>
    <path d="M211 148h44v14h-44z" fill="#90c9de"/>
    <circle cx="219" cy="180" r="7" fill="#151022"/><circle cx="251" cy="180" r="7" fill="#151022"/>
    <path d="M119 159h132m-126 11h124m-118 11h122" stroke="#fff4dc" strokeWidth="5" strokeDasharray="10 8" opacity=".95"/>
    <path d="M306 146h27v7h-27z" fill="#ffd155" opacity=".9"/>
    <g className="story-pedestrian" data-highlight={answered}>
      <g transform="translate(258 123)" stroke="#ffe2a7" strokeWidth="4" strokeLinecap="round">
        <circle cy="-14" r="5" fill="#ffe2a7"/>
        <path d="M0-7v16m-8-8 8-6 8 6M0 9l-7 12m7-12 7 12"/>
      </g>
      <circle cx="258" cy="128" r="25" fill="none" stroke="#ffe2a7" strokeWidth="2" strokeDasharray="3 5"/>
    </g>
    <g transform="translate(54 57)">
      <path d="M0 47 10 12l8 35Z" fill="#375b43"/>
      <circle cy="-2" r="24" fill="#375b43"/>
      <circle cy="-2" r="14" fill="#4b7d57"/>
    </g>
    <path d="M0 154h400" stroke="#9d8f78" strokeWidth="2" opacity=".55"/>
  </svg>
}

function SecondMain({ answer, answered }: { answer: number | null; answered: boolean }) {
  return <svg className="story-scene story-junction" role="img" data-play={answered} data-correct={answered && answer === 0}
    viewBox="0 0 400 220" aria-label="Top-down four-way stop at Second Avenue and Main Street with your lime car, a violet car on your right, and a third car across the intersection.">
    <rect width="400" height="220" fill="#31454a"/>
    <path d="M0 110h400M200 0v220" stroke="#252a3c" strokeWidth="76"/>
    <path d="M0 110h160m80 0h160M200 0v70m0 80v70" stroke="#ebc271" strokeWidth="2" strokeDasharray="8 5"/>
    <path d="M204 153h34m4-25v32" stroke="#eee9ff" strokeWidth="3"/>
    <g fill="#d24758" stroke="#ffddd9">
      <path d="M245 170h9l6 6v9l-6 6h-9l-6-6v-9z"/>
      <path d="M260 79h9l6 6v9l-6 6h-9l-6-6v-9z"/>
      <path d="M127 86h9l6 6v9l-6 6h-9l-6-6v-9z"/>
    </g>
    <g className="story-car story-your-car" transform="translate(207 186)">
      <rect x="-16" y="-20" width="32" height="40" rx="6" fill="#e5ff71"/>
      <path d="M-7-13h14v8H-7zM-7 5h14v8H-7z" fill="#283024"/>
      <path d="M-4 18h8" stroke="#283024" strokeWidth="3"/>
    </g>
    <g className={'story-car story-right-car'} transform="translate(291 91) rotate(90)">
      <rect x="-20" y="-16" width="40" height="32" rx="6" fill="#c69dff"/>
      <path d="M-13-7h12v14h-12z" fill="#403467"/>
      <path d="M13 3h6" stroke="#c69dff" strokeWidth="5"/>
    </g>
    <g className="story-car story-opposite-car" transform="translate(193 31) rotate(180)">
      <rect x="-20" y="-16" width="40" height="32" rx="6" fill="#f0f0f5"/>
      <path d="M-13-7h12v14h-12z" fill="#434457"/>
    </g>
    <path d="M0 110h400M200 0v220" stroke="#858297" strokeWidth="1" strokeDasharray="3 9" opacity=".45"/>
  </svg>
}

function LibraryLot({ answered }: { answered: boolean }) {
  return <svg className="story-scene" role="img" viewBox="0 0 400 220" aria-label="Library parking lot with parked cars, the library entrance, a child walking behind your car, and reverse lights.">
    <rect width="400" height="220" fill="#546d8c"/>
    <path d="M0 71h400v149H0Z" fill="#5f607c"/>
    <path d="M0 62h400" stroke="#b9b7c7" strokeWidth="5"/>
    <path d="M282 22h118v82H282z" fill="#d9c9a3"/>
    <path d="M300 42h32v9h-32zm48 0h30v9h-30zM300 62h78v7h-78z" fill="#6b7ca8"/>
    <path d="M312 92h56v42h-56z" fill="#493b60"/>
    <path d="M332 92h16v42h-16z" fill="#7cffde" opacity=".65"/>
    <path d="M0 158h400" stroke="#e6dcc4" strokeWidth="3" strokeDasharray="12 9"/>
    <g fill="#8f5a7c" stroke="#ffd9e6" strokeWidth="2">
      <path d="M33 94h60l9 14v22H25V108z"/><path d="M41 101h45v13H41z" fill="#90c9de"/>
      <circle cx="46" cy="134" r="7" fill="#151022"/><circle cx="83" cy="134" r="7" fill="#151022"/>
    </g>
    <g fill="#526a96" stroke="#c6dcff" strokeWidth="2">
      <path d="M141 112h60l9 14v22h-77v-22z"/><path d="M149 119h45v13h-45z" fill="#a8d7e8"/>
      <circle cx="154" cy="152" r="7" fill="#151022"/><circle cx="191" cy="152" r="7" fill="#151022"/>
    </g>
    <g className="story-your-car" transform="translate(240 154)">
      <rect x="-36" y="-22" width="72" height="40" rx="8" fill="#e5ff71"/>
      <path d="M-25-14h18v10h-18zM2-14h18v10H2z" fill="#283024"/>
      <circle cx="-23" cy="20" r="7" fill="#151022"/><circle cx="23" cy="20" r="7" fill="#151022"/>
      <rect className="story-reverse-light" x="-32" y="-2" width="7" height="8" rx="2" fill="#fff4dc" data-on={answered}/>
      <rect className="story-reverse-light" x="25" y="-2" width="7" height="8" rx="2" fill="#fff4dc" data-on={answered}/>
    </g>
    <g className="story-child" data-highlight={answered} transform="translate(277 185)">
      <circle cy="-12" r="5" fill="#ffe2a7"/>
      <path d="M0-6v11m-6-5 6-4 6 4M0 5l-5 8m5-8 5 8" stroke="#ffe2a7" strokeWidth="3" strokeLinecap="round"/>
      <circle cy="-4" r="17" fill="none" stroke="#ffe2a7" strokeWidth="2" strokeDasharray="3 4"/>
    </g>
    <path d="M286 40h48m-41-8v16m16-16v16m15-16v16" stroke="#b29c80" strokeWidth="3"/>
  </svg>
}

export function StoryArt({ scene, answer, choose, disabled }: {
  scene: StoryScene
  answer: number | null
  choose: (index: number) => void
  disabled: boolean
}) {
  const answered = answer !== null
  const positions = scene.id === 'library-backup' ? hotspotPosition['library-backup'] : hotspotPosition['library-crosswalk']
  return <div className="story-stage" data-location={scene.location.id}>
    {scene.location.id === 'maple-street' ? <MapleStreet answered={answered}/> : scene.location.id === 'second-main' ? <SecondMain answer={answer} answered={answered}/> : <LibraryLot answered={answered}/>}
    {scene.interaction === 'spot' && positions.map(([x, y], index) =>
      <button key={scene.choices[index]} className={'answer hotspot story-hotspot ' + answerHighlight(answer, index)} style={{ left: x + '%', top: y + '%' }}
        disabled={disabled || answered} aria-pressed={answer === index} aria-label={'Tap ' + scene.choices[index]}
        onClick={() => choose(index)}>{index + 1}</button>
    )}
  </div>
}

export function PatchArt() {
  return <svg className="story-patch-art" role="img" viewBox="0 0 120 120" aria-label="Round route patch with a lime road, a small crosswalk, and a violet library book.">
    <circle cx="60" cy="60" r="54" fill="#3d2a67" stroke="#7cffde" strokeWidth="4"/>
    <circle cx="60" cy="60" r="45" fill="none" stroke="#b99aff" strokeWidth="2" strokeDasharray="5 6"/>
    <path d="M60 105V63c0-12 8-20 20-20h10" stroke="#e5ff71" strokeWidth="10" fill="none" strokeLinecap="round"/>
    <path d="M25 58h25m-25 8h25" stroke="#fff4dc" strokeWidth="4" strokeDasharray="4 3"/>
    <path d="M70 73h20v20H70z" fill="#c99bfe"/>
    <path d="M80 73v20m-7-15h5m5 0h5" stroke="#403467" strokeWidth="2"/>
    <path d="M18 84h25v17H18z" fill="#241b39" stroke="#b99aff" strokeWidth="2"/>
    <path d="M23 89h14m-14 5h10" stroke="#ffd155" strokeWidth="2"/>
  </svg>
}
