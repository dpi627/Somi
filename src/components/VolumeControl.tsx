import { RangeSlider, toPercent } from './RangeSlider'

interface VolumeControlProps {
  volume: number
  muted: boolean
  accentColor: string
  onVolumeChange: (volume: number) => void
  onToggleMute: () => void
}

interface VolumeTriggerProps {
  volume: number
  muted: boolean
  open: boolean
  onToggle: () => void
}

function VolumeIcon({ silent }: { silent: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
      <path d="M3 8h3l4-3.5v11L6 12H3z" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round" />
      <path d={silent ? 'm13.5 8 3.8 4m0-4-3.8 4' : 'M13 7.5a4 4 0 0 1 0 5m2.7-7a7 7 0 0 1 0 9'} stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
    </svg>
  )
}

export function VolumeTriggerButton({ volume, muted, open, onToggle }: VolumeTriggerProps) {
  const percent = toPercent(volume)
  return (
    <button
      id="somi-volume-trigger"
      type="button"
      className="somi-control somi-action"
      aria-expanded={open}
      aria-haspopup="dialog"
      aria-controls={open ? 'somi-volume' : undefined}
      onClick={onToggle}
    >
      <span className="somi-action-label"><VolumeIcon silent={muted || percent === 0} />音量</span>
      <strong className="font-numeric">{muted ? '已靜音' : percent + '%'}</strong>
    </button>
  )
}

export function VolumeControl({ volume, muted, accentColor, onVolumeChange, onToggleMute }: VolumeControlProps) {
  const percent = toPercent(volume)
  return (
    <div className="somi-volume-control">
      <button
        type="button"
        onClick={onToggleMute}
        aria-label="靜音"
        aria-pressed={muted}
        className="somi-control somi-mute"
      >
        <VolumeIcon silent={muted || percent === 0} />
        <span>靜音</span>
      </button>
      <RangeSlider
        value={volume}
        accentColor={accentColor}
        ariaLabel="主音量"
        ariaValuetext={muted ? '已靜音（' + percent + '%）' : percent + '%'}
        dimmed={muted}
        onChange={onVolumeChange}
      />
      <span aria-hidden="true" className="somi-volume-percent font-numeric">{percent}%</span>
    </div>
  )
}
