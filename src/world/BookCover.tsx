import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { COVER_COPY } from '../data/copy'
import { FormosanBlackBear } from './animals'
import { Moon, Stars } from './pieces'

/** The cover swings over on its spine while the spread slides to the centre. */
export const COVER_TURN_MS = 900
/** The spread lies open: the camera dives into it and the pop-up behind starts to rise. */
export const COVER_REVEAL_MS = 800
/** The opening layer has faded out and is removed. */
export const COVER_OPEN_MS = 1600

/** How long one stir keeps `data-stir` set: long enough for its slowest piece (the escaping firefly, 2.2 s in world.css). */
export const STIR_MS = 2400
/** The book only stirs after this long without a pointer or key from the reader. */
export const STIR_IDLE_MS = 3000
/** `nextStirDelay` stays inside this range, so the first stir is never far away. */
export const STIR_DELAY_MIN_MS = 2000
export const STIR_DELAY_MAX_MS = 12000

type StirKind = 'peek' | 'firefly'

/**
 * How long the closed book rests before it stirs again: the rhythm that makes the cover feel inhabited.
 * `stirCount` is how many stirs have already happened; `random` is injectable for tests.
 * Must return a value in [STIR_DELAY_MIN_MS, STIR_DELAY_MAX_MS].
 */
export function nextStirDelay(stirCount: number, random: () => number = Math.random): number {
  // TODO(you): shape the rhythm. Placeholder: uniform over the whole range, ignoring stirCount.
  void stirCount
  return STIR_DELAY_MIN_MS + random() * (STIR_DELAY_MAX_MS - STIR_DELAY_MIN_MS)
}

interface BookCoverProps {
  reducedMotion: boolean
  /** Called inside the tap, so the audio context can be unlocked by the same gesture. */
  onOpen: () => void
  /** Called once the spread lies open and the camera starts to dive into it. */
  onReveal: () => void
  /** Called once the cover layer has faded away. */
  onGone: () => void
}

const COVER_TIMING = {
  '--cover-turn': `${COVER_TURN_MS}ms`,
  '--cover-reveal': `${COVER_REVEAL_MS}ms`,
  '--cover-open': `${COVER_OPEN_MS}ms`,
} as CSSProperties

/**
 * The way in: a dark room, a lamp clicking on, and the closed book lying on the desk: indigo cloth, the title
 * printed in cream, a sleeping bear cut from paper. Left alone, something inside nudges the cover open a crack and
 * warm light spills out. Tapping it turns the cover over on its spine; the camera dives into the open spread and
 * the night pop-up rises behind it.
 */
export function BookCover({ reducedMotion, onOpen, onReveal, onGone }: BookCoverProps) {
  const [opening, setOpening] = useState(false)
  const [stir, setStir] = useState<StirKind | null>(null)
  /** Wall-clock time of the reader's last pointer or key; 0 means none yet. */
  const lastActivityRef = useRef(0)
  const revealRef = useRef(onReveal)
  revealRef.current = onReveal
  const goneRef = useRef(onGone)
  goneRef.current = onGone

  useEffect(() => {
    if (!opening) return
    const reveal = window.setTimeout(() => revealRef.current(), reducedMotion ? 0 : COVER_REVEAL_MS)
    const gone = window.setTimeout(() => goneRef.current(), reducedMotion ? 0 : COVER_OPEN_MS)
    return () => {
      window.clearTimeout(reveal)
      window.clearTimeout(gone)
    }
  }, [opening, reducedMotion])

  // Life inside the closed book: an irregular nudge, only while nobody is reaching for it
  useEffect(() => {
    if (opening || reducedMotion) return
    let timer = 0
    let stirCount = 0
    const rest = () => {
      timer = window.setTimeout(stirIfQuiet, nextStirDelay(stirCount))
    }
    const stirIfQuiet = () => {
      if (Date.now() - lastActivityRef.current < STIR_IDLE_MS) {
        rest()
        return
      }
      setStir(stirCount % 3 === 2 ? 'firefly' : 'peek')
      timer = window.setTimeout(() => {
        setStir(null)
        stirCount += 1
        rest()
      }, STIR_MS)
    }
    rest()
    return () => {
      window.clearTimeout(timer)
      setStir(null)
    }
  }, [opening, reducedMotion])

  const markActivity = () => {
    lastActivityRef.current = Date.now()
  }

  const open = () => {
    if (opening) return
    setOpening(true)
    onOpen()
  }

  return (
    <div
      className="somi-cover"
      data-state={opening ? 'opening' : 'closed'}
      data-stir={stir ?? undefined}
      style={COVER_TIMING}
      onPointerMove={markActivity}
      onPointerDown={markActivity}
      onKeyDown={markActivity}
    >
      <div className="somi-cover-lamp" aria-hidden="true" />
      <button type="button" className="somi-cover-book" aria-label={COVER_COPY.openLabel} onClick={open}>
        <span className="somi-cover-body" aria-hidden="true">
          {/* the page block under the cover: the first page carries a small ink print, like a frontispiece */}
          <span className="somi-cover-pages">
            <svg viewBox="0 0 240 320">
              <g fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round">
                <path d="M128 119.5A22 22 0 1 0 128 160.5A21 21 0 0 1 128 119.5Z" strokeOpacity="0.6" strokeWidth="1.4" />
                <path d="M92 196H148" strokeOpacity="0.3" strokeWidth="1" />
              </g>
              <g fill="currentColor" fillOpacity="0.45">
                <circle cx="150" cy="112" r="1.6" />
                <circle cx="160" cy="132" r="1.1" />
                <circle cx="88" cy="124" r="1.3" />
              </g>
            </svg>
          </span>
          <span className="somi-cover-glow" />
          <span className="somi-cover-board">
            <span className="somi-cover-face pc-fibre-host">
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
              {/* the fore-edge catching the light from inside when the cover lifts */}
              <span className="somi-cover-rim" />
            </span>
            <span className="somi-cover-endpaper" />
          </span>
          <span className="somi-cover-firefly" />
        </span>
      </button>
      <p className="somi-cover-hint" aria-hidden="true">
        {COVER_COPY.hint}
      </p>
    </div>
  )
}
