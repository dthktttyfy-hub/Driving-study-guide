/**
 * Decorative artwork for the three Today cards. Everything here is drawn inline
 * so it ships offline, follows the app palette, and never needs a binary asset.
 * The banners and icons are hidden from assistive technology: each card still
 * carries its meaning in its eyebrow, heading, copy and control.
 *
 * The banners share a 320×100 viewBox and keep their subject inside a central
 * safe band (y 16–86), because the band is shown at roughly 3:1 on a narrow
 * phone and up to about 4.3:1 in a wide two-column card, and
 * `preserveAspectRatio="xMidYMid slice"` crops the top and bottom edges in the
 * wider case. Sky, buttes, ground and the lit ribbon of highway are drawn the
 * same way in all three so the cards read as one dusk drive.
 */

type Star = readonly [number, number, number]

const artProps = {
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

/** A scatter of stars for the dusk sky, kept small and low-contrast. */
function Stars({ stars }: { stars: readonly Star[] }) {
  return <g fill="var(--ink)">{stars.map(([x, y, r], index) => <circle key={x + ',' + y} cx={x} cy={y} r={r} opacity={0.36 + (index % 3) * 0.18} />)}</g>
}

/** Daybreak over the road, with a four-mark calendar tally: one mark lit. */
export function DailyChallengeArt() {
  return <svg {...artProps} data-art="daily" viewBox="0 0 320 100">
    <rect width="320" height="100" fill="#3d2a67" />
    <Stars stars={[[56, 30, 1.3], [98, 22, 1], [180, 26, 1.2], [222, 18, 1], [294, 32, 1.4]]} />
    <circle cx="236" cy="46" r="24" fill="var(--accent)" opacity=".1" />
    <circle cx="236" cy="46" r="15" fill="var(--accent)" opacity=".18" />
    <circle cx="236" cy="46" r="7" fill="var(--accent)" />
    <path d="M0 64 34 64 40 52 78 52 86 64 122 64 130 46 172 46 180 58 214 58 222 48 258 48 266 60 296 60 302 52 320 52v20H0Z" fill="var(--border)" opacity=".45" />
    <path d="M0 70 26 70 33 60 74 60 82 70 116 70 124 54 166 54 174 68 208 68 216 58 252 58 260 70 292 70 300 62 320 62v38H0Z" fill="var(--border)" opacity=".8" />
    <path d="M0 68h320v32H0Z" fill="var(--panel)" />
    <polygon points="152,62 168,62 224,100 96,100" fill="var(--border)" />
    <path d="M152 62 96 100M168 62 224 100" stroke="var(--muted)" strokeWidth="2" opacity=".5" />
    <path d="M160 64v32" stroke="var(--accent)" strokeWidth="1.6" strokeDasharray="6 5" />
    <g transform="translate(20 18)">
      <rect width="48" height="34" rx="5" fill="var(--panel)" stroke="var(--border)" strokeWidth="1.4" />
      <path d="M0 11h48M12-4v8m24-8v8" stroke="var(--purple)" strokeWidth="2" strokeLinecap="round" />
      <circle cx="11" cy="22" r="2.2" fill="var(--muted)" opacity=".5" />
      <circle cx="21" cy="22" r="2.2" fill="var(--muted)" opacity=".5" />
      <circle cx="31" cy="22" r="2.2" fill="var(--muted)" opacity=".5" />
      <circle cx="39" cy="22" r="4.4" fill="var(--accent)" opacity=".18" />
      <circle cx="39" cy="22" r="2.5" fill="var(--accent)" />
    </g>
  </svg>
}

/** An open manual whose right-hand page becomes the road, beside a route sign. */
export function NextLessonArt() {
  return <svg {...artProps} data-art="lesson" viewBox="0 0 320 100">
    <rect width="320" height="100" fill="#3d2a67" />
    <Stars stars={[[44, 26, 1.2], [96, 34, 1], [150, 20, 1.1], [210, 30, 1.3], [292, 18, 1]]} />
    <path d="M0 66 30 52 58 62 90 48 124 60 156 50 190 62 222 50 256 62 288 52 320 62v38H0Z" fill="var(--border)" opacity=".36" />
    <path d="M0 76 34 66 66 74 100 64 134 74 168 66 202 76 236 66 270 74 300 64 320 72v28H0Z" fill="var(--border)" opacity=".62" />
    <path d="M0 76h320v24H0Z" fill="var(--panel)" />
    <polygon points="144,70 320,74 320,79 144,92" fill="var(--muted)" opacity=".2" />
    <path d="M144 70 320 74M144 92 320 79" stroke="var(--border)" strokeWidth="1.4" />
    <path d="M149 80 318 76" stroke="var(--accent)" strokeWidth="1.5" strokeDasharray="6 5" />
    <rect x="247" y="48" width="4" height="26" rx="2" fill="var(--border)" />
    <polygon points="233,22 268,22 278,34 268,46 233,46 223,34" fill="var(--accent)" />
    <path d="M236 34h16m-6-6 6 6-6 6" stroke="#3d2a67" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    <g strokeLinejoin="round" stroke="var(--border)" strokeWidth="1.2">
      <path d="M86 62C70 58 50 64 32 70v20c18-6 38-12 54-8z" fill="var(--muted)" opacity=".92" />
      <path d="M94 62c16-4 36 2 54 8v20c-18-6-38-12-54-8z" fill="var(--muted)" opacity=".92" />
    </g>
    <path d="M90 63v19" stroke="var(--border)" strokeWidth="1.6" />
    <path d="M40 78c12-3 24-5 36-3M40 84c12-3 24-5 36-3M104 75c12-2 24 0 36 3M104 81c12-2 24 0 36 3" stroke="var(--border)" strokeWidth="1.1" opacity=".7" fill="none" />
  </svg>
}

/** A winding highway climbing through layered buttes, marked by milestones. */
export function RouteArt() {
  return <svg {...artProps} data-art="route" viewBox="0 0 320 100">
    <rect width="320" height="100" fill="#3d2a67" />
    <Stars stars={[[46, 24, 1.3], [96, 32, 1], [150, 18, 1.2], [232, 24, 1], [286, 34, 1.4]]} />
    <circle cx="196" cy="46" r="20" fill="var(--accent)" opacity=".08" />
    <path d="M0 64 26 44 52 56 76 36 104 54 130 40 158 56 186 38 214 54 240 42 268 56 296 40 320 54v46H0Z" fill="var(--border)" opacity=".32" />
    <path d="M0 78 32 58 62 70 92 50 122 68 152 54 184 70 214 54 246 68 276 54 306 66 320 60v40H0Z" fill="var(--border)" opacity=".58" />
    <path d="M0 80h320v20H0Z" fill="var(--panel)" />
    <path d="M110 100C138 90 192 92 178 78S138 68 164 56C176 50 190 49 196 44" fill="none" stroke="var(--panel)" strokeWidth="14" strokeLinecap="round" />
    <path d="M110 100C138 90 192 92 178 78S138 68 164 56C176 50 190 49 196 44" fill="none" stroke="var(--muted)" strokeWidth="11" opacity=".26" strokeLinecap="round" />
    <path d="M110 100C138 90 192 92 178 78S138 68 164 56C176 50 190 49 196 44" fill="none" stroke="var(--accent)" strokeWidth="1.4" strokeDasharray="4 5" strokeLinecap="round" />
    <circle cx="146" cy="89" r="4" fill="var(--panel)" />
    <circle cx="146" cy="89" r="2.4" fill="var(--accent)" />
    <circle cx="184" cy="79" r="4" fill="var(--panel)" />
    <circle cx="184" cy="79" r="2.4" fill="var(--accent)" />
    <circle cx="156" cy="65" r="4" fill="var(--panel)" />
    <circle cx="156" cy="65" r="2.4" fill="var(--accent)" />
    <circle cx="192" cy="47" r="4" fill="var(--panel)" />
    <circle cx="192" cy="47" r="2.4" fill="var(--accent)" />
  </svg>
}

/** Calendar with a bolt: the daily mix. */
export function DailyChallengeIcon() {
  return <svg {...iconProps}>
    <rect x="3" y="5" width="18" height="16" rx="3" />
    <path d="M8 3v4m8-4v4M3 10h18" />
    <path d="M12.5 12.2 10.4 16h2.7l-.7 3.5 3.2-4.6h-2.6z" />
  </svg>
}

/** An open manual: the next lesson. */
export function NextLessonIcon() {
  return <svg {...iconProps}>
    <path d="M3 5.5h5.5A2.5 2.5 0 0 1 11 8v12a2.5 2.5 0 0 0-2.5-2.5H3zM21 5.5h-5.5A2.5 2.5 0 0 0 13 8v12a2.5 2.5 0 0 1 2.5-2.5H21z" />
    <path d="M15 9h3m-3 3h3" />
  </svg>
}

/** A route pin: the study route. */
export function RouteIcon() {
  return <svg {...iconProps}>
    <path d="M12 21s6.5-5.7 6.5-11a6.5 6.5 0 1 0-13 0C5.5 15.3 12 21 12 21z" />
    <circle cx="12" cy="10" r="2.4" />
  </svg>
}
