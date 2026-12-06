import type { TimerMinutes } from '../types/somi'
import { clamp01 } from '../utils/colorAndMath'

export function formatRemainingTime(seconds: number | null): string {
  if (seconds === null) return '∞'
  const safeSeconds = Math.max(0, Math.floor(seconds))
  const minutes = Math.floor(safeSeconds / 60)
  const secs = safeSeconds % 60
  return String(minutes).padStart(2, '0') + ':' + String(secs).padStart(2, '0')
}

/** How much of the coil has burnt: 0 with the whole countdown ahead, 1 when it reaches the centre. */
export function coilBurnFraction(timerMinutes: TimerMinutes, remainingSeconds: number | null): number {
  if (timerMinutes === null) return 0
  const total = timerMinutes * 60
  const remaining = remainingSeconds ?? total
  return clamp01(1 - remaining / total)
}

interface MosquitoCoilProps {
  timerMinutes: TimerMinutes
  remainingSeconds: number | null
  /** The coil only smoulders while the music plays. */
  lit: boolean
  isOpen: boolean
  isDesktop: boolean
  sleepComputerOnEnd: boolean
  onToggle: () => void
}

/**
 * The sleep timer as a green mosquito coil on a tin stand, drawn by the desk world: lit, its ember creeps from the
 * outer end toward the centre with the countdown, leaving pale ash, and a thread of smoke rises. How much ash there is
 * says how long is left; the time itself is only spoken to screen readers. Tapping it unfolds the timer strip.
 */
export function MosquitoCoil({ timerMinutes, remainingSeconds, lit, isOpen, isDesktop, sleepComputerOnEnd, onToggle }: MosquitoCoilProps) {
  const displayValue = timerMinutes === null ? '∞' : formatRemainingTime(remainingSeconds ?? timerMinutes * 60)
  const burning = timerMinutes !== null && lit

  return (
    <button
      type="button"
      data-timer-trigger="true"
      data-hotspot="coil"
      onClick={onToggle}
      aria-label={'睡眠計時器 ' + displayValue}
      aria-expanded={isOpen}
      aria-haspopup="dialog"
      aria-controls={isOpen ? 'somi-timer' : undefined}
      className="somi-hotspot bt-coil"
      data-burning={burning ? 'true' : undefined}
    >
      <span className="sr-only">
        <strong className="font-numeric">{displayValue}</strong>
        {isDesktop && sleepComputerOnEnd && (
          <span data-testid="desktop-sleep-indicator" role="img" aria-label="已啟用倒數結束後休眠" />
        )}
      </span>
    </button>
  )
}
