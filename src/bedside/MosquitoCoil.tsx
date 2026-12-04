import type { TimerMinutes } from '../types/somi'
import { clamp01 } from '../utils/colorAndMath'

export function formatRemainingTime(seconds: number | null): string {
  if (seconds === null) return '∞'
  const safeSeconds = Math.max(0, Math.floor(seconds))
  const minutes = Math.floor(safeSeconds / 60)
  const secs = safeSeconds % 60
  return String(minutes).padStart(2, '0') + ':' + String(secs).padStart(2, '0')
}

/** How much of the coil has burnt: 0 with the whole countdown ahead, 1 when it reaches the centre. */
export function coilBurnFraction(timerMinutes: TimerMinutes, remainingSeconds: number | null): number {
  if (timerMinutes === null) return 0
  const total = timerMinutes * 60
  const remaining = remainingSeconds ?? total
  return clamp01(1 - remaining / total)
}

/** An Archimedean spiral from the outer end inward, with cumulative length for burning along it. */
function spiral() {
  const turns = 3
  const inner = 4.5
  const outer = 22
  const maxTheta = turns * Math.PI * 2
  const b = (outer - inner) / maxTheta
  const pts: [number, number][] = []
  for (let theta = maxTheta; theta >= 0; theta -= 0.22) {
    const r = inner + b * theta
    pts.push([Math.cos(theta) * r, Math.sin(theta) * r])
  }
  const lengths = [0]
  for (let i = 1; i < pts.length; i += 1) {
    lengths.push(lengths[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  }
  return { pts, lengths, total: lengths[lengths.length - 1] }
}

const SPIRAL = spiral()
const toPath = (pts: readonly [number, number][]) =>
  pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')
const COIL_PATH = toPath(SPIRAL.pts)

function burnPoint(fraction: number): { index: number; at: [number, number] } {
  const target = fraction * SPIRAL.total
  let index = SPIRAL.lengths.findIndex((l) => l >= target)
  if (index < 0) index = SPIRAL.pts.length - 1
  return { index, at: SPIRAL.pts[index] }
}

interface MosquitoCoilProps {
  timerMinutes: TimerMinutes
  remainingSeconds: number | null
  /** The coil only smoulders while the music plays. */
  lit: boolean
  isOpen: boolean
  isDesktop: boolean
  sleepComputerOnEnd: boolean
  onToggle: () => void
}

/**
 * The sleep timer as a green mosquito coil on a tin stand: lit, its ember creeps from the outer end toward the centre
 * with the countdown, leaving pale ash, and a thread of smoke rises. Unlit (∞) it is a whole green coil. A paper tag on
 * a string carries the time left. Tapping it unfolds the timer strip.
 */
export function MosquitoCoil({ timerMinutes, remainingSeconds, lit, isOpen, isDesktop, sleepComputerOnEnd, onToggle }: MosquitoCoilProps) {
  const displayValue = timerMinutes === null ? '∞' : formatRemainingTime(remainingSeconds ?? timerMinutes * 60)
  const burning = timerMinutes !== null && lit
  const fraction = coilBurnFraction(timerMinutes, remainingSeconds)
  const burn = burnPoint(fraction)
  const ash = burn.index > 0 ? toPath(SPIRAL.pts.slice(0, burn.index + 1)) : null

  return (
    <button
      type="button"
      data-timer-trigger="true"
      onClick={onToggle}
      aria-label={'睡眠計時器 ' + displayValue}
      aria-expanded={isOpen}
      aria-haspopup="dialog"
      aria-controls={isOpen ? 'somi-timer' : undefined}
      className="bt-object bt-coil"
      data-burning={burning ? 'true' : undefined}
    >
      <svg viewBox="-34 -46 68 92" aria-hidden="true">
        {/* tin stand */}
        <ellipse cx="0" cy="30" rx="27" ry="8" fill="#121735" opacity="0.4" />
        <ellipse cx="0" cy="26" rx="26" ry="8" fill="#7d8792" className="pc-cut" filter="url(#pc-card)" />
        <ellipse cx="0" cy="24.5" rx="21" ry="5.6" fill="#9aa3ad" />
        <path d="M0 24L0 6" stroke="#6d7680" strokeWidth="1.8" />
        <g transform="translate(0 6) scale(1 0.62)">
          <path d={COIL_PATH} fill="none" stroke="#121735" strokeOpacity="0.45" strokeWidth="5" strokeLinecap="round" transform="translate(1.2 3)" />
          <path d={COIL_PATH} fill="none" stroke="#5f7a5a" strokeWidth="4.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d={COIL_PATH} fill="none" stroke="#7d9671" strokeWidth="1.3" strokeLinecap="round" transform="translate(-0.6 -0.8)" />
          {ash && <path d={ash} fill="none" stroke="#a9a49a" strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" />}
          {burning && (
            <g transform={`translate(${burn.at[0]} ${burn.at[1]})`}>
              <circle r="6" fill="#f2b55e" opacity="0.22" className="bt-ember-glow" />
              <circle r="2.6" fill="#f2b55e" />
              <circle r="1.2" fill="#f6ecd6" />
            </g>
          )}
        </g>
        {burning && (
          <g className="bt-smoke" transform={`translate(${burn.at[0]} ${6 + burn.at[1] * 0.62})`}>
            <path d="M0 0C-4 -8 4 -14 0 -22C-4 -30 3 -36 0 -42" stroke="#c9d4e6" strokeOpacity="0.35" strokeWidth="1.6" fill="none" strokeLinecap="round" />
            <path d="M1 -4C5 -12 -2 -18 2 -26" stroke="#c9d4e6" strokeOpacity="0.22" strokeWidth="1.2" fill="none" strokeLinecap="round" />
          </g>
        )}
      </svg>
      <span className="bt-tag">
        <strong className="font-numeric">{displayValue}</strong>
        {isDesktop && sleepComputerOnEnd && (
          <span data-testid="desktop-sleep-indicator" role="img" aria-label="已啟用倒數結束後休眠" title="倒數結束後讓電腦進入休眠" className="bt-tag-mark">
            <svg aria-hidden="true" viewBox="0 0 16 16" fill="none">
              <path d="M8 2.25v4.5M4.75 4.2a5.25 5.25 0 1 0 6.5 0" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </span>
        )}
      </span>
    </button>
  )
}
