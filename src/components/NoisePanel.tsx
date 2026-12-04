import { useId } from 'react'
import type { NoiseType } from '../types/somi'
import { RangeSlider, toPercent } from './RangeSlider'
import { ResponsiveOverlay, type OverlayPlacement } from './ResponsiveOverlay'

interface NoiseTriggerButtonProps {
  open: boolean
  noiseType: NoiseType
  onToggle: () => void
}

interface NoisePanelProps {
  open: boolean
  placement: OverlayPlacement
  noiseType: NoiseType
  noiseLevel: number
  accentColor: string
  onClose: () => void
  onNoiseTypeChange: (type: NoiseType) => void
  onNoiseLevelChange: (level: number) => void
}

const NOISE_LABELS: Record<NoiseType, string> = { off: '關閉', pink: '粉紅噪音', brown: '布朗噪音' }
const NOISE_OPTIONS: readonly NoiseType[] = ['off', 'pink', 'brown']

export function NoiseTriggerButton({ open, noiseType, onToggle }: NoiseTriggerButtonProps) {
  return (
    <button
      type="button"
      data-noise-trigger="true"
      onClick={onToggle}
      aria-label="柔和底噪微調"
      aria-description={NOISE_LABELS[noiseType]}
      aria-expanded={open}
      aria-haspopup="dialog"
      aria-controls={open ? 'somi-noise' : undefined}
      className="somi-control somi-action"
    >
      <span className="somi-action-label">
        <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
          <path d="M4 11.5v-3M8 14.5v-9M12 13V7M16 11.5v-3" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
        </svg>
        底噪
      </span>
      <strong>{NOISE_LABELS[noiseType]}</strong>
      {noiseType !== 'off' && <span data-testid="noise-active-indicator" aria-hidden="true" className="somi-action-indicator somi-noise-dot" />}
    </button>
  )
}

export function NoisePanel({
  open,
  placement,
  noiseType,
  noiseLevel,
  accentColor,
  onClose,
  onNoiseTypeChange,
  onNoiseLevelChange,
}: NoisePanelProps) {
  const sliderId = useId()
  const isOff = noiseType === 'off'

  return (
    <ResponsiveOverlay
      id="somi-noise"
      open={open}
      placement={placement}
      onClose={onClose}
      ariaLabel="柔和底噪微調"
      triggerSelector="[data-noise-trigger]"
    >
      <div role="group" aria-label="底噪類型" className="somi-options">
        {NOISE_OPTIONS.map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={noiseType === option}
            onClick={() => onNoiseTypeChange(option)}
            className="somi-control somi-option"
          >
            {NOISE_LABELS[option]}
          </button>
        ))}
      </div>
      <div className="somi-panel-level">
        <div className="somi-panel-level-label">
          <label htmlFor={sliderId}>底噪疊加比例</label>
          <span aria-hidden="true" className="font-numeric">{toPercent(noiseLevel)}%</span>
        </div>
        <RangeSlider
          id={sliderId}
          value={noiseLevel}
          accentColor={accentColor}
          ariaLabel="底噪疊加比例"
          disabled={isOff}
          onChange={onNoiseLevelChange}
        />
        <p className="somi-secondary">由主音量統一控制整體大小</p>
      </div>
    </ResponsiveOverlay>
  )
}
