import type { AudioBufferLike, AudioContextLike } from './audioContextFactory'

const SAFE_MAX_AMPLITUDE = 0.95
const LOOP_CROSSFADE_SAMPLES = 256

function clampSample(sample: number): number {
  if (!Number.isFinite(sample)) return 0
  if (sample > SAFE_MAX_AMPLITUDE) return SAFE_MAX_AMPLITUDE
  if (sample < -SAFE_MAX_AMPLITUDE) return -SAFE_MAX_AMPLITUDE
  return sample
}

/** Continue the filter past the end, then blend that continuation into the original attack.
 * The sample after wrap is the actual next sample, avoiding a repeating gap or click. */
function noiseLoop(ctx: AudioContextLike, durationSec: number, next: () => number): AudioBufferLike {
  const length = Math.max(1024, Math.floor(ctx.sampleRate * durationSec))
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < length; i += 1) data[i] = clampSample(next())
  for (let i = 0; i < LOOP_CROSSFADE_SAMPLES; i += 1) {
    const t = i / LOOP_CROSSFADE_SAMPLES
    data[i] = clampSample(next() * (1 - t) + data[i] * t)
  }
  return buffer
}

export function createPinkNoiseBuffer(
  ctx: AudioContextLike,
  durationSec = 4,
): AudioBufferLike {
  let b0 = 0
  let b1 = 0
  let b2 = 0
  let b3 = 0
  let b4 = 0
  let b5 = 0
  let b6 = 0

  return noiseLoop(ctx, durationSec, () => {
    const white = Math.random() * 2 - 1
    b0 = 0.99886 * b0 + white * 0.0555179
    b1 = 0.99332 * b1 + white * 0.0750759
    b2 = 0.969 * b2 + white * 0.153852
    b3 = 0.8665 * b3 + white * 0.3104856
    b4 = 0.55 * b4 + white * 0.5329522
    b5 = -0.7616 * b5 - white * 0.016898
    const pink = b0 + b1 + b2 + b3 + b4 + b5 + b6 + white * 0.5362
    b6 = white * 0.115926
    return pink * 0.11
  })
}

export function createBrownNoiseBuffer(
  ctx: AudioContextLike,
  durationSec = 4,
): AudioBufferLike {
  let lastOut = 0
  return noiseLoop(ctx, durationSec, () => {
    const white = Math.random() * 2 - 1
    lastOut = (lastOut + 0.02 * white) / 1.02
    return lastOut * 3.5
  })
}
