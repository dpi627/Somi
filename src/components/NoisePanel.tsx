import { useId } from 'react'
import type { NoiseType } from '../types/somi'
import { RangeSlider, toPercent } from './RangeSlider'
import { ResponsiveOverlay, type OverlayPlacement } from './ResponsiveOverlay'
import { NOISE_LABELS } from '../bedside/RetroFan'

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

const NOISE_OPTIONS: readonly NoiseType[] = ['off', 'pink', 'brown']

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
        <p className="somi-secondary">由主音量統一控制整體大小。請先調低音量，睡前建議設定計時。</p>
      </div>
    </ResponsiveOverlay>
  )
}
