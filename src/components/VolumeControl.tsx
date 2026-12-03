import { RangeSlider, toPercent } from './RangeSlider'

export interface VolumeControlProps {
  volume: number
  muted: boolean
  accentColor: string
  onVolumeChange: (volume: number) => void
  onToggleMute: () => void
}

/**
 * Single master volume slider paired with a low-contrast mute toggle button for the Control Dock.
 */
export function VolumeControl({
  volume,
  muted,
  accentColor,
  onVolumeChange,
  onToggleMute,
}: VolumeControlProps) {
  const percent = toPercent(volume)
  const isSilent = muted || percent === 0

  return (
    <div className="flex items-center gap-1 pr-1">
      <button
        type="button"
        onClick={onToggleMute}
        aria-label="靜音"
        aria-pressed={muted}
        className="w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer text-[rgba(220,224,234,0.52)] hover:text-[rgba(220,224,234,0.85)] hover:bg-[rgba(220,224,234,0.06)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(220,224,234,0.28)]"
        style={{
          color: muted ? 'rgba(220, 224, 234, 0.35)' : undefined,
        }}
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 20 20"
          fill="none"
          className="w-[18px] h-[18px]"
        >
          <path
            d="M3.5 8.25H6.5L10.5 4.75V15.25L6.5 11.75H3.5C2.95 11.75 2.5 11.3 2.5 10.75V9.25C2.5 8.7 2.95 8.25 3.5 8.25Z"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          {isSilent ? (
            <>
              <path
                d="M13.5 8L17 12"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              <path
                d="M17 8L13.5 12"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </>
          ) : (
            <>
              <path
                d="M13.25 7.5C14.1 8.4 14.1 11.6 13.25 12.5"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
              {percent >= 45 && (
                <path
                  d="M15.6 5.5C17.25 7.35 17.25 12.65 15.6 14.5"
                  stroke="currentColor"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              )}
            </>
          )}
        </svg>
      </button>

      <RangeSlider
        value={volume}
        accentColor={accentColor}
        ariaLabel="主音量"
        ariaValuetext={muted ? `已靜音（${percent}%）` : `${percent}%`}
        dimmed={muted}
        widthClassName="w-16 sm:w-24"
        thumbSizeClassName="w-3 h-3"
        onChange={onVolumeChange}
      />
    </div>
  )
}
