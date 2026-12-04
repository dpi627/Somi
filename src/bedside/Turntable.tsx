import { useId, type CSSProperties, type RefObject } from 'react'
import { platterLabel } from '../data/copy'
import { useRotaryKnob, knobAngle } from '../hooks/useRotaryKnob'
import { useSwipeGesture } from '../hooks/useSwipeGesture'
import { clamp01 } from '../utils/colorAndMath'
import type { AppStatus, TrackMetadata } from '../types/somi'
import { AnimalBadge } from './AnimalBadge'

/** Tonearm swing from its rest post to the outer groove: pivot (262, 44), arm 150, record centre (128, 106) r 94 in the
 *  plinth's 300 x 240 box, so 35° lands the stylus about 77 out from the spindle. */
export const ARM_PLAY_DEG = 35

export function tonearmAngle(status: AppStatus, loadingProgress: number): number {
  if (status === 'playing' || status === 'zen') return ARM_PLAY_DEG
  // While the felt-piano notes are synthesised the arm drifts toward the record, hovering just short of it
  if (status === 'loading') return ARM_PLAY_DEG * 0.85 * clamp01(loadingProgress)
  return 0
}

const GROOVES = Array.from({ length: 13 }, (_, i) => 40 + i * 4.4)

interface TurntableProps {
  track: TrackMetadata
  status: AppStatus
  loadingProgress: number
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

/**
 * The cypress-wood turntable at the centre of the bedside desk. The record is the play button: tap it and the arm
 * lowers (play) or lifts (pause); swipe it sideways for the next or previous record. The knob turns the master volume
 * (a real range input underneath, so keyboards and screen readers get a slider), the little speaker key mutes.
 */
export function Turntable({
  track,
  status,
  loadingProgress,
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
      <svg className="bt-plinth" viewBox="0 0 300 240" aria-hidden="true">
        {/* front face (the box's thickness), then the cypress top with its grain */}
        <path d="M8 210L292 210L290 232Q150 236 10 232Z" fill="#5e3b24" />
        <path d="M6 14Q150 8 294 14L292 212L8 212Z" fill="#8a5a3a" className="pc-cut" filter="url(#pc-card)" />
        <path d="M232 60Q256 56 286 62M226 120Q256 114 286 122M20 200Q110 194 190 204T284 198" stroke="#7a4e32" strokeWidth="1.6" fill="none" />
        <path d="M14 18Q150 13 286 18" stroke="#a87150" strokeWidth="2" fill="none" strokeLinecap="round" />
        {/* felt mat well */}
        <circle cx="128" cy="106" r="98" fill="#3a2a22" />
        <circle cx="128" cy="106" r="95" fill="#34495a" />
        {/* knob dial printed on the wood */}
        {Array.from({ length: 11 }, (_, i) => {
          const a = ((knobAngle(i / 10) - 90) * Math.PI) / 180
          return (
            <path
              key={i}
              d={`M${38 + Math.cos(a) * 25} ${188 + Math.sin(a) * 25}L${38 + Math.cos(a) * 29} ${188 + Math.sin(a) * 29}`}
              stroke="#efdcae"
              strokeOpacity={i / 10 <= volume && !muted ? 0.8 : 0.3}
              strokeWidth="1.6"
              strokeLinecap="round"
            />
          )
        })}
        {/* tonearm rest post and pivot base */}
        <rect x="256" y="186" width="12" height="9" rx="3" fill="#5e3b24" className="pc-cut" />
        <circle cx="262" cy="44" r="18" fill="#6b4329" className="pc-cut" />
        <circle cx="262" cy="44" r="12" fill="#cdb687" className="pc-cut" />
        <text x="206" y="204" fontSize="9" fill="#efdcae" fillOpacity="0.55" fontFamily="var(--serif)" fontStyle="italic">
          33⅓
        </text>
      </svg>

      <button
        ref={platterRef}
        type="button"
        className="bt-platter"
        data-platter-button="true"
        data-status={status}
        aria-label={platterLabel(track, status)}
        aria-pressed={playing}
        aria-busy={status === 'loading' || undefined}
        {...gesture}
      >
        <span key={track.id} className="bt-record-drop">
          <svg className="bt-record" viewBox="-100 -100 200 200" aria-hidden="true">
            <circle r="96" fill="#2a2128" filter="url(#pc-lift)" />
            {GROOVES.map((r, i) => (
              <circle key={r} r={r} fill="none" stroke={i % 3 === 0 ? '#3c323a' : '#332a31'} strokeWidth={i % 3 === 0 ? 1.4 : 0.8} />
            ))}
            <circle r="34" fill="url(#pc-hakka)" />
            <circle r="34" fill="none" stroke="#efdcae" strokeWidth="2.2" />
            <circle r="22" fill="#efdcae" />
            <g transform="scale(0.95)">
              <AnimalBadge trackId={track.id} />
            </g>
            <circle r="2.6" fill="#cdb687" className="pc-cut" />
          </svg>
        </span>
      </button>

      <svg className="bt-arm" viewBox="0 0 300 240" aria-hidden="true">
        <g className="bt-arm-swing" style={{ '--arm': `${tonearmAngle(status, loadingProgress)}deg` } as CSSProperties}>
          <path d="M262 44L262 168Q262 182 252 192" stroke="#2b1d17" strokeOpacity="0.4" strokeWidth="6" fill="none" strokeLinecap="round" transform="translate(3 4)" />
          <path d="M262 44L262 168Q262 182 252 192" stroke="#cdb687" strokeWidth="5" fill="none" strokeLinecap="round" />
          <path d="M261 46L261 166" stroke="#efdcae" strokeWidth="1.4" strokeLinecap="round" />
          <rect x="242" y="186" width="16" height="12" rx="2.5" fill="#efdcae" className="pc-cut" transform="rotate(32 250 192)" />
          <rect x="256" y="26" width="12" height="16" rx="3" fill="#5e3b24" className="pc-cut" />
        </g>
        <circle cx="262" cy="44" r="5" fill="#8a5a3a" className="pc-cut" />
      </svg>

      <button
        type="button"
        className="bt-mute"
        aria-label={muted ? '取消靜音' : '靜音'}
        aria-pressed={muted}
        onClick={onToggleMute}
      >
        <svg viewBox="-12 -12 24 24" aria-hidden="true">
          <path d="M-7 -3L-3 -3L2 -7L2 7L-3 3L-7 3Z" fill="#efdcae" className="pc-cut" />
          {muted ? (
            <path d="M5 -3L10 3M10 -3L5 3" stroke="#efdcae" strokeWidth="1.8" strokeLinecap="round" />
          ) : (
            <path d="M5 -4Q8 0 5 4" stroke="#efdcae" strokeWidth="1.6" fill="none" strokeLinecap="round" />
          )}
        </svg>
      </button>

      <div className="bt-knob" data-turning={knob.turning ? 'true' : undefined} {...knob.handlers}>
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
        <svg viewBox="-20 -20 40 40" aria-hidden="true">
          <circle r="16" fill="#5e3b24" filter="url(#pc-lift)" />
          <circle r="13" fill="#cdb687" className="pc-cut" />
          <g style={{ transform: `rotate(${knobAngle(volume)}deg)` }} className="bt-knob-cap">
            <circle r="9.5" fill="#e6d0a0" />
            <path d="M0 -12L0 -5" stroke="#b4524a" strokeWidth="2.6" strokeLinecap="round" />
          </g>
        </svg>
      </div>
    </div>
  )
}
