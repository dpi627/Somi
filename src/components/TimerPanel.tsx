import type { TimerMinutes } from '../types/somi'
import { ResponsiveOverlay, type OverlayPlacement } from './ResponsiveOverlay'

export const TIMER_OPTIONS: readonly { value: TimerMinutes; label: string }[] = [
  { value: 15, label: '15 分' },
  { value: 30, label: '30 分' },
  { value: 45, label: '45 分' },
  { value: 60, label: '60 分' },
  { value: null, label: '無限' },
]

interface TimerPanelProps {
  work?: boolean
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
  work,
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
      ariaLabel={work ? '工作計時器' : '睡眠計時器'}
      triggerSelector="[data-timer-trigger]"
    >
      <div role="group" aria-label={work ? '工作計時長度' : '睡眠計時長度'} className="somi-options">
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
            <span aria-hidden="true">
              <span />
            </span>
          </button>
        </div>
      )}
    </ResponsiveOverlay>
  )
}
