import { useEffect, useRef, useState } from 'react'
import { COVER_COPY } from '../data/copy'
import { FormosanBlackBear } from './animals'
import { Moon, Stars } from './pieces'

/** The cover swings open on its spine over this long, then the opening layer is removed. */
export const COVER_OPEN_MS = 1100

interface BookCoverProps {
  reducedMotion: boolean
  /** Called inside the tap, so the audio context can be unlocked by the same gesture. */
  onOpen: () => void
  /** Called once the cover has swung away. */
  onGone: () => void
}

/**
 * The way in: a dark room, a lamp clicking on, and the closed book lying on the desk: indigo cloth, the title
 * printed in cream, a sleeping bear cut from paper. Tapping it swings the cover open on its spine and the night
 * spread rises behind it.
 */
export function BookCover({ reducedMotion, onOpen, onGone }: BookCoverProps) {
  const [opening, setOpening] = useState(false)
  const goneRef = useRef(onGone)
  goneRef.current = onGone

  useEffect(() => {
    if (!opening) return
    const timeout = window.setTimeout(() => goneRef.current(), reducedMotion ? 0 : COVER_OPEN_MS)
    return () => window.clearTimeout(timeout)
  }, [opening, reducedMotion])

  const open = () => {
    if (opening) return
    setOpening(true)
    onOpen()
  }

  return (
    <div className="somi-cover" data-state={opening ? 'opening' : 'closed'}>
      <div className="somi-cover-lamp" aria-hidden="true" />
      <button type="button" className="somi-cover-book" aria-label={COVER_COPY.openLabel} onClick={open}>
        <span className="somi-cover-board pc-fibre-host" aria-hidden="true">
          <svg viewBox="0 0 240 320">
            <rect x="0" y="0" width="240" height="320" rx="6" fill="#26324f" />
            <rect x="0" y="0" width="16" height="320" rx="4" fill="#1e2842" />
            <path d="M16 0L16 320" stroke="#121735" strokeOpacity="0.6" strokeWidth="2" />
            <rect x="30" y="16" width="196" height="288" rx="3" fill="url(#pc-grille)" opacity="0.4" />
            <rect x="40" y="26" width="176" height="268" rx="2" fill="#26324f" />
            <rect x="40" y="26" width="176" height="268" rx="2" fill="none" stroke="#efdcae" strokeOpacity="0.45" />
            <Stars seed={77} count={9} x0={52} y0={40} x1={204} y1={130} twinkle={4} />
            <Moon x={176} y={70} r={14} />
            <path d="M44 290L44 238C80 222 130 220 168 228C190 232 204 240 212 244L212 290Z" fill="#2f4a48" />
            <g transform="translate(128 262) scale(0.9)" filter="url(#pc-card)">
              <FormosanBlackBear />
            </g>
          </svg>
          <span className="somi-cover-title">{COVER_COPY.title}</span>
          <span className="somi-cover-subtitle">{COVER_COPY.subtitle}</span>
        </span>
      </button>
      <p className="somi-cover-hint" aria-hidden="true">
        {COVER_COPY.hint}
      </p>
    </div>
  )
}
