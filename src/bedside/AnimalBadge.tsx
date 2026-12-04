import type { TrackId } from '../types/somi'

/**
 * Cut-paper animal faces for record labels and sleeves: 2-3 layers each, a thin cut line, no outline glow and no text,
 * recognisable at about 32 px. Drawn in a 40 x 40 box centred on the origin.
 */
const INK = '#2b1d17'

function SleepyEyes({ at }: { at: [number, number][] }) {
  return (
    <g fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round">
      {at.map(([x, y]) => (
        <path key={`${x},${y}`} d={`M${x - 2.6} ${y}Q${x} ${y + 2.2} ${x + 2.6} ${y}`} />
      ))}
    </g>
  )
}

export function AnimalBadge({ trackId }: { trackId: TrackId }) {
  switch (trackId) {
    case 'cloud-forest':
      return (
        <g className="pc-cut">
          <circle cx="-10" cy="-10" r="6" fill="#2e2833" />
          <circle cx="10" cy="-10" r="6" fill="#2e2833" />
          <circle cx="0" cy="1" r="15" fill="#2e2833" />
          <ellipse cx="0" cy="6" rx="7.5" ry="5.5" fill="#c9a27a" />
          <ellipse cx="0" cy="3.4" rx="2.4" ry="1.7" fill={INK} />
          <SleepyEyes at={[[-6, -2], [6, -2]]} />
          <path d="M-6 13L0 17L6 13L4 12L0 14.5L-4 12Z" fill="#efdcae" />
        </g>
      )
    case 'firefly-creek':
      return (
        <g className="pc-cut">
          <circle cx="-8" cy="-9" r="6.5" fill="#78a35b" />
          <circle cx="8" cy="-9" r="6.5" fill="#78a35b" />
          <path d="M-16 6C-17 -6 -8 -10 0 -10C8 -10 17 -6 16 6C10 12 -10 12 -16 6Z" fill="#78a35b" />
          <path d="M-8 6C-8 2 -4 0 0 0C4 0 8 2 8 6C4 9 -4 9 -8 6Z" fill="#e6d79a" />
          <SleepyEyes at={[[-8, -9], [8, -9]]} />
          <circle cx="-11" cy="1" r="2" fill="#e7948a" opacity="0.7" />
          <circle cx="11" cy="1" r="2" fill="#e7948a" opacity="0.7" />
        </g>
      )
    case 'moon-tide':
      return (
        <g className="pc-cut">
          <path d="M-17 4C-12 -10 6 -14 16 -6C19 -3 18 2 14 4C4 8 -8 8 -17 4Z" fill="#e3a6a0" />
          <path d="M-17 4C-21 3 -24 4 -24 6C-21 7 -18 7 -15 6Z" fill="#e3a6a0" />
          <path d="M-12 5C-2 8 8 7 14 4C8 9 -4 10 -12 5Z" fill="#f1c9bd" />
          <path d="M2 -12C4 -18 8 -18 10 -17C7 -15 7 -12 8 -10Z" fill="#d48f8b" />
          <SleepyEyes at={[[-9, -1]]} />
        </g>
      )
    case 'bamboo-rain':
      return (
        <g className="pc-cut">
          <path d="M4 4C12 6 20 12 22 16C16 16 8 12 2 8Z" fill="#4f78b5" />
          <path d="M-12 10C-14 -2 -6 -8 4 -6C12 -4 14 4 10 10C4 14 -8 14 -12 10Z" fill="#4f78b5" />
          <circle cx="-4" cy="-8" r="8" fill="#2b2633" />
          <path d="M-11 -6L-19 -4L-11 -2Z" fill="#b4524a" />
          <SleepyEyes at={[[-3, -9]]} />
        </g>
      )
    case 'starry-paddies':
      return (
        <g className="pc-cut">
          <path d="M-14 12C-18 -4 -6 -16 6 -15C16 -14 20 -4 17 6C15 11 12 12 8 12Z" fill="url(#pc-scales)" />
          <path d="M-18 6C-19 0 -14 -3 -9 -3C-4 -3 -2 1 -3 5C-6 9 -15 10 -18 6Z" fill="#c9a27a" />
          <circle cx="-17" cy="5" r="1.2" fill={INK} />
          <SleepyEyes at={[[-9, 1]]} />
        </g>
      )
  }
}
