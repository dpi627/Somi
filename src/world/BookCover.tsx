import { useEffect, useRef, useState, type PointerEvent } from 'react'
import { COVER_COPY } from '../data/copy'
import { COVER_OPEN_MS, COVER_REVEAL_MS, STIR_DELAY_MAX_MS, STIR_DELAY_MIN_MS, STIR_IDLE_MS, STIR_MS } from '../scene3d/timings'

export { COVER_OPEN_MS, COVER_REVEAL_MS, STIR_DELAY_MAX_MS, STIR_DELAY_MIN_MS, STIR_IDLE_MS, STIR_MS } from '../scene3d/timings'

/**
 * How long the shut book rests before it stirs again: the rhythm that makes it feel inhabited, and the place to tune it.
 * `stirCount` is how many stirs have already happened; `random` is injectable for tests.
 * Must return a value in [STIR_DELAY_MIN_MS, STIR_DELAY_MAX_MS].
 *
 * Whoever has just shut the book sees it wake soon after. From then on the rests vary, so it never ticks like a clock.
 */
export function nextStirDelay(stirCount: number, random: () => number = Math.random): number {
  if (stirCount === 0) return 3000
  return STIR_DELAY_MIN_MS + random() * (STIR_DELAY_MAX_MS - STIR_DELAY_MIN_MS)
}

/** What the 3D book draws of the cover: opening, stirring on its own, or held down and about to open. */
export interface CoverState {
  opening: boolean
  stirring: boolean
  pressed: boolean
}

interface BookCoverProps {
  reducedMotion: boolean
  /** Take keyboard focus on mount: the reader has just closed the book and is back at its cover. */
  focusOnMount?: boolean
  /** Called inside the tap, so the audio context can be unlocked by the same gesture. */
  onOpen: () => void
  /** Called once the cover stands open and the scene starts to rise. */
  onReveal: () => void
  /** Called once the opening is over. */
  onGone: () => void
  /** The 3D book follows the cover's state: closed, stirring, pressed, opening. */
  onStateChange?: (state: CoverState) => void
}

/**
 * The way back in: the shut book, its clasp fastened and a bear asleep on the cover. Left alone it shakes now and then,
 * light and gold dust escape from its pages and the bear looks up. Pressing it makes the light swell, about to open;
 * sliding off lets it settle again, and only letting go on the book undoes the clasp and opens the cover. The book
 * itself is drawn by the desk world; this is its state machine and the transparent button laid over it.
 */
export function BookCover({ reducedMotion, focusOnMount = false, onOpen, onReveal, onGone, onStateChange }: BookCoverProps) {
  const [opening, setOpening] = useState(false)
  const [stirring, setStirring] = useState(false)
  const [pressed, setPressed] = useState(false)
  /** The press began on the book: sliding back onto it with the button still down presses it again. */
  const pressOriginRef = useRef(false)
  const buttonRef = useRef<HTMLButtonElement>(null)
  /** Wall-clock time of the reader's last pointer or key; 0 means none yet. */
  const lastActivityRef = useRef(0)
  const revealRef = useRef(onReveal)
  revealRef.current = onReveal
  const goneRef = useRef(onGone)
  goneRef.current = onGone
  const stateRef = useRef(onStateChange)
  stateRef.current = onStateChange

  useEffect(() => {
    stateRef.current?.({ opening, stirring, pressed: pressed && !opening })
  }, [opening, stirring, pressed])

  // The hotspot stays hidden until the world has placed it over the book (a frame or two): keep trying until it holds
  useEffect(() => {
    if (!focusOnMount) return
    let frame = 0
    let tries = 0
    const tryFocus = () => {
      const button = buttonRef.current
      if (!button) return
      button.focus({ preventScroll: true })
      if (document.activeElement !== button && tries++ < 90) frame = requestAnimationFrame(tryFocus)
    }
    tryFocus()
    return () => cancelAnimationFrame(frame)
  }, [focusOnMount])

  useEffect(() => {
    if (!opening) return
    const reveal = window.setTimeout(() => revealRef.current(), reducedMotion ? 0 : COVER_REVEAL_MS)
    const gone = window.setTimeout(() => goneRef.current(), reducedMotion ? 0 : COVER_OPEN_MS)
    return () => {
      window.clearTimeout(reveal)
      window.clearTimeout(gone)
    }
  }, [opening, reducedMotion])

  // Life inside the shut book: an irregular shake, only while nobody is reaching for it
  useEffect(() => {
    if (opening || reducedMotion) return
    let timer = 0
    let stirCount = 0
    const rest = () => {
      timer = window.setTimeout(stirIfQuiet, nextStirDelay(stirCount))
    }
    const stirIfQuiet = () => {
      const wait = lastActivityRef.current + STIR_IDLE_MS - Date.now()
      if (wait > 0) {
        timer = window.setTimeout(stirIfQuiet, wait)
        return
      }
      setStirring(true)
      timer = window.setTimeout(() => {
        setStirring(false)
        stirCount += 1
        rest()
      }, STIR_MS)
    }
    rest()
    return () => {
      window.clearTimeout(timer)
      setStirring(false)
    }
  }, [opening, reducedMotion])

  const markActivity = () => {
    lastActivityRef.current = Date.now()
  }

  const open = () => {
    if (opening) return
    pressOriginRef.current = false
    setOpening(true)
    onOpen()
  }

  const press = (event: PointerEvent<HTMLButtonElement>) => {
    markActivity()
    if (opening || event.isPrimary === false || (event.button !== undefined && event.button !== 0)) return
    // a touch holds on to its pointer: let go of it, so sliding off the book is noticed (pointerleave) as with a mouse
    const target = event.currentTarget
    if (target.hasPointerCapture?.(event.pointerId)) target.releasePointerCapture(event.pointerId)
    pressOriginRef.current = true
    setPressed(true)
  }

  const reenter = (event: PointerEvent<HTMLButtonElement>) => {
    if (pressOriginRef.current && (event.buttons & 1) === 1) setPressed(true)
  }

  // Sliding off lets the cover fall shut; letting go on the book opens it (the click that follows in the same task)
  const slideOff = () => setPressed(false)
  const letGo = () => {
    pressOriginRef.current = false
    setPressed(false)
  }

  return (
    <div
      className="somi-cover"
      data-state={opening ? 'opening' : 'closed'}
      data-stirring={stirring ? 'true' : undefined}
      data-pressed={pressed && !opening ? 'true' : undefined}
      onPointerMove={markActivity}
      onPointerDown={markActivity}
      onKeyDown={markActivity}
    >
      <button
        ref={buttonRef}
        type="button"
        className="somi-hotspot somi-cover-book"
        data-hotspot="cover"
        aria-label={COVER_COPY.openLabel}
        aria-describedby="somi-cover-hint"
        onPointerDown={press}
        onPointerEnter={reenter}
        onPointerLeave={slideOff}
        onPointerUp={letGo}
        onPointerCancel={letGo}
        onClick={open}
      ><span>{COVER_COPY.hint}</span></button>
      <p id="somi-cover-hint" className="sr-only">
        {COVER_COPY.title} · {COVER_COPY.subtitle} · {COVER_COPY.hint}
      </p>
    </div>
  )
}
