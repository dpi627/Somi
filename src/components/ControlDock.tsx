import type { ReactNode } from 'react'

export interface ControlDockProps {
  dimmed?: boolean
  trackSlot?: ReactNode
  volumeSlot?: ReactNode
  timerSlot?: ReactNode
  noiseSlot?: ReactNode
}

export function ControlDock({
  dimmed = false,
  trackSlot,
  volumeSlot,
  timerSlot,
  noiseSlot,
}: ControlDockProps) {
  return (
    <footer
      className={`somi-dock transition-opacity ${dimmed ? 'duration-[1400ms]' : 'duration-[600ms]'}`}
      style={{ opacity: dimmed ? 0.12 : 1 }}
    >
      <div data-entrance-group="" className="somi-dock-grid">
        {trackSlot}
        <div className="somi-actions">
          {volumeSlot}
          {timerSlot}
          {noiseSlot}
        </div>
      </div>
    </footer>
  )
}
