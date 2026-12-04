import type {
  AudioBufferLike,
  AudioBufferSourceNodeLike,
  AudioContextLike,
  AudioNodeLike,
  AudioParamLike,
  GainNodeLike,
  OscillatorNodeLike,
} from '../audioContextFactory'
import { BREATH, BREATH_CYCLE_SEC } from '../breath'
import { createBrownNoiseBuffer, createPinkNoiseBuffer } from '../noiseGenerator'
import { mulberry32, synthCrickets, synthDrip, synthFrogCall, synthPatter } from './bedTextures'

/** The places a bed can sound like. Each is synthesised from noise, filters and pre-rendered grains. */
export type BedLayerKind = 'wind' | 'creek' | 'tide' | 'rain' | 'drips' | 'crickets' | 'frogs'

export interface BedLayerSpec {
  kind: BedLayerKind
  /** Linear level of the layer (1 = its designed level). */
  level: number
}

interface BedBuffers {
  pink: AudioBufferLike
  brown: AudioBufferLike
  patter?: AudioBufferLike
  leaves?: AudioBufferLike
  drips?: AudioBufferLike[]
  crickets?: AudioBufferLike[]
  frogs?: AudioBufferLike[]
}

const bufferCaches = new WeakMap<AudioContextLike, BedBuffers>()

function toBuffer(ctx: AudioContextLike, pcm: Float32Array): AudioBufferLike {
  const buffer = ctx.createBuffer(1, pcm.length, ctx.sampleRate)
  buffer.getChannelData(0).set(pcm)
  return buffer
}

/** Renders (once per context) every buffer the given layers need. */
export function prepareBedBuffers(ctx: AudioContextLike, kinds: readonly BedLayerKind[]): BedBuffers {
  let buffers = bufferCaches.get(ctx)
  if (!buffers) {
    buffers = { pink: createPinkNoiseBuffer(ctx, 6), brown: createBrownNoiseBuffer(ctx, 6) }
    bufferCaches.set(ctx, buffers)
  }
  const sr = ctx.sampleRate
  if (kinds.includes('rain')) {
    buffers.patter ??= toBuffer(ctx, synthPatter(sr, 3.7, 70, 11))
    buffers.leaves ??= toBuffer(ctx, synthPatter(sr, 5.3, 9, 23, [6, 18]))
  }
  if (kinds.includes('drips')) {
    buffers.drips ??= [31, 37, 41].map((seed) => toBuffer(ctx, synthDrip(sr, seed)))
  }
  if (kinds.includes('crickets')) {
    buffers.crickets ??= [
      toBuffer(ctx, synthCrickets(sr, 7.3, 4, 51)),
      toBuffer(ctx, synthCrickets(sr, 11.9, 3, 57)),
    ]
  }
  if (kinds.includes('frogs')) {
    buffers.frogs ??= [61, 67, 71].map((seed) => toBuffer(ctx, synthFrogCall(sr, seed)))
  }
  return buffers
}

interface BreathSwell {
  param: AudioParamLike
  low: number
  high: number
}

interface EventLayer {
  kind: 'drips' | 'frogs'
  level: number
  nextAt: number
}

interface OneShot {
  endAt: number
  nodes: AudioNodeLike[]
  source: AudioBufferSourceNodeLike
}

/**
 * A nature bed: looping noise layers shaped by filters, breath-synchronised swells (wind and tide rise for 4 s and
 * fall for 6 s), and sparse one-shot events (drips, frog calls) scheduled ahead with the music.
 */
export class NatureBed {
  private readonly ctx: AudioContextLike
  private readonly output: GainNodeLike
  private readonly layers: readonly BedLayerSpec[]
  private readonly rnd: () => number
  private readonly buffers: BedBuffers

  private loops: Array<AudioBufferSourceNodeLike | OscillatorNodeLike> = []
  private nodes: AudioNodeLike[] = []
  private swells: BreathSwell[] = []
  private events: EventLayer[] = []
  private oneShots: OneShot[] = []
  private nextBreathAt = 0
  private started = false

  constructor(ctx: AudioContextLike, dest: AudioNodeLike, layers: readonly BedLayerSpec[], seed = 1) {
    this.ctx = ctx
    this.layers = layers
    this.rnd = mulberry32(seed)
    this.buffers = prepareBedBuffers(ctx, layers.map((layer) => layer.kind))
    this.output = ctx.createGain()
    this.output.gain.setValueAtTime(1, ctx.currentTime)
    this.output.connect(dest)
    this.nodes.push(this.output)
  }

  /** One-shot events currently scheduled or ringing. */
  get eventCount(): number {
    return this.oneShots.length
  }

  start(at: number): void {
    if (this.started) return
    this.started = true
    this.nextBreathAt = at
    for (const layer of this.layers) this.buildLayer(layer, at)
  }

  /** Schedules breath swells and events up to `until`, and releases finished one-shots. */
  scheduleAhead(until: number): void {
    if (!this.started) return
    const now = this.ctx.currentTime
    this.releaseFinished(now)
    // After a stall (a throttled background tab), skip what is already past instead of firing it all at once;
    // breath cycles skip whole cycles so the swell stays in phase with the session
    if (this.nextBreathAt < now) {
      this.nextBreathAt += Math.ceil((now - this.nextBreathAt) / BREATH_CYCLE_SEC) * BREATH_CYCLE_SEC
    }
    for (const event of this.events) {
      if (event.nextAt < now) event.nextAt = now + 0.2 + this.rnd()
    }
    while (this.nextBreathAt < until) {
      const t = this.nextBreathAt
      for (const { param, low, high } of this.swells) {
        param.setValueAtTime(low, t)
        param.linearRampToValueAtTime(high, t + BREATH.inhaleSec)
        param.linearRampToValueAtTime(low, t + BREATH_CYCLE_SEC)
      }
      this.nextBreathAt += BREATH_CYCLE_SEC
    }
    for (const event of this.events) {
      while (event.nextAt < until) {
        this.trigger(event, event.nextAt)
        event.nextAt += event.kind === 'drips' ? 1.1 + this.rnd() * 2.6 : 5 + this.rnd() * 9
      }
    }
  }

  stop(at: number): void {
    for (const loop of this.loops) {
      try {
        loop.stop(at)
      } catch {
        // Ignore sources that already stopped
      }
    }
    for (const shot of this.oneShots) {
      try {
        shot.source.stop(at)
      } catch {
        // Ignore sources that already stopped
      }
    }
    this.events = []
  }

  dispose(): void {
    this.stop(this.ctx.currentTime)
    for (const shot of this.oneShots) for (const node of shot.nodes) safeDisconnect(node)
    for (const node of this.nodes) safeDisconnect(node)
    this.oneShots = []
    this.nodes = []
    this.loops = []
    this.swells = []
  }

  private loop(buffer: AudioBufferLike, at: number): AudioBufferSourceNodeLike {
    const source = this.ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    // start each loop at its own offset, so layers sharing a buffer never phase together
    source.start(at, this.rnd() * buffer.duration)
    this.loops.push(source)
    this.nodes.push(source)
    return source
  }

  private filter(type: BiquadFilterType, hz: number, q: number, at: number) {
    const filter = this.ctx.createBiquadFilter()
    filter.type = type
    filter.frequency.setValueAtTime(hz, at)
    filter.Q.setValueAtTime(q, at)
    this.nodes.push(filter)
    return filter
  }

  private gain(value: number, at: number): GainNodeLike {
    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(value, at)
    this.nodes.push(gain)
    return gain
  }

  /** A slow sine LFO driving `param` by +-depth. */
  private lfo(param: AudioParamLike, hz: number, depth: number, at: number): void {
    const osc = this.ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(hz, at)
    const amount = this.gain(depth, at)
    osc.connect(amount)
    amount.connect(param)
    osc.start(at)
    this.loops.push(osc)
    this.nodes.push(osc)
  }

  private chain(source: AudioNodeLike, ...stages: AudioNodeLike[]): void {
    let node = source
    for (const stage of stages) {
      node.connect(stage)
      node = stage
    }
    node.connect(this.output)
  }

  private buildLayer({ kind, level }: BedLayerSpec, at: number): void {
    const { pink, brown } = this.buffers
    switch (kind) {
      case 'wind': {
        // a low breathing body and a lighter gust that wanders on its own slow cycle
        const body = this.gain(0.3 * level, at)
        this.chain(this.loop(brown, at), this.filter('bandpass', 380, 0.6, at), body)
        this.swells.push({ param: body.gain, low: 0.3 * level, high: 0.55 * level })
        const gust = this.gain(0.22 * level, at)
        this.chain(this.loop(pink, at), this.filter('lowpass', 1100, 0.5, at), gust)
        this.lfo(gust.gain, 0.043, 0.1 * level, at)
        break
      }
      case 'creek': {
        this.chain(this.loop(pink, at), this.filter('bandpass', 900, 0.7, at), this.gain(0.9 * level, at))
        const babbleFilter = this.filter('bandpass', 2100, 1.4, at)
        const babble = this.gain(0.75 * level, at)
        this.chain(this.loop(pink, at), babbleFilter, babble)
        this.lfo(babbleFilter.frequency, 0.9, 320, at)
        this.lfo(babble.gain, 1.7, 0.18 * level, at)
        this.chain(this.loop(brown, at), this.filter('lowpass', 260, 0.7, at), this.gain(0.22 * level, at))
        break
      }
      case 'tide': {
        // the wave rolls in over the inhale and draws back over the exhale
        const shore = this.filter('lowpass', 380, 0.6, at)
        const swell = this.gain(0.15 * level, at)
        this.chain(this.loop(brown, at), shore, swell)
        this.swells.push({ param: swell.gain, low: 0.14 * level, high: 0.6 * level })
        this.swells.push({ param: shore.frequency, low: 360, high: 950 })
        const foam = this.gain(0, at)
        this.chain(this.loop(pink, at), this.filter('highpass', 1500, 0.6, at), foam)
        this.swells.push({ param: foam.gain, low: 0.01 * level, high: 0.22 * level })
        break
      }
      case 'rain': {
        const { patter, leaves } = this.buffers
        this.chain(
          this.loop(pink, at),
          this.filter('highpass', 600, 0.6, at),
          this.filter('lowpass', 2600, 0.6, at),
          this.gain(0.8 * level, at),
        )
        if (patter) this.chain(this.loop(patter, at), this.filter('bandpass', 2000, 0.6, at), this.gain(0.32 * level, at))
        if (leaves) this.chain(this.loop(leaves, at), this.filter('lowpass', 1200, 0.7, at), this.gain(0.34 * level, at))
        break
      }
      case 'crickets': {
        for (const chorus of this.buffers.crickets ?? []) {
          this.chain(this.loop(chorus, at), this.gain(0.11 * level, at))
        }
        break
      }
      case 'drips':
      case 'frogs':
        this.events.push({ kind, level, nextAt: at + 0.8 + this.rnd() * (kind === 'drips' ? 1.5 : 4) })
        break
    }
  }

  private trigger(event: EventLayer, at: number): void {
    const pool = event.kind === 'drips' ? this.buffers.drips : this.buffers.frogs
    if (!pool || pool.length === 0) return
    const buffer = pool[Math.floor(this.rnd() * pool.length)]
    const source = this.ctx.createBufferSource()
    source.buffer = buffer
    const level = event.kind === 'drips' ? 0.12 + this.rnd() * 0.1 : 0.08 + this.rnd() * 0.08
    const gain = this.ctx.createGain()
    gain.gain.setValueAtTime(level * event.level, at)
    const nodes: AudioNodeLike[] = [source, gain]
    source.connect(gain)
    let last: AudioNodeLike = gain
    if (event.kind === 'frogs') {
      const lowpass = this.ctx.createBiquadFilter()
      lowpass.type = 'lowpass'
      lowpass.frequency.setValueAtTime(1400, at)
      gain.connect(lowpass)
      nodes.push(lowpass)
      last = lowpass
    }
    if (typeof this.ctx.createStereoPanner === 'function') {
      const panner = this.ctx.createStereoPanner()
      panner.pan.value = (this.rnd() * 2 - 1) * 0.7
      last.connect(panner)
      nodes.push(panner)
      last = panner
    }
    last.connect(this.output)
    source.start(at)
    this.oneShots.push({ endAt: at + buffer.duration, nodes, source })
  }

  private releaseFinished(now: number): void {
    if (this.oneShots.length === 0) return
    const live: OneShot[] = []
    for (const shot of this.oneShots) {
      if (shot.endAt < now - 0.05) {
        for (const node of shot.nodes) safeDisconnect(node)
      } else {
        live.push(shot)
      }
    }
    this.oneShots = live
  }
}

function safeDisconnect(node: AudioNodeLike): void {
  try {
    node.disconnect()
  } catch {
    // Ignore nodes that are already disconnected
  }
}
