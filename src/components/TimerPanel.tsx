import { useEffect } from 'react'
import type { TimerMinutes } from '../types/somi'
import { ResponsiveOverlay } from './ResponsiveOverlay'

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
  return `${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`
}

export interface TimerTriggerButtonProps {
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
  const displayValue =
    timerMinutes === null ? '∞' : formatRemainingTime(remainingSeconds ?? timerMinutes * 60)

  return (
    <button
      type="button"
      data-timer-trigger="true"
      onClick={onToggle}
      aria-expanded={isOpen}
      aria-haspopup="dialog"
      className="min-w-[44px] min-h-[44px] px-3 rounded-full flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
      style={{
        backgroundColor: isOpen ? `${accentColor}24` : 'transparent',
        color: isOpen ? accentColor : 'rgba(220, 224, 234, 0.72)',
      }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        fill="none"
        className="w-[18px] h-[18px] shrink-0"
      >
        <path
          d="M15.6 12.7A6.5 6.5 0 0 1 7.3 4.4a6.5 6.5 0 1 0 8.3 8.3Z"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span className="sr-only">睡眠計時器</span>
      <span className="font-numeric tabular-nums text-[12px] md:text-[13px] leading-none tracking-[0.06em]">
        {displayValue}
      </span>
      {isDesktop && sleepComputerOnEnd && (
        <span
          data-testid="desktop-sleep-indicator"
          role="img"
          aria-label="已啟用倒數結束後休眠"
          title="倒數結束後讓電腦進入休眠"
          className="inline-flex items-center justify-center ml-0.5 opacity-85"
          style={{ color: accentColor }}
        >
          <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5">
            <path
              d="M8 2.25v4.5M4.75 4.2a5.25 5.25 0 1 0 6.5 0"
              stroke="currentColor"
              strokeWidth="1.4"
              strokeLinecap="round"
            />
          </svg>
        </span>
      )}
    </button>
  )
}

export interface TimerPanelProps {
  open: boolean
  onClose: () => void
  timerMinutes: TimerMinutes
  onSelectTimer: (minutes: TimerMinutes) => void
  isDesktop: boolean
  sleepComputerOnEnd: boolean
  onToggleSleepComputer: () => void
  accentColor: string
}

export function TimerPanel({
  open,
  onClose,
  timerMinutes,
  onSelectTimer,
  isDesktop,
  sleepComputerOnEnd,
  onToggleSleepComputer,
  accentColor,
}: TimerPanelProps) {
  useEffect(() => {
    if (!open) return

    function handleDocumentClick(event: MouseEvent): void {
      const target = event.target as Element | null
      if (!target) return
      if (
        target.closest(
          '[role="dialog"], [data-testid="overlay-backdrop"], [data-timer-trigger="true"]',
        )
      ) {
        return
      }
      onClose()
    }

    document.addEventListener('click', handleDocumentClick)
    return () => {
      document.removeEventListener('click', handleDocumentClick)
    }
  }, [open, onClose])

  return (
    <ResponsiveOverlay open={open} onClose={onClose} ariaLabel="睡眠計時器" anchorAlign="right">
      <div className="flex flex-col gap-3">
        <h2 className="text-[13px] md:text-[14px] font-medium leading-[1.4] tracking-[0.04em] text-[rgba(220,224,234,0.85)]">
          睡眠計時器
        </h2>

        <div
          role="group"
          aria-label="睡眠計時長度"
          className="grid grid-cols-3 md:grid-cols-5 gap-2 md:gap-1.5"
        >
          {TIMER_OPTIONS.map((option) => {
            const isSelected = timerMinutes === option.value
            return (
              <button
                key={option.label}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectTimer(option.value)}
                className="min-h-[44px] min-w-[44px] px-2.5 rounded-full md:rounded-xl font-numeric tabular-nums text-[12px] font-medium transition-colors flex items-center justify-center cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: isSelected ? `${accentColor}24` : 'rgba(220, 224, 234, 0.04)',
                  color: isSelected ? accentColor : 'rgba(220, 224, 234, 0.58)',
                  border: isSelected
                    ? `1px solid ${accentColor}66`
                    : '1px solid rgba(220, 224, 234, 0.08)',
                }}
              >
                {option.label}
              </button>
            )
          })}
        </div>

        <p className="text-[12px] leading-4 text-[rgba(220,224,234,0.45)]">
          最後 60 秒指數級柔和淡出
        </p>

        {isDesktop && (
          <>
            <div
              className="h-px w-full my-1"
              style={{ backgroundColor: 'rgba(220, 224, 234, 0.08)' }}
            />
            <div className="flex items-center justify-between gap-3">
              <div className="flex flex-col gap-0.5">
                <span className="text-[13px] leading-5 text-[rgba(220,224,234,0.72)]">
                  倒數結束後讓電腦進入休眠
                </span>
                <span className="text-[12px] leading-4 text-[rgba(220,224,234,0.42)]">
                  僅本次生效（防誤觸）
                </span>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={sleepComputerOnEnd}
                aria-label="倒數結束後讓電腦進入休眠"
                onClick={onToggleSleepComputer}
                className="relative min-w-[44px] min-h-[44px] flex items-center justify-center shrink-0 cursor-pointer"
              >
                <span
                  className="w-10 h-5 rounded-full transition-colors flex items-center px-0.5"
                  style={{
                    backgroundColor: sleepComputerOnEnd
                      ? `${accentColor}4D`
                      : 'rgba(220, 224, 234, 0.14)',
                  }}
                >
                  <span
                    className={`somi-no-motion-transform w-4 h-4 rounded-full transition-transform motion-reduce:transition-none ${
                      sleepComputerOnEnd ? 'translate-x-5' : 'translate-x-0'
                    }`}
                    style={{
                      backgroundColor: sleepComputerOnEnd
                        ? accentColor
                        : 'rgba(220, 224, 234, 0.52)',
                    }}
                  />
                </span>
              </button>
            </div>
          </>
        )}
      </div>
    </ResponsiveOverlay>
  )
}
