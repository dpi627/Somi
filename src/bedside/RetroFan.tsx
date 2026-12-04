import type { CSSProperties } from 'react'
import type { NoiseType } from '../types/somi'

export const NOISE_LABELS: Record<NoiseType, string> = { off: '關閉', pink: '粉紅噪音', brown: '布朗噪音' }
const KEY_ORDER: readonly NoiseType[] = ['off', 'pink', 'brown']

/** Seconds per blade turn: a lazy turn at a whisper, a little brisker as the bed is raised. */
export function fanSpinSeconds(level: number): number {
  return 3.2 - 2 * Math.max(0, Math.min(1, level))
}

interface RetroFanProps {
  noiseType: NoiseType
  noiseLevel: number
  /** Blades turn while the soft noise is actually sounding. */
  running: boolean
  open: boolean
  onToggle: () => void
}

/**
 * The soft noise bed as an old enamel desk fan with piano-key switches on its base: the pressed key shows off / pink /
 * brown, a little amber pilot lamp lights when a bed is on, and the blades turn with the level. Tapping it unfolds the
 * noise strip.
 */
export function RetroFan({ noiseType, noiseLevel, running, open, onToggle }: RetroFanProps) {
  const on = noiseType !== 'off'
  return (
    <button
      type="button"
      data-noise-trigger="true"
      onClick={onToggle}
      aria-label="柔和底噪微調"
      aria-description={NOISE_LABELS[noiseType]}
      aria-expanded={open}
      aria-haspopup="dialog"
      aria-controls={open ? 'somi-noise' : undefined}
      className="bt-object bt-fan"
      data-running={on && running ? 'true' : undefined}
      style={{ '--spin': `${fanSpinSeconds(noiseLevel).toFixed(2)}s` } as CSSProperties}
    >
      <svg viewBox="0 0 64 104" aria-hidden="true">
        <ellipse cx="33" cy="99" rx="26" ry="4.5" fill="#121735" opacity="0.45" />
        {/* base with piano keys */}
        <path d="M8 98L12 82Q32 78 52 82L56 98Z" fill="#5d7f8c" className="pc-cut" filter="url(#pc-card)" />
        {KEY_ORDER.map((key, i) => {
          const pressed = noiseType === key
          return (
            <rect
              key={key}
              x={17 + i * 10.5}
              y={pressed ? 88 : 86}
              width="8.5"
              height={pressed ? 6 : 8}
              rx="1.5"
              fill={pressed ? '#cdb687' : '#efdcae'}
              className="pc-cut"
            />
          )
        })}
        <circle cx="49" cy="88" r="2" fill={on ? '#f2b55e' : '#4a5f6a'} />
        {/* neck */}
        <path d="M30 82L30 58L36 58L36 82Z" fill="#4c6c78" className="pc-cut" />
        {/* the cage head */}
        <circle cx="33" cy="34" r="27" fill="#2c3b48" className="pc-cut" filter="url(#pc-card)" />
        <g className="bt-fan-blades">
          {[0, 120, 240].map((a) => (
            <path key={a} d="M33 34C26 24 26 14 33 11C40 14 40 24 33 34Z" fill="#efdcae" transform={`rotate(${a} 33 34)`} />
          ))}
        </g>
        <g fill="none" stroke="#9fb3c0" strokeWidth="1.1" opacity="0.85">
          <circle cx="33" cy="34" r="26" strokeWidth="2.2" stroke="#5d7f8c" />
          <circle cx="33" cy="34" r="18" />
          <circle cx="33" cy="34" r="10" />
          {Array.from({ length: 12 }, (_, i) => {
            const a = (i * Math.PI) / 6
            return <path key={i} d={`M${33 + Math.cos(a) * 6} ${34 + Math.sin(a) * 6}L${33 + Math.cos(a) * 26} ${34 + Math.sin(a) * 26}`} />
          })}
        </g>
        <circle cx="33" cy="34" r="5.5" fill="#5d7f8c" className="pc-cut" />
        <circle cx="33" cy="34" r="2.6" fill="#b4524a" />
      </svg>
      {on && <span data-testid="noise-active-indicator" aria-hidden="true" className="bt-pilot" />}
    </button>
  )
}
