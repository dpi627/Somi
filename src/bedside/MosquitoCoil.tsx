import { Icon } from '../island/Icon'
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
  work?: boolean
  timerMinutes: TimerMinutes
  remainingSeconds: number | null
  /** The coil only smoulders while the music plays. */
  lit: boolean
  isOpen: boolean
  isDesktop: boolean
  sleepComputerOnEnd: boolean
  onToggle: () => void
}

/** The timer displays the live countdown and opens duration selection. */
export function MosquitoCoil({
  work,
  timerMinutes,
  remainingSeconds,
  lit,
  isOpen,
  isDesktop,
  sleepComputerOnEnd,
  onToggle,
}: MosquitoCoilProps) {
  const displayValue = timerMinutes === null ? '∞' : formatRemainingTime(remainingSeconds ?? timerMinutes * 60)
  const burning = timerMinutes !== null && lit

  return (
    <button
      type="button"
      data-timer-trigger="true"
      data-hotspot="coil"
      onClick={onToggle}
      aria-label={(work ? '工作計時器 ' : '睡眠計時器 ') + displayValue}
      aria-expanded={isOpen}
      aria-haspopup="dialog"
      aria-controls={isOpen ? 'somi-timer' : undefined}
      className="somi-hotspot bt-coil"
      data-burning={burning ? 'true' : undefined}
    >
      <Icon name="timer" />
      <span>
        <strong className="font-numeric">{displayValue}</strong>
        {isDesktop && sleepComputerOnEnd && (
          <span data-testid="desktop-sleep-indicator" role="img" aria-label="已啟用倒數結束後休眠" />
        )}
      </span>
    </button>
  )
}
