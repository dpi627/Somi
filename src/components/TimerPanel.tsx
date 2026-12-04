import type { TimerMinutes } from '../types/somi'
import { ResponsiveOverlay, type OverlayPlacement } from './ResponsiveOverlay'

export const TIMER_OPTIONS: readonly { value: TimerMinutes; label: string }[] = [
  { value: 15, label: '15 分' },
  { value: 30, label: '30 分' },
  { value: 45, label: '45 分' },
  { value: 60, label: '60 分' },
  { value: null, label: '無限' },
]

export function formatRemainingTime(seconds: number | null): string {
  if (seconds === null) return '∞'
  const safeSeconds = Math.max(0, Math.floor(seconds))
  const minutes = Math.floor(safeSeconds / 60)
  const secs = safeSeconds % 60
  return String(minutes).padStart(2, '0') + ':' + String(secs).padStart(2, '0')
}

interface TimerTriggerButtonProps {
  timerMinutes: TimerMinutes
  remainingSeconds: number | null
  isOpen: boolean
  isDesktop: boolean
  sleepComputerOnEnd: boolean
  accentColor: string
  onToggle: () => void
}

export function TimerTriggerButton({
  timerMinutes,
  remainingSeconds,
  isOpen,
  isDesktop,
  sleepComputerOnEnd,
  accentColor,
  onToggle,
}: TimerTriggerButtonProps) {
  const displayValue = timerMinutes === null ? '∞' : formatRemainingTime(remainingSeconds ?? timerMinutes * 60)
  return (
    <button
      type="button"
      data-timer-trigger="true"
      onClick={onToggle}
      aria-label={'睡眠計時器 ' + displayValue}
      aria-expanded={isOpen}
      aria-haspopup="dialog"
      aria-controls={isOpen ? 'somi-timer' : undefined}
      className="somi-control somi-action"
    >
      <span className="somi-action-label">
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
          <path d="M15.6 12.7A6.5 6.5 0 0 1 7.3 4.4a6.5 6.5 0 1 0 8.3 8.3Z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
        計時器
      </span>
      <strong className="font-numeric">{displayValue}</strong>
      {isDesktop && sleepComputerOnEnd && (
        <span data-testid="desktop-sleep-indicator" role="img" aria-label="已啟用倒數結束後休眠" title="倒數結束後讓電腦進入休眠" className="somi-action-indicator" style={{ color: accentColor }}>
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none">
            <path d="M8 2.25v4.5M4.75 4.2a5.25 5.25 0 1 0 6.5 0" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
          </svg>
        </span>
      )}
    </button>
  )
}

interface TimerPanelProps {
  open: boolean
  placement: OverlayPlacement
  onClose: () => void
  timerMinutes: TimerMinutes
  onSelectTimer: (minutes: TimerMinutes) => void
  isDesktop: boolean
  sleepComputerOnEnd: boolean
  onToggleSleepComputer: () => void
}

export function TimerPanel({
  open,
  placement,
  onClose,
  timerMinutes,
  onSelectTimer,
  isDesktop,
  sleepComputerOnEnd,
  onToggleSleepComputer,
}: TimerPanelProps) {
  return (
    <ResponsiveOverlay
      id="somi-timer"
      open={open}
      placement={placement}
      onClose={onClose}
      ariaLabel="睡眠計時器"
      triggerSelector="[data-timer-trigger]"
    >
      <div role="group" aria-label="睡眠計時長度" className="somi-options">
        {TIMER_OPTIONS.map((option) => (
          <button
            key={option.label}
            type="button"
            aria-pressed={timerMinutes === option.value}
            onClick={() => onSelectTimer(option.value)}
            className="somi-control somi-option font-numeric"
          >
            {option.label}
          </button>
        ))}
      </div>
      <p className="somi-panel-note">最後 60 秒指數級柔和淡出</p>
      {isDesktop && (
        <div className="somi-desktop-sleep">
          <div>
            <p>倒數結束後讓電腦進入休眠</p>
            <p className="somi-secondary">僅本次生效（防誤觸）</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={sleepComputerOnEnd}
            aria-label="倒數結束後讓電腦進入休眠"
            onClick={onToggleSleepComputer}
            className="somi-control somi-sleep-switch"
          >
            <span aria-hidden="true"><span /></span>
          </button>
        </div>
      )}
    </ResponsiveOverlay>
  )
}
