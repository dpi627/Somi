import { useId } from 'react'
import { useClickOutside } from '../hooks/useClickOutside'
import type { NoiseType } from '../types/somi'
import { hexToRgba } from '../utils/colorAndMath'
import { RangeSlider, toPercent } from './RangeSlider'
import { ResponsiveOverlay } from './ResponsiveOverlay'

export interface NoiseTriggerButtonProps {
  open: boolean
  noiseType: NoiseType
  accentColor: string
  onToggle: () => void
}

export interface NoisePanelProps {
  open: boolean
  noiseType: NoiseType
  noiseLevel: number
  accentColor: string
  onClose: () => void
  onNoiseTypeChange: (type: NoiseType) => void
  onNoiseLevelChange: (level: number) => void
}

const NOISE_OPTIONS: ReadonlyArray<{ type: NoiseType; label: string }> = [
  { type: 'off', label: '關閉' },
  { type: 'pink', label: '粉紅噪音' },
  { type: 'brown', label: '布朗噪音' },
]

/**
 * Low-profile wave/grain trigger button for the Control Dock with an active accent dot indicator.
 */
export function NoiseTriggerButton({
  open,
  noiseType,
  accentColor,
  onToggle,
}: NoiseTriggerButtonProps) {
  const isActive = noiseType !== 'off'

  return (
    <button
      type="button"
      data-noise-trigger="true"
      onClick={onToggle}
      aria-label="柔和底噪微調"
      aria-expanded={open}
      aria-haspopup="dialog"
      className="relative w-11 h-11 min-w-[44px] min-h-[44px] rounded-full flex items-center justify-center shrink-0 transition-colors cursor-pointer hover:bg-[rgba(220,224,234,0.08)] focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(220,224,234,0.28)]"
      style={{
        backgroundColor: open
          ? hexToRgba(accentColor, 0.14)
          : isActive
            ? hexToRgba(accentColor, 0.1)
            : 'transparent',
        color: isActive || open ? accentColor : 'rgba(220, 224, 234, 0.52)',
      }}
    >
      <svg
        aria-hidden="true"
        viewBox="0 0 20 20"
        fill="none"
        className="w-[18px] h-[18px]"
      >
        <path
          d="M4 11.5V8.5M8 14.5V5.5M12 13V7M16 11.5V8.5"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeLinecap="round"
        />
      </svg>

      {isActive && (
        <span
          data-testid="noise-active-indicator"
          aria-hidden="true"
          className="absolute top-2 right-2 w-1.5 h-1.5 rounded-full"
          style={{ backgroundColor: accentColor }}
        />
      )}
    </button>
  )
}

/**
 * Frosted Popover (desktop) / Bottom Sheet (mobile) for choosing ambient noise color and blend level.
 */
export function NoisePanel({
  open,
  noiseType,
  noiseLevel,
  accentColor,
  onClose,
  onNoiseTypeChange,
  onNoiseLevelChange,
}: NoisePanelProps) {
  const sliderId = useId()
  const isOff = noiseType === 'off'
  const levelPercent = toPercent(noiseLevel)

  useClickOutside({
    active: open,
    ignoreSelector: '[role="dialog"], [data-testid="overlay-backdrop"], [data-noise-trigger="true"]',
    onOutsideClick: onClose,
  })

  return (
    <ResponsiveOverlay open={open} onClose={onClose} ariaLabel="柔和底噪微調">
      <div className="flex flex-col">
        <h2 className="text-[13px] md:text-[14px] font-medium tracking-[0.04em] text-[rgba(220,224,234,0.85)] mb-3.5">
          柔和底噪微調
        </h2>

        <div
          role="group"
          aria-label="底噪類型"
          className="grid grid-cols-3 gap-2 mb-5"
        >
          {NOISE_OPTIONS.map((option) => {
            const selected = noiseType === option.type
            return (
              <button
                key={option.type}
                type="button"
                aria-pressed={selected}
                onClick={() => onNoiseTypeChange(option.type)}
                className="min-h-[44px] px-3 rounded-full text-[13px] md:text-[14px] transition-colors flex items-center justify-center cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(220,224,234,0.28)]"
                style={{
                  backgroundColor: selected
                    ? hexToRgba(accentColor, 0.14)
                    : 'rgba(220, 224, 234, 0.04)',
                  color: selected ? accentColor : 'rgba(220, 224, 234, 0.52)',
                  border: selected
                    ? `1px solid ${hexToRgba(accentColor, 0.4)}`
                    : '1px solid rgba(220, 224, 234, 0.08)',
                  fontWeight: selected ? 500 : 400,
                }}
              >
                {option.label}
              </button>
            )
          })}
        </div>

        <div
          className={`flex flex-col gap-2 transition-opacity duration-200 ${
            isOff ? 'opacity-45' : 'opacity-100'
          }`}
        >
          <div className="flex items-center justify-between">
            <label
              htmlFor={sliderId}
              className="text-[12px] leading-4 font-medium text-[rgba(220,224,234,0.52)]"
            >
              底噪疊加比例
            </label>
            <span
              className="font-numeric text-[12px] leading-4 font-medium"
              style={{
                color: isOff ? 'rgba(220, 224, 234, 0.30)' : accentColor,
              }}
            >
              {levelPercent}%
            </span>
          </div>

          <RangeSlider
            id={sliderId}
            value={noiseLevel}
            accentColor={accentColor}
            ariaLabel="底噪疊加比例"
            ariaValuetext={`${levelPercent}%`}
            disabled={isOff}
            dimmed={isOff}
            thumbSizeClassName="w-3 h-3 md:w-3.5 md:h-3.5"
            onChange={onNoiseLevelChange}
          />

          <p className="text-[12px] leading-4 text-[rgba(220,224,234,0.52)]">
            由主音量統一控制整體大小
          </p>
        </div>
      </div>
    </ResponsiveOverlay>
  )
}
