import { useEffect, useRef, useState } from 'react'
import { COVER_COPY } from '../data/copy'
import type { CoverStir } from '../scene3d/contract'
import { COVER_OPEN_MS, COVER_REVEAL_MS, STIR_DELAY_MAX_MS, STIR_DELAY_MIN_MS, STIR_IDLE_MS, STIR_MS } from '../scene3d/timings'

export { COVER_OPEN_MS, COVER_REVEAL_MS, COVER_TURN_MS, STIR_DELAY_MAX_MS, STIR_DELAY_MIN_MS, STIR_IDLE_MS, STIR_MS } from '../scene3d/timings'

type StirKind = Exclude<CoverStir, null>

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
  /** Called once the cover stands open and the scene starts to rise. */
  onReveal: () => void
  /** Called once the opening is over. */
  onGone: () => void
  /** The 3D book follows the cover's state: closed, stirring, opening. */
  onStateChange?: (state: { opening: boolean; stir: CoverStir }) => void
}

/**
 * The way in: the closed book lying on the night desk. Left alone, something inside nudges the cover open a crack and
 * warm light spills out. Tapping it turns the cover over on its spine and the night pop-up rises. The book itself is
 * drawn by the desk world; this is its state machine and the transparent button laid over it.
 */
export function BookCover({ reducedMotion, onOpen, onReveal, onGone, onStateChange }: BookCoverProps) {
  const [opening, setOpening] = useState(false)
  const [stir, setStir] = useState<StirKind | null>(null)
  /** Wall-clock time of the reader's last pointer or key; 0 means none yet. */
  const lastActivityRef = useRef(0)
  const revealRef = useRef(onReveal)
  revealRef.current = onReveal
  const goneRef = useRef(onGone)
  goneRef.current = onGone
  const stateRef = useRef(onStateChange)
  stateRef.current = onStateChange

  useEffect(() => {
    stateRef.current?.({ opening, stir })
  }, [opening, stir])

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
      onPointerMove={markActivity}
      onPointerDown={markActivity}
      onKeyDown={markActivity}
    >
      <button
        type="button"
        className="somi-hotspot somi-cover-book"
        data-hotspot="cover"
        aria-label={COVER_COPY.openLabel}
        aria-describedby="somi-cover-hint"
        onClick={open}
      />
      <p id="somi-cover-hint" className="sr-only">
        {COVER_COPY.title} · {COVER_COPY.subtitle} · {COVER_COPY.hint}
      </p>
    </div>
  )
}
