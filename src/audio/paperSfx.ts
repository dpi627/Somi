import type { AudioBufferLike, AudioContextLike } from './audioContextFactory'
import { FLAP_PRESETS, flapParams, hashSeed, synthFlap } from '../vendor/papercraft/paper-sound.js'

/** The paper gestures that make a sound. Everything else (hover, scroll, drags) stays silent. */
export type SfxKind = 'open' | 'close' | 'drop' | 'arm' | 'unfold' | 'fold'

const SFX_SHAPE: Record<SfxKind, { size: number; up: boolean }> = {
  open: { size: 0.85, up: true },
  close: { size: 0.85, up: false },
  drop: { size: 0.45, up: false },
  arm: { size: 0.18, up: true },
  unfold: { size: 0.32, up: true },
  fold: { size: 0.32, up: false },
}

/** Flap onsets stay at least this far apart: one gesture, one sound, then silence. */
export const SFX_MIN_GAP_SEC = 0.55
const VARIANTS = 3

export interface RenderedSfx {
  buffer: AudioBufferLike
  level: number
}

const sfxCaches = new WeakMap<AudioContextLike, Map<string, RenderedSfx>>()

/** A flap for this gesture: one of a few seeded variants, synthesised once per context (the soft voicing). */
export function renderSfx(ctx: AudioContextLike, kind: SfxKind, variant: number): RenderedSfx {
  let cache = sfxCaches.get(ctx)
  if (!cache) {
    cache = new Map()
    sfxCaches.set(ctx, cache)
  }
  const key = `${kind}|${variant % VARIANTS}`
  let rendered = cache.get(key)
  if (!rendered) {
    const { size, up } = SFX_SHAPE[kind]
    const voicing = FLAP_PRESETS.soft
    const params = flapParams({ size, up, seed: hashSeed('somi', kind, variant % VARIANTS) }, voicing)
    const pcm = synthFlap(
      { size, up, pitch: params.pitch, dur: params.dur, seed: params.synthSeed, sr: ctx.sampleRate },
      voicing,
    )
    const buffer = ctx.createBuffer(1, pcm.length, ctx.sampleRate)
    buffer.getChannelData(0).set(pcm)
    rendered = { buffer, level: params.level }
    cache.set(key, rendered)
  }
  return rendered
}
