import type {
  AudioBufferLike,
  AudioContextLike,
  AudioNodeLike,
  GainNodeLike,
} from '../audioContextFactory'
import { makeHallIR, midiToHz, synthFeltPiano } from '../../vendor/papercraft/paper-music.js'
import type { SynthVoice } from './score'

/** A scheduled note: stop it early (or before it starts) and disconnect it when it has finished. */
export interface NoteHandle {
  /** Context time after which the note is silent. */
  readonly endAt: number
  stop(when: number): void
  dispose(): void
}

interface Stoppable {
  stop(when?: number): void
}

function makeHandle(endAt: number, sources: Stoppable[], nodes: AudioNodeLike[]): NoteHandle {
  let stopped = false
  return {
    endAt,
    stop(when: number) {
      if (stopped) return
      stopped = true
      for (const source of sources) {
        try {
          source.stop(when)
        } catch {
          // Ignore sources that already stopped
        }
      }
    },
    dispose() {
      for (const node of nodes) {
        try {
          node.disconnect()
        } catch {
          // Ignore nodes that are already disconnected
        }
      }
    },
  }
}

const clamp = (value: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, value))

/** Every voice goes through a panner (also at pan 0), so a centred note is as loud as a panned one. */
function connectPanned(ctx: AudioContextLike, node: AudioNodeLike, dest: AudioNodeLike, pan: number): AudioNodeLike[] {
  if (typeof ctx.createStereoPanner !== 'function') {
    node.connect(dest)
    return []
  }
  const panner = ctx.createStereoPanner()
  panner.pan.value = clamp(pan, -1, 1)
  node.connect(panner)
  panner.connect(dest)
  return [panner]
}

/** How long a felt-piano note rings by itself (s): longer in the bass. Mirrors paper-music.js. */
export function naturalFeltDuration(midi: number): number {
  return clamp(4.1 - (midi - 48) * 0.045, 1.5, 4.6)
}

const feltCaches = new WeakMap<AudioContextLike, Map<string, AudioBufferLike>>()

function feltKey(midi: number, seed: number, warmth: number): string {
  return `${midi}|${seed}|${warmth}`
}

/** True when this pitch is already synthesised for this context. */
export function hasFeltBuffer(ctx: AudioContextLike, midi: number, seed: number, warmth = 1): boolean {
  return feltCaches.get(ctx)?.has(feltKey(midi, seed, warmth)) ?? false
}

/** The felt-piano buffer of a pitch, synthesised once per context, pitch, seed and warmth. */
export function feltBuffer(ctx: AudioContextLike, midi: number, seed: number, warmth = 1): AudioBufferLike {
  let cache = feltCaches.get(ctx)
  if (!cache) {
    cache = new Map()
    feltCaches.set(ctx, cache)
  }
  const key = feltKey(midi, seed, warmth)
  let buffer = cache.get(key)
  if (!buffer) {
    const pcm = synthFeltPiano(midi, seed, ctx.sampleRate, { warmth })
    buffer = ctx.createBuffer(1, pcm.length, ctx.sampleRate)
    buffer.getChannelData(0).set(pcm)
    cache.set(key, buffer)
  }
  return buffer
}

export interface VoiceOptions {
  vel: number
  pan?: number
}

/** A muted felt-piano note (the papercraft kit's synthesis). */
export function playFelt(
  ctx: AudioContextLike,
  dest: AudioNodeLike,
  midi: number,
  when: number,
  { vel, pan = 0, seed = 1, warmth = 1 }: VoiceOptions & { seed?: number; warmth?: number },
): NoteHandle {
  const t0 = Math.max(0, when)
  const buffer = feltBuffer(ctx, midi, seed, warmth)
  const source = ctx.createBufferSource()
  source.buffer = buffer
  const gain = ctx.createGain()
  gain.gain.setValueAtTime(Math.max(0.0005, vel), t0)
  source.connect(gain)
  const routed = connectPanned(ctx, gain, dest, pan)
  source.start(t0)
  return makeHandle(t0 + buffer.duration, [source], [source, gain, ...routed])
}

/** A soft harp or kalimba pluck: a triangle and its octave under a closing low-pass. */
export function playHarp(
  ctx: AudioContextLike,
  dest: AudioNodeLike,
  midi: number,
  when: number,
  { vel, pan = 0, dur = 1.6 }: VoiceOptions & { dur?: number },
): NoteHandle {
  const f0 = midiToHz(midi)
  const t0 = Math.max(0, when)
  const v0 = Math.max(0.0005, vel)
  const d0 = Math.max(0.05, dur)
  const body = ctx.createOscillator()
  const octave = ctx.createOscillator()
  body.type = 'triangle'
  body.frequency.setValueAtTime(f0, t0)
  octave.type = 'sine'
  octave.frequency.setValueAtTime(f0 * 2, t0)
  const bodyGain = ctx.createGain()
  const octaveGain = ctx.createGain()
  const lowpass = ctx.createBiquadFilter()
  bodyGain.gain.setValueAtTime(0.0001, t0)
  bodyGain.gain.linearRampToValueAtTime(v0, t0 + 0.012)
  bodyGain.gain.exponentialRampToValueAtTime(0.0004, t0 + d0)
  octaveGain.gain.setValueAtTime(0.0001, t0)
  octaveGain.gain.linearRampToValueAtTime(Math.max(0.0005, v0 * 0.24), t0 + 0.008)
  octaveGain.gain.exponentialRampToValueAtTime(0.0004, t0 + d0 * 0.45)
  lowpass.type = 'lowpass'
  lowpass.frequency.setValueAtTime(clamp(f0 * 4, 900, 2800), t0)
  lowpass.frequency.exponentialRampToValueAtTime(clamp(f0 * 1.4, 420, 1200), t0 + d0 * 0.7)
  body.connect(bodyGain)
  octave.connect(octaveGain)
  bodyGain.connect(lowpass)
  octaveGain.connect(lowpass)
  const routed = connectPanned(ctx, lowpass, dest, pan)
  const end = t0 + d0 + 0.05
  body.start(t0)
  octave.start(t0)
  body.stop(end)
  octave.stop(end)
  return makeHandle(end, [body, octave], [body, octave, bodyGain, octaveGain, lowpass, ...routed])
}

/** A warm bell or music-box chime: three sine partials, the upper ones dying first. */
export function playBell(
  ctx: AudioContextLike,
  dest: AudioNodeLike,
  midi: number,
  when: number,
  { vel, pan = 0, dur = 2.6 }: VoiceOptions & { dur?: number },
): NoteHandle {
  const f0 = midiToHz(midi)
  const t0 = Math.max(0, when)
  const v0 = Math.max(0.0005, vel)
  const d0 = Math.max(0.08, dur)
  const out = ctx.createGain()
  out.gain.setValueAtTime(1, t0)
  const routed = connectPanned(ctx, out, dest, pan)
  const sources: Stoppable[] = []
  const nodes: AudioNodeLike[] = [out, ...routed]
  const partials: ReadonlyArray<readonly [mult: number, amp: number, decay: number]> = [
    [1, 1, 1],
    [2, 0.3, 0.5],
    [3, 0.1, 0.26],
  ]
  for (const [mult, amp, decay] of partials) {
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(f0 * mult, t0)
    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, t0)
    gain.gain.linearRampToValueAtTime(Math.max(0.0004, v0 * amp), t0 + 0.014)
    gain.gain.exponentialRampToValueAtTime(0.0003, t0 + d0 * decay)
    osc.connect(gain)
    gain.connect(out)
    osc.start(t0)
    osc.stop(t0 + d0 * decay + 0.05)
    sources.push(osc)
    nodes.push(osc, gain)
  }
  return makeHandle(t0 + d0 + 0.05, sources, nodes)
}

const SYNTH_SHAPES = {
  chip:  { wave: 'square', attack: 0.008, hold: 0.09, decay: 0.21 },
  pulse: { wave: 'triangle', attack: 0.012, hold: 0.06, decay: 0.38 },
  synth: { wave: 'sawtooth', attack: 0.12, hold: 0.22, decay: 1.6 },
  kick:  { wave: 'sine', attack: 0.005, hold: 0.012, decay: 0.32 },
} as const

/** A single oscillator per note, with a short gate for the chip lead and a pitch drop for the kick. */
export function playSynth(
  ctx: AudioContextLike,
  dest: AudioNodeLike,
  voice: SynthVoice,
  midi: number,
  when: number,
  { vel, pan = 0 }: VoiceOptions,
): NoteHandle {
  const { wave, attack, hold, decay } = SYNTH_SHAPES[voice]
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  const start = Math.max(0, when)
  const end = start + decay
  const pitch = midiToHz(midi)
  osc.type = wave
  if (voice === 'kick') {
    osc.frequency.setValueAtTime(pitch * 2.8, start)
    osc.frequency.exponentialRampToValueAtTime(pitch, start + 0.064)
  } else {
    osc.frequency.setValueAtTime(pitch, start)
  }
  gain.gain.setValueAtTime(0, start)
  gain.gain.linearRampToValueAtTime(vel, start + attack)
  gain.gain.linearRampToValueAtTime(vel * 0.8, start + hold)
  gain.gain.exponentialRampToValueAtTime(0.0001, end)
  osc.connect(gain)
  const routed = connectPanned(ctx, gain, dest, pan)
  osc.start(start)
  osc.stop(end)
  return makeHandle(end, [osc], [osc, gain, ...routed])
}

export interface Hall {
  /** Feed voices in here. */
  input: GainNodeLike
  /** Connect this to the track output. */
  output: GainNodeLike
  nodes: AudioNodeLike[]
}

/** A dark wooden hall: dry and convolved paths summed. */
export function createHall(
  ctx: AudioContextLike,
  { duration = 3.6, seed = 17, lpHz = 1700, wet = 0.4, dry = 0.82 }: {
    duration?: number
    seed?: number
    lpHz?: number
    wet?: number
    dry?: number
  } = {},
): Hall {
  const now = ctx.currentTime
  const input = ctx.createGain()
  const output = ctx.createGain()
  const dryGain = ctx.createGain()
  const wetGain = ctx.createGain()
  const convolver = ctx.createConvolver()
  convolver.normalize = false
  convolver.buffer = makeHallIR(ctx, { duration, seed, preDelay: 0.022, lpHz })
  dryGain.gain.setValueAtTime(dry, now)
  wetGain.gain.setValueAtTime(wet, now)
  input.connect(dryGain)
  input.connect(convolver)
  convolver.connect(wetGain)
  dryGain.connect(output)
  wetGain.connect(output)
  return { input, output, nodes: [input, output, dryGain, wetGain, convolver] }
}
