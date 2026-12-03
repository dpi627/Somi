import gsap from 'gsap'
import { useEffect, useRef, type MouseEvent, type PointerEvent, type TouchEvent } from 'react'
import { ORB_HINTS } from '../data/copy'
import { usePrefersReducedMotion } from '../hooks/usePrefersReducedMotion'
import type { AppStatus } from '../types/somi'

const SWIPE_THRESHOLD_PX = 48

export interface BreathingOrbProps {
  status: AppStatus
  accentColor: string
  auraSecondary: string
  trackLabel: string
  reducedMotion?: boolean
  onToggle: () => void
  onSwipePrev?: () => void
  onSwipeNext?: () => void
}

function hexToRgba(hex: string, alpha: number): string {
  const cleaned = hex.replace('#', '')
  const r = Number.parseInt(cleaned.slice(0, 2), 16)
  const g = Number.parseInt(cleaned.slice(2, 4), 16)
  const b = Number.parseInt(cleaned.slice(4, 6), 16)
  if ([r, g, b].some(Number.isNaN)) {
    return `rgba(201, 169, 126, ${alpha})`
  }
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

export function BreathingOrb({
  status,
  accentColor,
  auraSecondary,
  trackLabel,
  reducedMotion,
  onToggle,
  onSwipePrev,
  onSwipeNext,
}: BreathingOrbProps) {
  const detectedReducedMotion = usePrefersReducedMotion()
  const isReducedMotion = reducedMotion ?? detectedReducedMotion
  const coreRef = useRef<HTMLSpanElement>(null)
  const gestureRef = useRef<{
    active: boolean
    source: 'pointer' | 'touch' | null
    pointerId: number | null
    startX: number
    startY: number
    suppressNextClick: boolean
    suppressTimer: ReturnType<typeof setTimeout> | null
  }>({
    active: false,
    source: null,
    pointerId: null,
    startX: 0,
    startY: 0,
    suppressNextClick: false,
    suppressTimer: null,
  })

  useEffect(() => {
    const gesture = gestureRef.current
    return () => {
      if (gesture.suppressTimer !== null) {
        clearTimeout(gesture.suppressTimer)
        gesture.suppressTimer = null
      }
    }
  }, [])

  const isPlaying = status === 'playing' || status === 'zen'
  const isZen = status === 'zen'
  const isLoading = status === 'loading'
  const isCompleted = status === 'completed'

  const clearSuppressTimer = () => {
    const gesture = gestureRef.current
    if (gesture.suppressTimer !== null) {
      clearTimeout(gesture.suppressTimer)
      gesture.suppressTimer = null
    }
  }

  const armClickSuppression = () => {
    const gesture = gestureRef.current
    clearSuppressTimer()
    gesture.suppressNextClick = true
    gesture.suppressTimer = setTimeout(() => {
      gesture.suppressNextClick = false
      gesture.suppressTimer = null
    }, 400)
  }

  const completeSwipe = (endX: number, endY: number) => {
    const gesture = gestureRef.current
    const dx = endX - gesture.startX
    const dy = endY - gesture.startY
    gesture.active = false
    gesture.source = null
    gesture.pointerId = null

    if (Math.abs(dx) >= SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy)) {
      const handler = dx < 0 ? onSwipeNext : onSwipePrev
      if (handler) {
        armClickSuppression()
        handler()
      }
    }
  }

  const startGesture = (
    source: 'pointer' | 'touch',
    startX: number,
    startY: number,
    pointerId: number | null,
  ) => {
    const gesture = gestureRef.current
    clearSuppressTimer()
    gesture.suppressNextClick = false
    if (gesture.active && gesture.source !== source) return false

    gesture.active = true
    gesture.source = source
    gesture.pointerId = pointerId
    gesture.startX = startX
    gesture.startY = startY
    return true
  }

  const cancelGesture = (source: 'pointer' | 'touch') => {
    const gesture = gestureRef.current
    if (gesture.source === source) {
      gesture.active = false
      gesture.source = null
      gesture.pointerId = null
    }
  }

  const handlePointerDown = (event: PointerEvent<HTMLButtonElement>) => {
    if (event.button !== undefined && event.button !== 0) return
    if (!startGesture('pointer', event.clientX, event.clientY, event.pointerId ?? null)) return
    try {
      event.currentTarget.setPointerCapture?.(event.pointerId)
    } catch {
      // Ignore synthetic pointer events without an active browser pointerId
    }
  }

  const handlePointerUp = (event: PointerEvent<HTMLButtonElement>) => {
    const gesture = gestureRef.current
    if (!gesture.active || gesture.source !== 'pointer') return
    if (gesture.pointerId !== null && event.pointerId !== gesture.pointerId) return
    completeSwipe(event.clientX, event.clientY)
  }

  const handlePointerCancel = () => cancelGesture('pointer')

  const handleTouchStart = (event: TouchEvent<HTMLButtonElement>) => {
    const touch = event.touches?.[0] ?? event.changedTouches?.[0]
    if (!touch) return
    startGesture('touch', touch.clientX, touch.clientY, null)
  }

  const handleTouchEnd = (event: TouchEvent<HTMLButtonElement>) => {
    const gesture = gestureRef.current
    if (!gesture.active || gesture.source !== 'touch') return
    const touch = event.changedTouches?.[0]
    if (!touch) return
    completeSwipe(touch.clientX, touch.clientY)
  }

  const handleTouchCancel = () => cancelGesture('touch')

  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    const gesture = gestureRef.current
    if (gesture.suppressNextClick) {
      clearSuppressTimer()
      gesture.suppressNextClick = false
      event.preventDefault()
      event.stopPropagation()
      return
    }
    onToggle()
  }

  useEffect(() => {
    const core = coreRef.current
    if (!core) return

    const ctx = gsap.context(() => {
      if (isPlaying) {
        if (isReducedMotion) {
          gsap.set(core, { scale: 1, opacity: 1 })
          const tl = gsap.timeline({ repeat: -1 })
          tl.to(core, { opacity: 0.85, duration: 4, ease: 'sine.inOut' })
          tl.to(core, { opacity: 1, duration: 6, ease: 'sine.inOut' })
        } else {
          gsap.set(core, { scale: 1, opacity: 1 })
          const tl = gsap.timeline({ repeat: -1 })
          tl.to(core, { scale: 1.07, duration: 4, ease: 'sine.inOut' })
          tl.to(core, { scale: 1, duration: 6, ease: 'sine.inOut' })
        }
      } else {
        gsap.set(core, { scale: 1, opacity: isCompleted ? 0.55 : 1 })
      }
    }, core)

    return () => {
      ctx.revert()
    }
  }, [isPlaying, isCompleted, isReducedMotion])

  const eyeState = isZen ? 'hidden' : isPlaying ? 'closed' : 'open'

  const ariaLabel = isPlaying
    ? `暫停播放 ${trackLabel}`
    : isLoading
      ? `正在準備 ${trackLabel}`
      : isCompleted
        ? ORB_HINTS.completed
        : ORB_HINTS.idle

  const outerGradient = `radial-gradient(circle at 50% 50%, ${hexToRgba(accentColor, isCompleted ? 0.16 : 0.28)} 0%, ${hexToRgba(accentColor, isCompleted ? 0.08 : 0.14)} 42%, ${hexToRgba(auraSecondary, 0.06)} 68%, rgba(8, 10, 15, 0) 100%)`
  const coreGradient = `radial-gradient(circle at 48% 44%, ${hexToRgba(accentColor, isCompleted ? 0.2 : 0.36)} 0%, ${hexToRgba(accentColor, 0.14)} 52%, ${hexToRgba(auraSecondary, 0.06)} 78%, rgba(8, 10, 15, 0) 100%)`

  return (
    <button
      type="button"
      onClick={handleClick}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerCancel}
      onTouchStart={handleTouchStart}
      onTouchEnd={handleTouchEnd}
      onTouchCancel={handleTouchCancel}
      aria-label={ariaLabel}
      aria-pressed={isPlaying}
      data-status={status}
      data-orb-button="true"
      data-reduced-motion={isReducedMotion ? 'true' : 'false'}
      className="group relative flex items-center justify-center rounded-full w-[58vw] h-[58vw] min-w-[200px] min-h-[200px] max-w-[280px] max-h-[280px] md:w-[260px] md:h-[260px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(220,224,234,0.28)] cursor-pointer select-none touch-pan-y"
    >
      {isLoading && (
        <span
          aria-hidden="true"
          data-testid="orb-loading-ripple"
          className="pointer-events-none absolute inset-0"
        >
          <span
            className={`orb-loading-ripple ${isReducedMotion ? 'orb-loading-ripple--reduced ' : ''}absolute inset-0 rounded-full`}
            style={{
              border: `1px solid ${hexToRgba(accentColor, 0.35)}`,
            }}
          />
          <span
            className={`orb-loading-ripple ${isReducedMotion ? 'orb-loading-ripple--reduced ' : ''}absolute -inset-3 rounded-full`}
            style={{
              border: `1px solid ${hexToRgba(accentColor, 0.22)}`,
              animationDelay: '1.8s',
            }}
          />
        </span>
      )}

      <span
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 rounded-full transition-opacity duration-[1200ms]"
        style={{
          background: outerGradient,
          opacity: isCompleted ? 0.45 : 1,
        }}
      />

      <span
        ref={coreRef}
        data-testid="orb-core"
        className="relative flex items-center justify-center w-[72%] h-[72%] rounded-full"
        style={{
          background: coreGradient,
          opacity: isCompleted ? 0.55 : 1,
          transition: 'background 1200ms ease-in-out',
        }}
      >
        <svg
          data-eyes={eyeState}
          aria-hidden="true"
          viewBox="0 0 80 28"
          fill="none"
          className={`w-20 h-7 transition-opacity ${isZen ? 'duration-[1400ms]' : 'duration-[600ms]'}`}
          style={{
            color: 'rgba(235, 228, 216, 0.44)',
            opacity: isZen ? 0 : 1,
          }}
        >
          {isPlaying ? (
            <>
              <path
                d="M12 13C15.5 18.5 24.5 18.5 28 13"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M52 13C55.5 18.5 64.5 18.5 68 13"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </>
          ) : (
            <>
              <path
                d="M12 16C15.5 10.5 24.5 10.5 28 16"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M52 16C55.5 10.5 64.5 10.5 68 16"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </>
          )}
        </svg>
      </span>
    </button>
  )
}
