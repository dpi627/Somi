import type { ReactNode } from 'react'

export interface ControlDockProps {
  dimmed?: boolean
  trackSlot?: ReactNode
  volumeSlot?: ReactNode
  timerSlot?: ReactNode
  noiseSlot?: ReactNode
  overlaySlot?: ReactNode
}

/**
 * Bottom floating frosted-glass Control Dock housing track, volume, timer, and noise controls.
 */
export function ControlDock({
  dimmed = false,
  trackSlot,
  volumeSlot,
  timerSlot,
  noiseSlot,
  overlaySlot,
}: ControlDockProps) {
  return (
    <footer
      className={`relative z-20 w-full px-6 md:px-9 pb-6 md:pb-9 pb-safe flex justify-center transition-opacity ${dimmed ? 'duration-[1400ms]' : 'duration-[600ms]'}`}
      style={{ opacity: dimmed ? 0.12 : 1 }}
    >
      <div className="relative w-full max-w-[720px]">
        {overlaySlot}
        <div
          data-testid="control-dock-pill"
          data-entrance-group=""
          className="relative md:z-30 w-full min-h-[56px] px-3 md:px-4 py-1.5 rounded-full backdrop-blur-[20px] flex items-center justify-between gap-2 md:gap-4"
          style={{
            backgroundColor: 'rgba(18, 22, 32, 0.72)',
            border: '1px solid rgba(220, 224, 234, 0.08)',
          }}
        >
          <div className="flex items-center gap-1 min-w-0">{trackSlot}</div>

          <div className="flex items-center gap-1 md:gap-2 shrink-0">
            {volumeSlot}
            {timerSlot}
            {noiseSlot}
          </div>
        </div>
      </div>
    </footer>
  )
}
