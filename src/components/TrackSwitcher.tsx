import { TRACKS } from '../data/copy'
import type { TrackId } from '../types/somi'

export interface TrackSwitcherProps {
  activeTrackId: TrackId
  onSelectTrack: (trackId: TrackId) => void
}

export function TrackSwitcher({ activeTrackId, onSelectTrack }: TrackSwitcherProps) {
  return (
    <div
      role="group"
      aria-label="助眠聲景"
      className="somi-tracks"
    >
      {TRACKS.map((track, index) => {
        const isActive = track.id === activeTrackId
        return (
          <button
            key={track.id}
            type="button"
            data-track-id={track.id}
            aria-label={track.title + ' · ' + track.subtitle}
            aria-pressed={isActive}
            onClick={() => onSelectTrack(track.id)}
            className="somi-control somi-track"
            style={{
              color: isActive ? track.accent : undefined,
            }}
          >
            <span className="somi-track-marker" aria-hidden="true" data-track-marker={index} />
            <span>{track.title}</span>
            <span className="somi-track-subtitle font-brand">{track.subtitle}</span>
          </button>
        )
      })}
    </div>
  )
}
