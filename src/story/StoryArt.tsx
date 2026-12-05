import type { StoryMapStage } from './map.ts'

/**
 * Story Mode artwork. Every drawing is inline SVG so the route map renders
 * offline and never needs a binary asset. The art is decorative: each stop
 * carries its name, state and unlock text in markup, so assistive technology
 * can skip the drawings entirely.
 */

const landmarkProps = {
  viewBox: '0 0 80 80',
  role: 'presentation',
  'aria-hidden': true,
  focusable: 'false',
  preserveAspectRatio: 'xMidYMid slice',
} as const

const mapProps = {
  viewBox: '0 0 320 120',
  role: 'presentation',
  'aria-hidden': true,
  focusable: 'false',
  preserveAspectRatio: 'xMidYMid slice',
} as const

const iconProps = {
  viewBox: '0 0 24 24',
  width: '1.55rem',
  height: '1.55rem',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
  role: 'presentation',
  'aria-hidden': true,
  focusable: 'false',
} as const

/** A small-town library with a pitched roof, columns and an open book. */
export function LibraryLandmark() {
  return <svg {...landmarkProps} data-art="library">
    <rect width="80" height="80" fill="#3d2a67" />
    <circle cx="63" cy="21" r="10" fill="var(--accent)" opacity=".16" />
    <circle cx="63" cy="21" r="4.5" fill="var(--accent)" />
    <path d="M0 62 14 54 30 60 44 52 62 60 74 54 80 58v22H0Z" fill="var(--border)" opacity=".5" />
    <path d="M0 66h80v14H0Z" fill="var(--panel)" />
    <path d="M22 42 40 28 58 42Z" fill="var(--accent)" opacity=".92" />
    <rect x="19" y="42" width="42" height="24" rx="1.5" fill="var(--muted)" />
    <path d="M19 42h42M24 66v-7h32v7" stroke="var(--border)" strokeWidth="1.4" fill="none" />
    <rect x="23" y="46" width="3" height="10" rx="1" fill="var(--panel)" />
    <rect x="31" y="46" width="3" height="10" rx="1" fill="var(--panel)" />
    <rect x="46" y="46" width="3" height="10" rx="1" fill="var(--panel)" />
    <rect x="54" y="46" width="3" height="10" rx="1" fill="var(--panel)" />
    <rect x="36" y="49" width="8" height="17" rx="1" fill="#3d2a67" stroke="var(--border)" strokeWidth="1.1" />
    <path d="M34 31c2-1.4 4-1.4 6 0 2-1.4 4-1.4 6 0v6c-2-1.4-4-1.4-6 0-2-1.4-4-1.4-6 0z" fill="var(--panel)" stroke="var(--border)" strokeWidth="1" />
    <path d="M40 31v6" stroke="var(--border)" strokeWidth="1" />
    <path d="M15 70h50" stroke="var(--border)" strokeWidth="2" strokeLinecap="round" />
  </svg>
}

/** A ribbon of highway winding through layered prairie buttes at dusk. */
export function PrairieLandmark() {
  return <svg {...landmarkProps} data-art="highway">
    <rect width="80" height="80" fill="#3d2a67" />
    <circle cx="60" cy="20" r="9" fill="var(--accent)" opacity=".16" />
    <circle cx="60" cy="20" r="4" fill="var(--accent)" />
    <path d="M0 48 12 36 26 46 39 30 52 44 64 34 80 46v34H0Z" fill="var(--border)" opacity=".42" />
    <path d="M0 58 14 48 28 58 43 42 58 56 70 46 80 54v26H0Z" fill="var(--border)" opacity=".66" />
    <path d="M0 62h80v18H0Z" fill="var(--panel)" />
    <path d="M31 80 37 58h8l6 22Z" fill="var(--border)" opacity=".9" />
    <path d="M38 80 40 58h2l2 22Z" fill="var(--muted)" opacity=".5" />
    <path d="M40 78v-4m0-6v-4" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" />
    <path d="M16 66h5m-5 6h5m39-6h5m-5 6h5" stroke="var(--muted)" strokeWidth="1.4" strokeLinecap="round" opacity=".7" />
    <path d="M8 60v8m5-8v8m53-8v8m5-8v8" stroke="var(--border)" strokeWidth="1.4" strokeLinecap="round" />
  </svg>
}

/** A striped Badlands butte wall under a storm cloud. */
export function BadlandsLandmark() {
  return <svg {...landmarkProps} data-art="badlands">
    <rect width="80" height="80" fill="#3d2a67" />
    <path d="M0 30 14 22 28 30 42 20 56 30 70 22 80 28v14H0Z" fill="#6b4a3a" opacity=".9" />
    <path d="M0 40 12 34 26 42 40 32 54 42 68 34 80 40v10H0Z" fill="#8a5f47" opacity=".9" />
    <path d="M0 46 16 40 32 48 48 38 64 48 80 42v22H0Z" fill="#a5715a" opacity=".85" />
    <path d="M10 24h8m12 4h9m12-2h9" stroke="#e2b08f" strokeWidth="1.2" strokeLinecap="round" opacity=".7" />
    <g transform="translate(52 6)" stroke="#7fb4d6" strokeWidth="1.6" strokeLinecap="round" fill="none">
      <path d="M0 8q0-7 7-7 2-5 8-3 5-3 9 2 7-1 7 8Z" fill="#2b2c40" />
      <path d="M5 12 3 18m9-6-2 6m9-6-2 6" />
    </g>
    <path d="M0 62h80v18H0Z" fill="var(--panel)" />
    <path d="M24 80 33 58h14l9 22Z" fill="var(--border)" opacity=".9" />
    <path d="M35 80 37 58h6l2 22Z" fill="var(--muted)" opacity=".5" />
    <path d="M39 76v-3m0-5v-3" stroke="var(--accent)" strokeWidth="1.5" strokeLinecap="round" />
  </svg>
}

/** A route pin for the destination panel and Today entry. */
export function RouteMarkerIcon() {
  return <svg {...iconProps}>
    <path d="M4 19c4-1 5-5 9-6s6-2 7-7" />
    <circle cx="4" cy="19" r="2" />
    <circle cx="20" cy="6" r="2" />
  </svg>
}

/**
 * A wide map banner: the library on the left, the prairie highway ahead.
 * `stage` adds a distinctive layer per completed chapter — a windmill and
 * fence line for the prairie, a striped butte wall and storm for the
 * Badlands, and a finish flag after the final trip.
 */
export function StoryMapArt({ stage = 'library' }: { stage?: StoryMapStage }) {
  return <svg {...mapProps} data-art="story-map" data-stage={stage}>
    <rect width="320" height="120" fill="#3d2a67" />
    <g fill="var(--ink)">
      <circle cx="44" cy="20" r="1.2" opacity=".5" />
      <circle cx="92" cy="14" r="1" opacity=".7" />
      <circle cx="150" cy="22" r="1.1" opacity=".4" />
      <circle cx="218" cy="16" r="1.3" opacity=".66" />
      <circle cx="286" cy="24" r="1" opacity=".5" />
    </g>
    <circle cx="252" cy="42" r="18" fill="var(--accent)" opacity=".1" />
    <circle cx="252" cy="42" r="9" fill="var(--accent)" opacity=".22" />
    <circle cx="252" cy="42" r="4" fill="var(--accent)" />
    <path d="M0 72 22 52 42 64 64 46 88 62 110 50 134 64 158 48 182 62 204 50 228 64 250 52 274 64 296 50 320 62v58H0Z" fill="var(--border)" opacity=".38" />
    <path d="M0 84 28 68 54 78 82 60 110 76 138 62 168 78 196 62 224 76 252 60 280 74 302 66 320 72v48H0Z" fill="var(--border)" opacity=".62" />
    <path d="M0 88h320v32H0Z" fill="var(--panel)" />
    <path d="M58 120C92 106 142 112 138 96S106 88 130 78C142 73 156 72 164 66" fill="none" stroke="var(--border)" strokeWidth="15" strokeLinecap="round" />
    <path d="M58 120C92 106 142 112 138 96S106 88 130 78C142 73 156 72 164 66" fill="none" stroke="var(--muted)" strokeWidth="11" opacity=".22" strokeLinecap="round" />
    <path d="M58 120C92 106 142 112 138 96S106 88 130 78C142 73 156 72 164 66" fill="none" stroke="var(--accent)" strokeWidth="1.4" strokeDasharray="4 5" strokeLinecap="round" />
    <g transform="translate(16 50)">
      <path d="M4 30 16 20 28 30Z" fill="var(--accent)" />
      <rect x="2" y="30" width="28" height="17" rx="1.5" fill="var(--muted)" />
      <rect x="5" y="34" width="2" height="7" fill="var(--panel)" />
      <rect x="10" y="34" width="2" height="7" fill="var(--panel)" />
      <rect x="20" y="34" width="2" height="7" fill="var(--panel)" />
      <rect x="25" y="34" width="2" height="7" fill="var(--panel)" />
      <rect x="13" y="36" width="6" height="11" rx="1" fill="#3d2a67" />
      <path d="M0 47h32" stroke="var(--border)" strokeWidth="1.6" strokeLinecap="round" />
    </g>
    <g fill="var(--panel)">
      <circle cx="94" cy="109" r="3.6" />
      <circle cx="122" cy="102" r="3.6" />
      <circle cx="143" cy="89" r="3.6" />
      <circle cx="158" cy="73" r="3.6" />
    </g>
    <g fill="var(--accent)">
      <circle cx="94" cy="109" r="2" />
      <circle cx="122" cy="102" r="2" />
      <circle cx="143" cy="89" r="2" />
      <circle cx="158" cy="73" r="2" />
    </g>
    <g className="story-travel">
      <circle cx="74" cy="111" r="7" fill="var(--accent)" opacity=".18" />
      <circle cx="74" cy="111" r="3.4" fill="var(--accent)" />
    </g>
    <path d="M224 88 236 76 248 88Z" fill="var(--accent)" opacity=".9" />
    <rect x="222" y="88" width="28" height="15" rx="1.5" fill="var(--muted)" />
    <path d="M224 103h24M229 88v-5m14 5v-5" stroke="var(--border)" strokeWidth="1.4" strokeLinecap="round" />
    {stage !== 'library' && <g data-stage-art="prairie">
      <path d="M180 66h140M196 70h124M212 74h108" stroke="var(--border)" strokeWidth="1" opacity=".7" strokeLinecap="round" />
      <path d="M186 66v6m16-8v6m16-8v6m16-8v6m16-8v6m16-8v6m16-8v6m16-8v6" stroke="var(--border)" strokeWidth="1.1" opacity=".7" />
      <g transform="translate(288 20)" stroke="var(--accent)" strokeWidth="1.4" strokeLinecap="round" fill="none" opacity=".95">
        <path d="M0 6v22" />
        <circle cy="5" r="1.6" fill="var(--accent)" stroke="none" />
        <path d="M0 5 0-3M0 5 8 1M0 5 0 13M0 5-8 1" />
      </g>
    </g>}
    {(stage === 'badlands' || stage === 'finished') && <g data-stage-art="badlands">
      <path d="M190 50 206 38 222 46 238 34 254 46 270 36 286 46 302 38 320 48v6H190Z" fill="#8a5f47" opacity=".85" />
      <path d="M190 50h130" stroke="#e2b08f" strokeWidth="1" opacity=".6" />
      <g transform="translate(18 6)" stroke="#7fb4d6" strokeWidth="1.4" strokeLinecap="round" fill="none">
        <path d="M0 8q0-7 7-7 2-5 8-3 5-3 9 2 7-1 7 8Z" fill="#2b2c40" stroke="none" />
        <path d="M5 12 3 19m9-7-2 7m9-7-2 7" />
      </g>
    </g>}
    {stage === 'finished' && <g data-stage-art="finished" transform="translate(254 58)">
      <path d="M0 0v20" stroke="var(--ink)" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M1 1h21l-4 6 4 6H1Z" fill="var(--accent)" />
      <path d="m5 7 3 3 6-6" fill="none" stroke="var(--panel)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
    </g>}
  </svg>
}
