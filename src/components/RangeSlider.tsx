import type { CSSProperties } from 'react'
import { clamp01 } from '../utils/colorAndMath'

interface RangeSliderProps {
  id?: string
  value: number
  accentColor: string
  ariaLabel: string
  ariaValuetext?: string
  disabled?: boolean
  dimmed?: boolean
  onChange: (nextValue: number) => void
}

export function toPercent(value: number): number {
  return Math.round(clamp01(value) * 100)
}

export function RangeSlider({
  id,
  value,
  accentColor,
  ariaLabel,
  ariaValuetext,
  disabled = false,
  dimmed = false,
  onChange,
}: RangeSliderProps) {
  const percent = toPercent(value)
  return (
    <div className="somi-range" data-testid="slider-hit-area" data-dimmed={disabled || dimmed}>
      <input
        id={id}
        type="range"
        min={0}
        max={100}
        step={1}
        value={percent}
        disabled={disabled}
        aria-label={ariaLabel}
        aria-valuetext={ariaValuetext ?? percent + '%'}
        onChange={(event) => onChange(clamp01(event.currentTarget.valueAsNumber / 100))}
        style={{ '--somi-range-fill': percent + '%', '--somi-range-accent': accentColor } as CSSProperties}
      />
    </div>
  )
}
