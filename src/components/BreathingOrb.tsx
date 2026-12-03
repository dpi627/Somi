import gsap from 'gsap'
import { useEffect, useRef } from 'react'
import { ORB_HINTS } from '../data/copy'
import type { AppStatus } from '../types/somi'

export interface BreathingOrbProps {
  status: AppStatus
  accentColor: string
  auraSecondary: string
  trackLabel: string
  onToggle: () => void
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

function prefersReducedMotion(): boolean {
  return (
    typeof window !== 'undefined' &&
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches
  )
}

export function BreathingOrb({
  status,
  accentColor,
  auraSecondary,
  trackLabel,
  onToggle,
}: BreathingOrbProps) {
  const coreRef = useRef<HTMLSpanElement>(null)
  const isPlaying = status === 'playing' || status === 'zen'
  const isZen = status === 'zen'
  const isLoading = status === 'loading'
  const isCompleted = status === 'completed'

  useEffect(() => {
    const core = coreRef.current
    if (!core) return

    const reducedMotion = prefersReducedMotion()

    const ctx = gsap.context(() => {
      if (isPlaying) {
        if (reducedMotion) {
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
        gsap.set(core, { scale: 1, opacity: 1 })
      }
    }, core)

    return () => {
      ctx.revert()
    }
  }, [isPlaying])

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
      onClick={onToggle}
      aria-label={ariaLabel}
      aria-pressed={isPlaying}
      data-status={status}
      className="group relative flex items-center justify-center rounded-full w-[58vw] h-[58vw] min-w-[200px] min-h-[200px] max-w-[280px] max-h-[280px] md:w-[260px] md:h-[260px] focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(220,224,234,0.28)] cursor-pointer select-none touch-pan-y"
    >
      {isLoading && (
        <span
          aria-hidden="true"
          className="orb-loading-ripple pointer-events-none absolute inset-0 rounded-full"
          style={{
            border: `1px solid ${hexToRgba(accentColor, 0.35)}`,
          }}
        />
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
          className="w-20 h-7 transition-opacity duration-700"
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
