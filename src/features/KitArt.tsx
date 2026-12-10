import './story.css'

/**
 * Patch and notebook drawings for the field kit. They are small and used by
 * Progress as well as Story Mode, so they stay separate from the heavy story
 * scene art in StoryArt.tsx (#128).
 */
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
