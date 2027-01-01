import { DEFAULT_PREFERENCES, type NoiseType, type TrackId, type TrackMode } from '../types/somi'
import { clamp01 } from '../utils/colorAndMath'
import {
  createBrowserAudioContext,
  type AudioBufferLike,
  type AudioBufferSourceNodeLike,
  type AudioContextFactory,
  type AudioContextLike,
  type AudioParamLike,
  type BiquadFilterNodeLike,
  type DynamicsCompressorNodeLike,
  type GainNodeLike,
} from './audioContextFactory'
import { createBrownNoiseBuffer, createPinkNoiseBuffer } from './noiseGenerator'
import { SFX_MIN_GAP_SEC, renderSfx, type SfxKind } from './paperSfx'
import type { PlayOptions, SoundEngine, SoundEngineEvent, SwitchTrackOptions } from './soundEngine'
import type { TrackSource, TrackSourceFactory } from './trackSource'
import { createBambooRainTrack } from './tracks/bambooRain'
import { createCloudForestTrack } from './tracks/cloudForest'
import { createFireflyCreekTrack } from './tracks/fireflyCreek'
import { FOCUS_SOURCES } from './tracks/focus'
import { createMoonTideTrack } from './tracks/moonTide'
import { createStarryPaddiesTrack } from './tracks/starryPaddies'

const MASTER_LOWPASS_HZ = 3800
const NOISE_HEADROOM = 0.35
const SLEEP_FADE_FLOOR = 0.0001
const DEFAULT_FADE_SEC = 1.5
/** Paper sounds sit ~18 dB under the music's peak (papercraft sound guide, section 6). */
const SFX_LEVEL = 0.5

function cancelAndSetValue(param: AudioParamLike, value: number, now: number): void {
  param.cancelScheduledValues(now)
  param.setValueAtTime(value, now)
}

export interface WebAudioSoundEngineOptions {
  createAudioContext?: AudioContextFactory
  trackSources?: Partial<Record<TrackId, TrackSourceFactory>>
}

interface ActiveTrackState {
  id: TrackId
  source: TrackSource
  gainNode: GainNodeLike
}

interface FadingTrackEntry {
  track: ActiveTrackState
  timer: ReturnType<typeof setTimeout>
}

export class WebAudioSoundEngine implements SoundEngine {
  private readonly createAudioContext: AudioContextFactory
  private readonly trackFactories: Record<TrackMode, Partial<Record<TrackId, TrackSourceFactory>>>
  private readonly listeners = new Set<(event: SoundEngineEvent) => void>()

  private ctx: AudioContextLike | null = null
  private mixBus: GainNodeLike | null = null
  private lowpassFilter: BiquadFilterNodeLike | null = null
  private compressor: DynamicsCompressorNodeLike | null = null
  private sleepFadeGain: GainNodeLike | null = null
  private masterGain: GainNodeLike | null = null
  private sfxGain: GainNodeLike | null = null
  private lastSfxAt = -Infinity
  private sfxCount = 0

  private activeTrack: ActiveTrackState | null = null
  private noiseGain: GainNodeLike | null = null
  private noiseSource: AudioBufferSourceNodeLike | null = null
  private noiseSourceStopping = false
  private pinkNoiseBuffer: AudioBufferLike | null = null
  private brownNoiseBuffer: AudioBufferLike | null = null

  private masterVolume = DEFAULT_PREFERENCES.masterVolume
  private muted = false
  private noiseType: NoiseType = DEFAULT_PREFERENCES.noiseType
  private noiseLevel = DEFAULT_PREFERENCES.noiseLevel
  private isPlaying = false
  private operationToken = 0
  private stopTimer: ReturnType<typeof setTimeout> | null = null
  private readonly fadingOutTracks = new Set<FadingTrackEntry>()
  private sessionStartedAt = 0
  private arcLengthSec: number | null = null

  constructor(options: WebAudioSoundEngineOptions = {}) {
    this.createAudioContext = options.createAudioContext ?? createBrowserAudioContext
    this.trackFactories = {
      sleep: {
        'cloud-forest': createCloudForestTrack,
        'firefly-creek': createFireflyCreekTrack,
        'moon-tide': createMoonTideTrack,
        'bamboo-rain': createBambooRainTrack,
        'starry-paddies': createStarryPaddiesTrack,
        ...options.trackSources,
      },
      focus: FOCUS_SOURCES,
    }
  }

  async play(trackId: TrackId, options?: PlayOptions): Promise<void> {
    const fadeInSec = options?.fadeInSec ?? DEFAULT_FADE_SEC
    const token = ++this.operationToken
    this.clearStopTimer()
    this.disposeFadingOutTracks()

    const factory = this.trackFactories[options?.mode ?? 'sleep'][trackId]
    if (!factory) {
      this.cleanupActivePlayback()
      this.emit({ type: 'error', message: `Track "${trackId}" is not available` })
      return
    }

    let source: TrackSource | null = null
    try {
      // Make a suspended resume cancellable before it has produced an audio context.
      this.emit({ type: 'loading', trackId, progress: 0 })
      const ctx = await this.ensureAudioGraph()
      if (token !== this.operationToken) return

      source = factory()
      await source.prepare(ctx, (progress) => {
        if (token === this.operationToken) {
          this.emit({ type: 'loading', trackId, progress })
        }
      })
      if (token !== this.operationToken) {
        source.dispose()
        return
      }
      this.emit({ type: 'ready', trackId })

      if (this.activeTrack) {
        this.activeTrack.source.dispose()
        this.activeTrack.gainNode.disconnect()
        this.activeTrack = null
      }

      const now = ctx.currentTime
      const trackGain = ctx.createGain()
      trackGain.gain.setValueAtTime(1, now)
      trackGain.connect(this.mixBus!)
      // a fresh play begins a new listening session: the sleep arc starts over
      this.sessionStartedAt = now
      source.start(ctx, trackGain, { sessionStartedAt: now, arcLengthSec: this.arcLengthSec })
      this.activeTrack = { id: trackId, source, gainNode: trackGain }

      if (this.noiseSourceStopping) {
        this.stopNoiseSource()
      }
      this.syncNoiseOutput(ctx, now)

      const sleepGain = this.sleepFadeGain!.gain
      cancelAndSetValue(sleepGain, 1, now)

      this.rampMasterGain(fadeInSec)

      this.isPlaying = true
      this.emit({ type: 'playing', trackId })
    } catch (err) {
      source?.dispose()
      if (token !== this.operationToken) return
      this.cleanupActivePlayback()
      const message = err instanceof Error ? err.message : 'Unable to start audio playback'
      this.emit({ type: 'error', message })
    }
  }

  async pause(options?: { fadeOutSec?: number }): Promise<void> {
    const fadeOutSec = options?.fadeOutSec ?? DEFAULT_FADE_SEC
    const token = ++this.operationToken
    this.clearStopTimer()
    this.isPlaying = false

    const ctx = this.ctx
    if (!ctx || !this.masterGain) {
      this.emit({ type: 'paused' })
      return
    }

    const now = ctx.currentTime
    if (this.sleepFadeGain) {
      const sleepParam = this.sleepFadeGain.gain
      cancelAndSetValue(sleepParam, clamp01(sleepParam.value), now)
    }

    this.rampMasterGain(fadeOutSec, 0)

    const stopAt = now + fadeOutSec + 0.05
    const trackToStop = this.activeTrack
    if (trackToStop) {
      trackToStop.source.stop(stopAt)
    }

    if (this.noiseGain && this.noiseSource) {
      cancelAndSetValue(this.noiseGain.gain, clamp01(this.noiseGain.gain.value), now)
      this.noiseGain.gain.linearRampToValueAtTime(0, now + Math.max(0.01, fadeOutSec))
      try {
        this.noiseSource.stop(stopAt)
        this.noiseSourceStopping = true
      } catch {
        // Ignore already-stopped source
      }
    }

    this.emit({ type: 'paused' })

    this.stopTimer = setTimeout(() => {
      if (token !== this.operationToken) return
      if (this.activeTrack === trackToStop && trackToStop) {
        trackToStop.source.dispose()
        trackToStop.gainNode.disconnect()
        this.activeTrack = null
      }
      this.disposeFadingOutTracks()
      this.stopNoiseSource()
    }, Math.ceil((fadeOutSec + 0.06) * 1000))
  }

  async switchTrack(trackId: TrackId, options?: SwitchTrackOptions): Promise<void> {
    const crossfadeSec = options?.crossfadeSec ?? DEFAULT_FADE_SEC
    if (!this.isPlaying || !this.ctx || !this.activeTrack) {
      await this.play(trackId, { fadeInSec: crossfadeSec, mode: options?.mode })
      return
    }

    const factory = this.trackFactories[options?.mode ?? 'sleep'][trackId]
    if (!factory) {
      this.operationToken += 1
      this.cleanupActivePlayback()
      this.emit({ type: 'error', message: `Track "${trackId}" is not available` })
      return
    }

    const token = ++this.operationToken
    this.clearStopTimer()

    let nextSource: TrackSource | null = null
    try {
      // Make a suspended resume cancellable before it has produced an audio context.
      this.emit({ type: 'loading', trackId, progress: 0 })
      const ctx = await this.ensureAudioGraph()
      if (token !== this.operationToken) return

      nextSource = factory()
      await nextSource.prepare(ctx, (progress) => {
        if (token === this.operationToken) {
          this.emit({ type: 'loading', trackId, progress })
        }
      })
      if (token !== this.operationToken) {
        nextSource.dispose()
        return
      }
      this.emit({ type: 'ready', trackId })

      const now = ctx.currentTime
      const previousTrack = this.activeTrack

      const nextGain = ctx.createGain()
      cancelAndSetValue(nextGain.gain, 0, now)
      nextGain.gain.linearRampToValueAtTime(1, now + Math.max(0.01, crossfadeSec))
      nextGain.connect(this.mixBus!)
      // switching records keeps the session: the new track picks up the sleep arc where it is
      nextSource.start(ctx, nextGain, {
        sessionStartedAt: this.sessionStartedAt,
        arcLengthSec: this.arcLengthSec,
      })

      this.activeTrack = { id: trackId, source: nextSource, gainNode: nextGain }

      if (previousTrack) {
        const prevGain = previousTrack.gainNode.gain
        cancelAndSetValue(prevGain, clamp01(prevGain.value), now)
        prevGain.linearRampToValueAtTime(0, now + Math.max(0.01, crossfadeSec))
        previousTrack.source.stop(now + crossfadeSec + 0.05)

        const entry: FadingTrackEntry = {
          track: previousTrack,
          timer: setTimeout(() => {
            this.fadingOutTracks.delete(entry)
            previousTrack.source.dispose()
            previousTrack.gainNode.disconnect()
          }, Math.ceil((crossfadeSec + 0.06) * 1000)),
        }
        this.fadingOutTracks.add(entry)
      }

      this.emit({ type: 'playing', trackId })
    } catch (err) {
      nextSource?.dispose()
      if (token !== this.operationToken) return
      this.cleanupActivePlayback()
      const message = err instanceof Error ? err.message : 'Unable to switch track'
      this.emit({ type: 'error', message })
    }
  }

  setMasterVolume(volume: number): void {
    this.masterVolume = clamp01(volume)
    if (this.isPlaying) {
      this.rampMasterGain(0.05)
    }
  }

  setMuted(muted: boolean): void {
    this.muted = muted
    if (this.isPlaying) {
      this.rampMasterGain(0.05)
    }
  }

  setSleepArcLength(seconds: number | null): void {
    this.arcLengthSec = seconds
    this.activeTrack?.source.setArcLength?.(seconds)
  }

  playSfx(kind: SfxKind): void {
    if (this.muted || this.masterVolume <= 0) return
    void this.ensureAudioGraph()
      .then((ctx) => {
        const now = ctx.currentTime
        if (now - this.lastSfxAt < SFX_MIN_GAP_SEC) return
        this.lastSfxAt = now
        if (!this.sfxGain) {
          this.sfxGain = ctx.createGain()
          this.sfxGain.connect(ctx.destination)
        }
        const { buffer, level } = renderSfx(ctx, kind, this.sfxCount++)
        const source = ctx.createBufferSource()
        source.buffer = buffer
        const gain = ctx.createGain()
        gain.gain.setValueAtTime(level * SFX_LEVEL * this.effectiveVolume(), now)
        source.connect(gain)
        gain.connect(this.sfxGain)
        source.start(now + 0.01)
        setTimeout(() => {
          try {
            source.disconnect()
            gain.disconnect()
          } catch {
            // Ignore nodes already released with the context
          }
        }, Math.ceil((buffer.duration + 0.1) * 1000))
      })
      .catch(() => {
        // A paper sound is decoration: never let it surface an error
      })
  }

  setNoise(type: NoiseType, level: number): void {
    this.noiseType = type
    this.noiseLevel = clamp01(level)
    if (!this.ctx || !this.isPlaying) return
    this.syncNoiseOutput(this.ctx, this.ctx.currentTime)
  }

  scheduleSleepFadeOut(durationSec: number): void {
    if (!this.ctx || !this.sleepFadeGain) return
    const now = this.ctx.currentTime
    const gainParam = this.sleepFadeGain.gain
    const currentVal = Math.max(gainParam.value, SLEEP_FADE_FLOOR)
    cancelAndSetValue(gainParam, currentVal, now)
    gainParam.exponentialRampToValueAtTime(SLEEP_FADE_FLOOR, now + Math.max(0.01, durationSec))
  }

  cancelSleepFadeOut(): void {
    if (!this.ctx || !this.sleepFadeGain) return
    const now = this.ctx.currentTime
    const gainParam = this.sleepFadeGain.gain
    const currentVal = Math.max(gainParam.value, SLEEP_FADE_FLOOR)
    cancelAndSetValue(gainParam, currentVal, now)
    gainParam.linearRampToValueAtTime(1, now + 0.5)
  }

  subscribe(listener: (event: SoundEngineEvent) => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  dispose(): void {
    this.operationToken += 1
    this.clearStopTimer()
    this.disposeFadingOutTracks()
    this.isPlaying = false

    if (this.activeTrack) {
      this.activeTrack.source.dispose()
      this.activeTrack.gainNode.disconnect()
      this.activeTrack = null
    }

    this.stopNoiseSource()
    this.noiseGain?.disconnect()
    this.mixBus?.disconnect()
    this.lowpassFilter?.disconnect()
    this.compressor?.disconnect()
    this.sleepFadeGain?.disconnect()
    this.masterGain?.disconnect()
    this.sfxGain?.disconnect()

    if (this.ctx && this.ctx.state !== 'closed') {
      void this.ctx.close()
    }

    this.ctx = null
    this.mixBus = null
    this.lowpassFilter = null
    this.compressor = null
    this.sleepFadeGain = null
    this.masterGain = null
    this.sfxGain = null
    this.noiseGain = null
    this.listeners.clear()
  }

  private effectiveVolume(): number {
    return this.muted ? 0 : this.masterVolume
  }

  private rampMasterGain(durationSec: number, target = this.effectiveVolume()): void {
    if (!this.ctx || !this.masterGain) return
    const now = this.ctx.currentTime
    const master = this.masterGain.gain
    cancelAndSetValue(master, clamp01(master.value), now)
    master.linearRampToValueAtTime(target, now + Math.max(0.01, durationSec))
  }

  private async ensureAudioGraph(): Promise<AudioContextLike> {
    if (!this.ctx) {
      const ctx = this.createAudioContext()
      this.ctx = ctx

      const mixBus = ctx.createGain()
      const lowpass = ctx.createBiquadFilter()
      lowpass.type = 'lowpass'
      lowpass.frequency.setValueAtTime(MASTER_LOWPASS_HZ, ctx.currentTime)
      lowpass.frequency.value = MASTER_LOWPASS_HZ
      lowpass.Q.setValueAtTime(0.707, ctx.currentTime)

      const compressor = ctx.createDynamicsCompressor()
      compressor.threshold.setValueAtTime(-3, ctx.currentTime)
      compressor.knee.setValueAtTime(6, ctx.currentTime)
      compressor.ratio.setValueAtTime(12, ctx.currentTime)
      compressor.attack.setValueAtTime(0.003, ctx.currentTime)
      compressor.release.setValueAtTime(0.25, ctx.currentTime)

      const sleepFadeGain = ctx.createGain()
      sleepFadeGain.gain.setValueAtTime(1, ctx.currentTime)

      const masterGain = ctx.createGain()
      masterGain.gain.setValueAtTime(0, ctx.currentTime)
      masterGain.gain.value = 0

      mixBus.connect(lowpass)
      lowpass.connect(compressor)
      compressor.connect(sleepFadeGain)
      sleepFadeGain.connect(masterGain)
      masterGain.connect(ctx.destination)

      this.mixBus = mixBus
      this.lowpassFilter = lowpass
      this.compressor = compressor
      this.sleepFadeGain = sleepFadeGain
      this.masterGain = masterGain
    }

    if (this.ctx.state === 'suspended') {
      await this.ctx.resume()
    }

    return this.ctx
  }

  private syncNoiseOutput(ctx: AudioContextLike, now: number): void {
    if (!this.mixBus) return

    if (this.noiseType === 'off' || this.noiseLevel <= 0) {
      if (this.noiseGain) {
        cancelAndSetValue(this.noiseGain.gain, clamp01(this.noiseGain.gain.value), now)
        this.noiseGain.gain.linearRampToValueAtTime(0, now + 0.15)
      }
      return
    }

    if (!this.noiseGain) {
      this.noiseGain = ctx.createGain()
      this.noiseGain.gain.setValueAtTime(0, now)
      this.noiseGain.connect(this.mixBus)
    }

    const desiredBuffer = this.getNoiseBuffer(ctx, this.noiseType)
    if (!this.noiseSource || this.noiseSource.buffer !== desiredBuffer) {
      this.stopNoiseSource()
      const src = ctx.createBufferSource()
      src.buffer = desiredBuffer
      src.loop = true
      src.connect(this.noiseGain)
      src.start(now)
      this.noiseSource = src
    }

    const targetNoiseGain = this.noiseLevel * NOISE_HEADROOM
    cancelAndSetValue(this.noiseGain.gain, clamp01(this.noiseGain.gain.value), now)
    this.noiseGain.gain.linearRampToValueAtTime(targetNoiseGain, now + 0.15)
  }

  private getNoiseBuffer(ctx: AudioContextLike, type: Exclude<NoiseType, 'off'>): AudioBufferLike {
    if (type === 'pink') {
      if (!this.pinkNoiseBuffer) {
        this.pinkNoiseBuffer = createPinkNoiseBuffer(ctx, 4)
      }
      return this.pinkNoiseBuffer
    }
    if (!this.brownNoiseBuffer) {
      this.brownNoiseBuffer = createBrownNoiseBuffer(ctx, 4)
    }
    return this.brownNoiseBuffer
  }

  private stopNoiseSource(): void {
    this.noiseSourceStopping = false
    if (this.noiseSource) {
      try {
        this.noiseSource.stop()
      } catch {
        // Ignore already-stopped noise source
      }
      try {
        this.noiseSource.disconnect()
      } catch {
        // Ignore already-disconnected noise source
      }
      this.noiseSource = null
    }
  }

  private cleanupActivePlayback(): void {
    this.clearStopTimer()
    this.disposeFadingOutTracks()
    this.isPlaying = false

    if (this.activeTrack) {
      try {
        this.activeTrack.source.stop(this.ctx?.currentTime)
      } catch {
        // Ignore already-stopped track source
      }
      this.activeTrack.source.dispose()
      this.activeTrack.gainNode.disconnect()
      this.activeTrack = null
    }

    this.stopNoiseSource()

    if (this.ctx) {
      const now = this.ctx.currentTime
      if (this.masterGain) {
        cancelAndSetValue(this.masterGain.gain, 0, now)
      }
      if (this.noiseGain) {
        cancelAndSetValue(this.noiseGain.gain, 0, now)
      }
    }
  }

  private clearStopTimer(): void {
    if (this.stopTimer !== null) {
      clearTimeout(this.stopTimer)
      this.stopTimer = null
    }
  }

  private disposeFadingOutTracks(): void {
    for (const entry of this.fadingOutTracks) {
      clearTimeout(entry.timer)
      entry.track.source.dispose()
      entry.track.gainNode.disconnect()
    }
    this.fadingOutTracks.clear()
  }

  private emit(event: SoundEngineEvent): void {
    for (const listener of this.listeners) {
      listener(event)
    }
  }
}
