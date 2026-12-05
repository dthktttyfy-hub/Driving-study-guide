import type { ComponentType } from 'react'
import { answerHighlight } from '../study/answer-feedback'
import type { StoryScene } from '../story/chapters'
import './story.css'

const hotspotPosition: Record<string, readonly (readonly [number, number])[]> = {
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
  'prairie-deer': [
    [62, 58],
    [30, 70],
    [85, 28],
  ],
  'prairie-gravel': [
    [55, 75],
    [82, 55],
    [35, 62],
  ],
  'badlands-storm': [
    [52, 72],
    [13, 64],
    [78, 45],
  ],
  'badlands-wet': [
    [55, 72],
    [86, 74],
    [20, 40],
  ],
}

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

function PrairieDeer({ answered }: { answered: boolean }) {
  return <svg className="story-scene" role="img" viewBox="0 0 400 220" aria-label="Dusk on a two-lane prairie highway with buttes on the horizon, a deer near the right shoulder, a reflector post and a distant farm sign.">
    <rect width="400" height="220" fill="#3a4a73"/>
    <circle cx="322" cy="56" r="20" fill="#ffd155" opacity=".8"/>
    <path d="M0 108 36 90l40 12 44-24 46 20 42-16 48 22 52-18 92 24v124H0Z" fill="#4a6b5a"/>
    <path d="M0 130 48 116l44 10 48-18 50 16 46-12 52 18 50-14 62 16v88H0Z" fill="#54775f"/>
    <path d="M120 220 182 132h36l64 88Z" fill="#2b2c40"/>
    <path d="M120 220 182 132M280 220 218 132" stroke="#9d8f78" strokeWidth="2"/>
    <path d="M200 138v82" stroke="#e6dcc4" strokeWidth="3" strokeDasharray="11 9"/>
    <g transform="translate(330 54)">
      <path d="M-26 22v-20m52 20v-20" stroke="#7a6a54" strokeWidth="4"/>
      <rect x="-30" y="0" width="60" height="20" rx="2" fill="#3f6b4a" stroke="#e6f1ff" strokeWidth="1.4"/>
      <path d="M-22 7h44m-44 6h30" stroke="#e6f1ff" strokeWidth="1.6"/>
    </g>
    <g transform="translate(120 146)">
      <path d="M0 0v22" stroke="#b9b7c7" strokeWidth="3"/>
      <rect x="-3" y="-2" width="6" height="7" rx="1" fill="#ffd155"/>
    </g>
    <g className="story-highlight" data-highlight={answered} transform="translate(252 128)">
      <path d="M-14 8 12 8 18 22h-8l-4-8-12 0-4 8H-18Z" fill="#b0627c"/>
      <path d="M-10-8 8-8 14 4h-26Z" fill="#c98297"/>
      <path d="M8-12v-8m-2-3 2 3 2-3" stroke="#c98297" strokeWidth="2.4" strokeLinecap="round" fill="none"/>
      <path d="M-12 22-14 34m6-12-2 12m16-12 2 12m6-12 4 12" stroke="#c98297" strokeWidth="2.4" strokeLinecap="round"/>
      <circle r="26" fill="none" stroke="#ffe2a7" strokeWidth="2" strokeDasharray="3 5"/>
    </g>
  </svg>
}

function PrairiePass({ answer, answered }: { answer: number | null; answered: boolean }) {
  const correct = answered && answer === 0
  return <svg className="story-scene story-pass" role="img" data-play={answered} data-correct={correct} viewBox="0 0 400 220"
    aria-label="Two-lane prairie highway behind a slow grain truck with a passing gap ahead, rolling hills and a distant oncoming car.">
    <rect width="400" height="220" fill="#6d86a8"/>
    <path d="M0 96 40 76l44 14 48-22 50 18 46-14 52 20 54-16 66 18v118H0Z" fill="#5d7f63"/>
    <path d="M0 118 52 102l48 10 52-16 50 14 48-10 52 16 98-14v102H0Z" fill="#54775f"/>
    <path d="M40 220 170 118h60l130 102Z" fill="#2b2c40"/>
    <path d="M170 118 40 220M230 118 360 220" stroke="#9d8f78" strokeWidth="2"/>
    <path d="M200 124v90" stroke="#f5bc69" strokeWidth="3" strokeDasharray="12 10"/>
    <g className="story-oncoming" transform="translate(212 116)">
      <rect x="-7" y="-5" width="14" height="10" rx="3" fill="#f0f0f5"/>
      <circle cx="-4" cy="6" r="2" fill="#151022"/><circle cx="4" cy="6" r="2" fill="#151022"/>
    </g>
    <g transform="translate(238 152)">
      <rect x="-30" y="-26" width="60" height="42" rx="4" fill="#c9a86a" stroke="#8a6f3f" strokeWidth="2"/>
      <rect x="-25" y="-21" width="50" height="22" rx="2" fill="#8a6f3f"/>
      <rect x="-34" y="12" width="10" height="12" rx="2" fill="#2b2c40"/><rect x="24" y="12" width="10" height="12" rx="2" fill="#2b2c40"/>
      <rect x="-24" y="16" width="9" height="4" fill="#d24758"/><rect x="15" y="16" width="9" height="4" fill="#d24758"/>
      <path d="M-30 0h60" stroke="#7a6a54" strokeWidth="2"/>
    </g>
    <path d="M150 138h44m-52 10h44" stroke="#e6dcc4" strokeWidth="2" strokeDasharray="6 5" opacity=".8"/>
  </svg>
}

function PrairieGravel({ answered }: { answered: boolean }) {
  return <svg className="story-scene" role="img" viewBox="0 0 400 220" aria-label="Gravel road curving toward a lake with dust, a mailbox, and a cattle fence; the vehicle tires sit on loose stones.">
    <rect width="400" height="220" fill="#8aa7c8"/>
    <path d="M0 92 44 74l48 14 50-22 52 18 46-14 52 20 108-16v120H0Z" fill="#6d8a5f"/>
    <path d="M0 108h400v112H0Z" fill="#54775f"/>
    <ellipse cx="62" cy="112" rx="58" ry="16" fill="#4f8fae"/>
    <path d="M10 108q24-8 50-2m-44 10q22-7 44-2" stroke="#b7eff7" strokeWidth="2" fill="none" opacity=".7"/>
    <path d="M40 220C120 198 184 170 264 142 306 128 350 122 400 120" stroke="#c9b99f" strokeWidth="48" fill="none" strokeLinecap="round"/>
    <path d="M40 220C120 198 184 170 264 142 306 128 350 122 400 120" stroke="#e0d3b8" strokeWidth="2" strokeDasharray="6 8" fill="none"/>
    <circle cx="152" cy="188" r="11" fill="#d9c9a3" opacity=".4"/>
    <circle cx="180" cy="172" r="14" fill="#d9c9a3" opacity=".3"/>
    <g className="story-highlight" data-highlight={answered} transform="translate(152 132)">
      <path d="M14 18 42 18" stroke="#b29c80" strokeWidth="3"/>
      <path d="M22 12v6m8-8v6m8-10v6" stroke="#b29c80" strokeWidth="2.4"/>
      <circle r="20" fill="none" stroke="#ffe2a7" strokeWidth="2" strokeDasharray="3 5"/>
    </g>
    <g transform="translate(330 112)">
      <path d="M0 8v34" stroke="#7a6a54" strokeWidth="4"/>
      <path d="M-16-8h22a9 9 0 0 1 0 18h-22Z" fill="#c6dcff" stroke="#e6f1ff" strokeWidth="2"/>
      <path d="M-16-8v18" stroke="#e6f1ff" strokeWidth="2"/>
    </g>
    <g transform="translate(210 136)">
      <path d="M-40 24 40 24" stroke="#b29c80" strokeWidth="2.4"/>
      <path d="M-32 24v-12m16 12v-14m16 14v-12m16 12v-14m16 14v-12" stroke="#b29c80" strokeWidth="2.4"/>
    </g>
  </svg>
}

function BadlandsStorm({ answered }: { answered: boolean }) {
  return <svg className="story-scene" role="img" viewBox="0 0 400 220" aria-label="Storm front over the Badlands buttes with rain darkening the highway ahead, a park sign and a wall of rock.">
    <rect width="400" height="220" fill="#4a4a6e"/>
    <path d="M196 34q6-22 30-18 10-16 30-10 16-10 30 4 22-6 30 16 20 2 20 22H196Z" fill="#2b2c40"/>
    <path d="M212 48l-8 18m32-18-8 18m32-18-8 18m32-18-8 18m32-18-8 18" stroke="#7fb4d6" strokeWidth="3" strokeLinecap="round"/>
    <path d="M0 96 26 74l30 16 28-20 32 18 30-14 34 16 30-12 34 14 36-16 40 18v40H0Z" fill="#8a5f47"/>
    <path d="M0 108h400" stroke="#e2b08f" strokeWidth="2" opacity=".5"/>
    <path d="M0 126 40 114l44 10 48-14 50 12 46-10 52 14 120-8v102H0Z" fill="#a5715a"/>
    <path d="M0 150h400v70H0Z" fill="#2b2c40"/>
    <path d="M0 144h400" stroke="#9d8f78" strokeWidth="2"/>
    <path d="M200 152v68" stroke="#f5bc69" strokeWidth="3" strokeDasharray="12 10"/>
    <g className="story-highlight" data-highlight={answered}>
      <path d="M150 158l-8 26m40-26-8 26m40-26-8 26m40-26-8 26m40-26-8 26" stroke="#b7eff7" strokeWidth="2.4" strokeLinecap="round" opacity=".9"/>
      <circle cx="212" cy="168" r="26" fill="none" stroke="#ffe2a7" strokeWidth="2" strokeDasharray="3 5"/>
    </g>
    <g transform="translate(56 116)">
      <path d="M-2 8v24" stroke="#b29c80" strokeWidth="3"/>
      <rect x="-24" y="-14" width="48" height="22" rx="2" fill="#3f6b4a" stroke="#e6f1ff" strokeWidth="1.5"/>
      <path d="M-17-7h34m-34 6h24" stroke="#e6f1ff" strokeWidth="1.6"/>
    </g>
  </svg>
}

function BadlandsFog({ answer, answered }: { answer: number | null; answered: boolean }) {
  const correct = answered && answer === 0
  return <svg className="story-scene story-fog" role="img" data-play={answered} data-correct={correct} viewBox="0 0 400 220"
    aria-label="Fog bank over a two-lane road below the Badlands pass with your low beams glowing and a faint car ahead.">
    <rect width="400" height="220" fill="#5c6577"/>
    <path d="M0 100 40 84l46 12 50-18 48 16 46-12 52 18 118-14v116H0Z" fill="#6d7a86"/>
    <path d="M60 220 170 118h60l110 102Z" fill="#33364a"/>
    <path d="M170 118 60 220M230 118 340 220" stroke="#9d8f78" strokeWidth="2"/>
    <path d="M200 124v92" stroke="#f5bc69" strokeWidth="3" strokeDasharray="12 10"/>
    <path d="M0 128h400v26H0Z" fill="#c6d3e2" opacity=".45"/>
    <path d="M0 152h400v20H0Z" fill="#c6d3e2" opacity=".3"/>
    <path d="M170 220 196 132h8l26 88Z" fill="#ffe2a7" opacity={correct ? '.4' : '.12'}/>
    <g transform="translate(210 122)" opacity=".55">
      <rect x="-12" y="-8" width="24" height="16" rx="4" fill="#e6e6ee"/>
      <circle cx="-7" cy="8" r="3" fill="#151022"/><circle cx="7" cy="8" r="3" fill="#151022"/>
    </g>
    <rect className="story-fog-glare" width="400" height="220" fill="#f3f6ff" opacity={answered && answer !== 0 ? '.38' : '0'}/>
  </svg>
}

function BadlandsWet({ answered }: { answered: boolean }) {
  return <svg className="story-scene" role="img" viewBox="0 0 400 220" aria-label="Rain-slick road with standing water in the lane, wet rock walls, and a dry shoulder on the right.">
    <rect width="400" height="220" fill="#4a5568"/>
    <path d="M0 70 26 56 52 68 78 58 96 66v60H0Z" fill="#8a5f47"/>
    <path d="M4 82h88M4 94h76M4 106h62" stroke="#e2b08f" strokeWidth="2" opacity=".5"/>
    <path d="M60 220 186 106h48l126 114Z" fill="#2f3145"/>
    <path d="M186 106 60 220M234 106 360 220" stroke="#9d8f78" strokeWidth="2"/>
    <path d="M244 132 330 220h70L250 124Z" fill="#7d8a96" opacity=".9"/>
    <path d="M210 112v102" stroke="#f5bc69" strokeWidth="3" strokeDasharray="12 10"/>
    <path d="M96 150l-6 22m34-30-6 22m34-30-6 22m34-30-6 22m34-30-6 22m34-30-6 22" stroke="#b7eff7" strokeWidth="2" opacity=".75"/>
    <g className="story-highlight" data-highlight={answered}>
      <ellipse cx="216" cy="170" rx="44" ry="12" fill="#72dbea" opacity=".85"/>
      <path d="M188 168h56m-42 8h40" stroke="#b7eff7" strokeWidth="2"/>
      <circle cx="216" cy="170" r="30" fill="none" stroke="#ffe2a7" strokeWidth="2" strokeDasharray="3 5"/>
    </g>
  </svg>
}

function BadlandsNight({ answer, answered }: { answer: number | null; answered: boolean }) {
  const correct = answered && answer === 0
  return <svg className="story-scene story-night" role="img" data-play={answered} data-correct={correct} viewBox="0 0 400 220"
    aria-label="Night road after the storm with oncoming headlights glaring on a wet windshield, a deer crossing sign, and the right edge of the lane marked by a white line.">
    <rect width="400" height="220" fill="#1c2030"/>
    <g fill="#e6f1ff">
      <circle cx="52" cy="24" r="1.2" opacity=".7"/><circle cx="104" cy="14" r="1" opacity=".6"/><circle cx="150" cy="28" r="1.1" opacity=".5"/>
      <circle cx="330" cy="18" r="1.2" opacity=".7"/><circle cx="368" cy="34" r="1" opacity=".5"/>
    </g>
    <path d="M0 96 40 82l46 12 50-18 48 16 46-12 52 18 118-14v116H0Z" fill="#2b3244"/>
    <path d="M60 220 180 112h40l120 108Z" fill="#242838"/>
    <path d="M180 112 60 220M220 112 340 220" stroke="#9d8f78" strokeWidth="2"/>
    <path d="M200 118v98" stroke="#f5bc69" strokeWidth="3" strokeDasharray="12 10"/>
    <path d="M354 220 236 112" stroke="#f2f4f8" strokeWidth="3"/>
    <g transform="translate(214 120)">
      <rect x="-14" y="-8" width="28" height="16" rx="4" fill="#e6e6ee"/>
      <ellipse cx="0" cy="4" rx="30" ry="12" fill="#fff8d8" opacity={correct ? '.22' : '.5'}/>
    </g>
    <path d="M40 220 360 88" stroke="#fff8d8" strokeWidth="26" opacity={correct ? '.05' : '.16'}/>
    <g transform="translate(334 96)">
      <path d="M0-10v26" stroke="#b29c80" strokeWidth="3"/>
      <path d="M-17-10 0-26 17-10Z" fill="#ffd155"/>
      <path d="M0-21v11m-5-6 5 4 5-4" stroke="#2b2c40" strokeWidth="2" fill="none"/>
    </g>
  </svg>
}

const sceneDrawings: Record<string, ComponentType<{ answer: number | null; answered: boolean }>> = {
  'maple-street': MapleStreet,
  'second-main': SecondMain,
  'library-lot': LibraryLot,
  'prairie-deer': PrairieDeer,
  'prairie-pass': PrairiePass,
  'prairie-gravel': PrairieGravel,
  'badlands-storm': BadlandsStorm,
  'badlands-fog': BadlandsFog,
  'badlands-wet': BadlandsWet,
  'badlands-night': BadlandsNight,
}

export function StoryArt({ scene, answer, choose, disabled, scan }: {
  scene: StoryScene
  answer: number | null
  choose: (index: number) => void
  disabled: boolean
  scan?: { revealed: number }
}) {
  const answered = answer !== null
  const positions = hotspotPosition[scene.id] ?? hotspotPosition['library-crosswalk']
  const Drawing = sceneDrawings[scene.location.id] ?? LibraryLot
  return <div className="story-stage" data-location={scene.location.id} data-scanning={scan ? 'true' : undefined}>
    <Drawing answer={answer} answered={answered} />
    {scene.interaction === 'spot' && positions.map(([x, y], index) =>
      <button key={scene.choices[index]} className={'answer hotspot story-hotspot ' + answerHighlight(answer, index)} style={{ left: x + '%', top: y + '%' }}
        disabled={disabled || answered} aria-pressed={answer === index} aria-label={'Tap ' + scene.choices[index]}
        onClick={() => choose(index)}>{index + 1}</button>
    )}
    {scan && scene.interaction === 'spot' && positions.slice(0, scan.revealed).map(([x, y], index) =>
      <span key={scene.choices[index]} className="story-scan-cue" style={{ left: x + '%', top: y + '%' }} aria-hidden="true">
        <span className="story-scan-ring" />{index + 1} · {scene.choices[index]}
      </span>
    )}
  </div>
}

export function PatchArt({ variant = 'library' }: { variant?: 'library' | 'badlands' }) {
  if (variant === 'badlands') {
    return <svg className="story-patch-art" role="img" viewBox="0 0 120 120" aria-label="Round route patch with striped Badlands buttes, a storm cloud and a lime road.">
      <circle cx="60" cy="60" r="54" fill="#3d2a67" stroke="#ffd155" strokeWidth="4"/>
      <circle cx="60" cy="60" r="45" fill="none" stroke="#e2b08f" strokeWidth="2" strokeDasharray="5 6"/>
      <path d="M16 74 30 58 44 70 58 54 72 68 86 56 104 72v16H16Z" fill="#8a5f47"/>
      <path d="M20 80h80M24 88h72" stroke="#e2b08f" strokeWidth="3" opacity=".6"/>
      <path d="M60 104V78c0-10 8-16 18-16h8" stroke="#e5ff71" strokeWidth="9" fill="none" strokeLinecap="round"/>
      <g transform="translate(72 18)" stroke="#7fb4d6" strokeWidth="3" strokeLinecap="round" fill="none">
        <path d="M0 10q0-9 9-9 3-6 10-4 6-3 11 3 8-1 8 10Z" fill="#2b2c40" stroke="none"/>
        <path d="M6 14 4 22m11-8-2 8m11-8-2 8"/>
      </g>
    </svg>
  }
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

export function NotebookArt() {
  return <svg className="story-patch-art" role="img" viewBox="0 0 120 120" aria-label="Small field notebook with lined pages, a marked clue and a pencil.">
    <rect width="120" height="120" rx="16" fill="#30234b"/>
    <rect x="28" y="16" width="64" height="88" rx="7" fill="#fff4dc" stroke="#b99aff" strokeWidth="4"/>
    <path d="M28 32h64M28 46h64M28 60h64M28 74h64M28 88h64" stroke="#7fb4d6" strokeWidth="2" opacity=".65"/>
    <path d="M42 46h22m-22 14h36m-36 14h28" stroke="#493b60" strokeWidth="3" strokeLinecap="round"/>
    <circle cx="78" cy="88" r="8" fill="none" stroke="#ffd155" strokeWidth="3"/>
    <path d="M60 16v88" stroke="#b99aff" strokeWidth="3"/>
    <path d="M92 34 106 20" stroke="#e5ff71" strokeWidth="7" strokeLinecap="round"/>
    <path d="M92 34 88 44l10-4Z" fill="#ffe2a7"/>
  </svg>
}
