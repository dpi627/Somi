import type { SfxKind } from '../../audio/paperSfx'
import type { PlayOptions, SoundEngine, SoundEngineEvent, SwitchTrackOptions } from '../../audio/soundEngine'
import type { NoiseType, TrackId, TrackMode } from '../../types/somi'

export class FakeSoundEngine implements SoundEngine {
  readonly playCalls: Array<{ trackId: TrackId; fadeInSec: number }> = []
  readonly pauseCalls: Array<{ fadeOutSec: number }> = []
  readonly switchTrackCalls: Array<{ trackId: TrackId; crossfadeSec: number }> = []
  readonly volumeHistory: number[] = []
  readonly mutedHistory: boolean[] = []
  readonly noiseCalls: Array<{ type: NoiseType; level: number }> = []
  readonly sleepFadeCalls: number[] = []
  cancelSleepFadeCount = 0
  readonly arcLengthCalls: Array<number | null> = []
  readonly sfxCalls: SfxKind[] = []
  disposed = false

  currentTrackId: TrackId | null = null
  currentMode: TrackMode = 'sleep'
  isPlaying = false
  masterVolume = 0.65
  muted = false
  noiseType: NoiseType = 'off'
  noiseLevel = 0.35

  /** When true, play() emits 'loading' without automatically emitting 'playing' until emit() is called. */
  deferPlay = false

  private readonly listeners = new Set<(event: SoundEngineEvent) => void>()

  async play(trackId: TrackId, options?: PlayOptions): Promise<void> {
    this.currentMode = options?.mode ?? 'sleep'
    const fadeInSec = options?.fadeInSec ?? 1.5
    this.playCalls.push({ trackId, fadeInSec })
    this.currentTrackId = trackId

    if (this.deferPlay) {
      this.emit({ type: 'loading', trackId, progress: 0 })
      return
    }

    this.isPlaying = true
    this.emit({ type: 'playing', trackId })
  }

  async pause(options?: { fadeOutSec?: number }): Promise<void> {
    const fadeOutSec = options?.fadeOutSec ?? 1.5
    this.pauseCalls.push({ fadeOutSec })
    this.isPlaying = false
    this.emit({ type: 'paused' })
  }

  async switchTrack(trackId: TrackId, options?: SwitchTrackOptions): Promise<void> {
    this.currentMode = options?.mode ?? 'sleep'
    const crossfadeSec = options?.crossfadeSec ?? 1.5
    this.switchTrackCalls.push({ trackId, crossfadeSec })
    this.currentTrackId = trackId

    if (this.deferPlay) {
      this.emit({ type: 'loading', trackId, progress: 0 })
      return
    }

    this.isPlaying = true
    this.emit({ type: 'playing', trackId })
  }

  setMasterVolume(volume: number): void {
    this.masterVolume = volume
    this.volumeHistory.push(volume)
  }

  setMuted(muted: boolean): void {
    this.muted = muted
    this.mutedHistory.push(muted)
  }

  setNoise(type: NoiseType, level: number): void {
    this.noiseType = type
    this.noiseLevel = level
    this.noiseCalls.push({ type, level })
  }

  scheduleSleepFadeOut(durationSec: number): void {
    this.sleepFadeCalls.push(durationSec)
  }

  cancelSleepFadeOut(): void {
    this.cancelSleepFadeCount += 1
  }

  setSleepArcLength(seconds: number | null): void {
    this.arcLengthCalls.push(seconds)
  }

  playSfx(kind: SfxKind): void {
    this.sfxCalls.push(kind)
  }

  subscribe(listener: (event: SoundEngineEvent) => void): () => void {
    this.listeners.add(listener)
    return () => {
      this.listeners.delete(listener)
    }
  }

  emit(event: SoundEngineEvent): void {
    if (event.type === 'playing') {
      this.currentTrackId = event.trackId
      this.isPlaying = true
    } else if (event.type === 'paused') {
      this.isPlaying = false
    }
    for (const listener of this.listeners) {
      listener(event)
    }
  }

  dispose(): void {
    this.disposed = true
    this.isPlaying = false
    this.listeners.clear()
  }
}
