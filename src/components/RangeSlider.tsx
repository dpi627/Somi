export interface RangeSliderProps {
  id?: string
  value: number
  accentColor: string
  ariaLabel: string
  ariaValuetext?: string
  disabled?: boolean
  dimmed?: boolean
  widthClassName?: string
  thumbSizeClassName?: string
  onChange: (nextValue: number) => void
}

export function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0
  return Math.max(0, Math.min(1, value))
}

export function toPercent(value: number): number {
  return Math.round(clamp01(value) * 100)
}

/**
 * Low-glare 3px horizontal slider inside a 44px touch target with accent fill and circular thumb.
 */
export function RangeSlider({
  id,
  value,
  accentColor,
  ariaLabel,
  ariaValuetext,
  disabled = false,
  dimmed = false,
  widthClassName = 'w-full',
  thumbSizeClassName = 'w-3 h-3',
  onChange,
}: RangeSliderProps) {
  const percent = toPercent(value)
  const isMutedOrDisabled = disabled || dimmed

  return (
    <div
      data-testid="slider-hit-area"
      className={`relative ${widthClassName} h-11 min-h-[44px] flex items-center`}
    >
      <div
        className="w-full h-[3px] rounded-full overflow-hidden"
        style={{ backgroundColor: 'rgba(220, 224, 234, 0.14)' }}
      >
        <div
          className="h-full rounded-full transition-opacity duration-200"
          style={{
            width: `${percent}%`,
            backgroundColor: disabled ? 'rgba(220, 224, 234, 0.24)' : accentColor,
            opacity: isMutedOrDisabled ? 0.35 : 1,
          }}
        />
      </div>

      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={1}
        value={percent}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-valuetext={ariaValuetext ?? `${percent}%`}
        onChange={(event) => {
          const parsed = Number.parseFloat(event.target.value)
          onChange(clamp01(parsed / 100))
        }}
        className="peer absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-not-allowed"
      />

      <div
        aria-hidden="true"
        className={`somi-no-motion-scale pointer-events-none absolute ${thumbSizeClassName} rounded-full -translate-x-1/2 transition-transform duration-150 peer-focus-visible:scale-125 motion-reduce:transition-none motion-reduce:peer-focus-visible:scale-100 peer-focus-visible:ring-2 peer-focus-visible:ring-[rgba(220,224,234,0.35)]`}
        style={{
          left: `${percent}%`,
          backgroundColor: disabled ? 'rgba(220, 224, 234, 0.35)' : accentColor,
          opacity: isMutedOrDisabled ? 0.45 : 1,
          boxShadow: isMutedOrDisabled ? 'none' : `0 0 8px ${accentColor}55`,
        }}
      />
    </div>
  )
}
