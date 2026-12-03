import { TRACKS } from '../data/copy'
import type { TrackId } from '../types/somi'
import { hexToRgba } from '../utils/colorAndMath'

export interface TrackSwitcherProps {
  activeTrackId: TrackId
  onSelectTrack: (trackId: TrackId) => void
}

/**
 * Renders the three soundscape selector capsules inside the floating Control Dock.
 */
export function TrackSwitcher({ activeTrackId, onSelectTrack }: TrackSwitcherProps) {
  return (
    <div
      role="group"
      aria-label="助眠聲景"
      className="hidden md:flex items-center gap-1"
    >
      {TRACKS.map((track) => {
        const isActive = track.id === activeTrackId
        return (
          <button
            key={track.id}
            type="button"
            data-track-id={track.id}
            aria-pressed={isActive}
            onClick={() => onSelectTrack(track.id)}
            className="min-h-[44px] px-3.5 py-1 rounded-full flex flex-col items-center justify-center gap-0.5 transition-colors duration-[1200ms] ease-in-out cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(220,224,234,0.28)] hover:text-[rgba(220,224,234,0.85)]"
            style={{
              backgroundColor: isActive ? hexToRgba(track.accent, 0.14) : 'transparent',
              color: isActive ? track.accent : 'rgba(220, 224, 234, 0.52)',
              border: isActive
                ? `1px solid ${hexToRgba(track.accent, 0.4)}`
                : '1px solid transparent',
            }}
          >
            <span className="text-[14px] leading-[1.2] tracking-[0.03em] font-normal whitespace-nowrap">
              {track.title}
            </span>
            <span className="font-brand text-[11px] leading-[1.1] tracking-[0.08em] opacity-75 whitespace-nowrap">
              {track.subtitle}
            </span>
          </button>
        )
      })}
    </div>
  )
}

export interface TrackSwipeDotsProps {
  activeTrackId: TrackId
  dimmed?: boolean
}

/**
 * Renders subtle mobile swipe dot indicators beneath the Breathing Orb.
 */
export function TrackSwipeDots({ activeTrackId, dimmed = false }: TrackSwipeDotsProps) {
  return (
    <div
      aria-hidden="true"
      className={`flex md:hidden items-center justify-center gap-2 mt-6 transition-opacity ${dimmed ? 'duration-[1400ms]' : 'duration-[600ms]'}`}
      style={{ opacity: dimmed ? 0.12 : 1 }}
    >
      {TRACKS.map((track) => {
        const isActive = track.id === activeTrackId
        return (
          <span
            key={track.id}
            data-track-dot={track.id}
            data-active={isActive ? 'true' : 'false'}
            className={
              isActive
                ? 'w-2 h-2 rounded-full transition-colors duration-[1200ms] ease-in-out'
                : 'w-1.5 h-1.5 rounded-full transition-colors duration-[1200ms] ease-in-out'
            }
            style={{
              backgroundColor: isActive ? track.accent : 'rgba(220, 224, 234, 0.18)',
            }}
          />
        )
      })}
    </div>
  )
}
