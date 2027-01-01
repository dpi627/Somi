import { Icon } from '../island/Icon'
import { useId, type RefObject } from 'react'
import { platterLabel } from '../data/copy'
import { knobAngle, useRotaryKnob } from '../hooks/useRotaryKnob'
import { useSwipeGesture } from '../hooks/useSwipeGesture'
import { clamp01 } from '../utils/colorAndMath'
import type { AppStatus, TrackMetadata } from '../types/somi'

/** Tonearm swing from its rest post to the outer groove, in degrees. */
export const ARM_PLAY_DEG = 35

export function tonearmAngle(status: AppStatus, loadingProgress: number): number {
  if (status === 'playing' || status === 'zen') return ARM_PLAY_DEG
  // While the felt-piano notes are synthesised the arm drifts toward the record, hovering just short of it
  if (status === 'loading') return ARM_PLAY_DEG * 0.85 * clamp01(loadingProgress)
  return 0
}

interface TurntableProps {
  progress: number
  track: TrackMetadata
  status: AppStatus
  volume: number
  muted: boolean
  /** A record is being dragged over the platter. */
  dropReady: boolean
  platterRef: RefObject<HTMLButtonElement | null>
  onToggle: () => void
  onSwipePrev: () => void
  onSwipeNext: () => void
  onVolumeChange: (volume: number) => void
  onToggleMute: () => void
}

/** The play button doubles as a swipe target. The dial supports drag and keyboard input. */
export function Turntable({
  progress,
  track,
  status,
  volume,
  muted,
  dropReady,
  platterRef,
  onToggle,
  onSwipePrev,
  onSwipeNext,
  onVolumeChange,
  onToggleMute,
}: TurntableProps) {
  const playing = status === 'playing' || status === 'zen'
  const gesture = useSwipeGesture<HTMLButtonElement>({ onTap: onToggle, onSwipePrev, onSwipeNext })
  const knob = useRotaryKnob<HTMLDivElement>(volume, onVolumeChange)
  const knobId = useId()
  const percent = Math.round(clamp01(volume) * 100)

  return (
    <div className="bt-turntable" data-status={status} data-drop-ready={dropReady ? 'true' : undefined}>
      <button type="button" className="skip prev" onClick={onSwipePrev} aria-label="上一首">
        <Icon name="prev" />
      </button>
      <button
        ref={platterRef}
        type="button"
        className="somi-hotspot bt-platter"
        data-hotspot="platter"
        data-platter-button="true"
        data-status={status}
        aria-label={platterLabel(track, status)}
        aria-pressed={playing}
        title={status === 'loading' ? '取消準備' : playing ? '暫停' : '播放'}
        aria-busy={status === 'loading' || undefined}
        {...gesture}
      >
        {status === 'loading' && <small>{Math.round(progress * 100)}%</small>}
        <Icon name={status === 'loading' ? 'stop' : playing ? 'pause' : 'play'} />
      </button>
      <button type="button" className="skip next" onClick={onSwipeNext} aria-label="下一首">
        <Icon name="next" />
      </button>
      <button
        type="button"
        className="somi-hotspot bt-mute"
        data-hotspot="mute"
        aria-label={muted ? '取消靜音' : '靜音'}
        aria-pressed={muted}
        onClick={onToggleMute}
        title={muted ? '取消靜音' : '靜音'}
      >
        <Icon name={muted ? 'mute' : 'volume'} />
      </button>
      <div
        title="拖曳調整音量"
        className="somi-hotspot bt-knob"
        data-hotspot="knob"
        data-turning={knob.turning ? 'true' : undefined}
        {...knob.handlers}
      >
        <span style={{ transform: `rotate(${knobAngle(volume)}deg)` }} />
        <output aria-hidden="true">{percent}%</output>
        <input
          id={knobId}
          className="bt-knob-input"
          type="range"
          min={0}
          max={100}
          step={1}
          value={percent}
          aria-label="主音量"
          aria-valuetext={muted ? `已靜音（${percent}%）` : `${percent}%`}
          onChange={(event) => onVolumeChange(clamp01(event.currentTarget.valueAsNumber / 100))}
        />
      </div>
    </div>
  )
}
