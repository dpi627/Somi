import { Icon } from '../island/Icon'
import type { NoiseType } from '../types/somi'

export const NOISE_LABELS: Record<NoiseType, string> = { off: '關閉', pink: '粉紅噪音', brown: '布朗噪音' }

/** Seconds per blade turn: a lazy turn at a whisper, a little brisker as the bed is raised. */
export function fanSpinSeconds(level: number): number {
  return 3.2 - 2 * Math.max(0, Math.min(1, level))
}

interface RetroFanProps {
  noiseType: NoiseType
  open: boolean
  onToggle: () => void
}

/** Opens the noise mixer and indicates whether a noise layer is enabled. */
export function RetroFan({ noiseType, open, onToggle }: RetroFanProps) {
  const on = noiseType !== 'off'
  return (
    <button
      type="button"
      data-noise-trigger="true"
      data-hotspot="fan"
      onClick={onToggle}
      aria-label="柔和底噪微調"
      title="柔和底噪微調"
      aria-description={NOISE_LABELS[noiseType]}
      aria-expanded={open}
      aria-haspopup="dialog"
      aria-controls={open ? 'somi-noise' : undefined}
      className="somi-hotspot bt-fan"
    >
      <Icon name="mix" />
      {on && <span data-testid="noise-active-indicator" aria-hidden="true" />}
    </button>
  )
}
