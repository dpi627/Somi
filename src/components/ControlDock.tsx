import type { ReactNode } from 'react'
import { TRACK_BY_ID } from '../data/copy'
import type { TrackId } from '../types/somi'

export interface ControlDockProps {
  activeTrackId: TrackId
  dimmed?: boolean
  trackSlot?: ReactNode
  volumeSlot?: ReactNode
  timerSlot?: ReactNode
  noiseSlot?: ReactNode
  overlaySlot?: ReactNode
}

export function ControlDock({
  activeTrackId,
  dimmed = false,
  trackSlot,
  volumeSlot,
  timerSlot,
  noiseSlot,
  overlaySlot,
}: ControlDockProps) {
  const activeTrack = TRACK_BY_ID[activeTrackId]

  return (
    <footer
      className={`relative z-20 w-full px-6 md:px-9 pb-6 md:pb-9 pb-safe flex justify-center transition-opacity ${dimmed ? 'duration-[1400ms]' : 'duration-[600ms]'}`}
      style={{ opacity: dimmed ? 0.12 : 1 }}
    >
      <div className="relative w-full max-w-[720px]">
        {overlaySlot}
        <div
          className="w-full min-h-[56px] px-3 md:px-4 py-1.5 rounded-full backdrop-blur-[20px] flex items-center justify-between gap-2 md:gap-4"
          style={{
            backgroundColor: 'rgba(18, 22, 32, 0.72)',
            border: '1px solid rgba(220, 224, 234, 0.08)',
          }}
        >
          <div className="flex items-center gap-1 min-w-0">
            {trackSlot ?? (
              <div
                className="min-h-[44px] px-4 rounded-full flex items-center gap-2 transition-colors duration-[1200ms]"
                style={{
                  backgroundColor: `${activeTrack.accent}24`,
                  color: activeTrack.accent,
                }}
              >
                <span className="text-[14px] leading-5 font-normal whitespace-nowrap">
                  {activeTrack.title}
                </span>
                <span className="text-[11px] tracking-[0.08em] opacity-75 whitespace-nowrap">
                  {activeTrack.subtitle}
                </span>
              </div>
            )}
          </div>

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
