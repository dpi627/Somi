// Types for the parts of the vendored papercraft paper-music.js that Somi uses.
import type { AudioBufferLike } from '../../audio/audioContextFactory'

export function midiToHz(midi: number): number

/** One felt-piano note as a mono buffer (peak 0.92). Pure and seeded. */
export function synthFeltPiano(
  midi: number,
  seed?: number,
  sr?: number,
  options?: { duration?: number | null; warmth?: number },
): Float32Array

/** A warm wooden hall impulse response (stereo, unit energy per channel). */
export function makeHallIR(
  ctx: { readonly sampleRate: number; createBuffer(channels: number, length: number, sampleRate: number): AudioBufferLike },
  options?: { duration?: number; seed?: number; preDelay?: number; lpHz?: number },
): AudioBufferLike
