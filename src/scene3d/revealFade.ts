import { REVEAL_FADE_MS } from './timings'

/**
 * How much of the paper tag is still there `msSinceRelease` after the finger lifts off the sleeper: 1 at the moment
 * of release, 0 once REVEAL_FADE_MS has passed (React drops the tag then, so anything left would vanish in one frame).
 * Pressing again brings the tag straight back to 1; this only shapes the way it goes.
 *
 * The world calls it every frame while the tag fades (no three.js here, so it is tested on its own).
 */
export function revealOpacity(msSinceRelease: number): number {
  // TODO(you): shape the fade. Placeholder: a straight line from 1 to 0 over REVEAL_FADE_MS.
  const t = Math.min(1, Math.max(0, msSinceRelease / REVEAL_FADE_MS))
  return 1 - t
}
