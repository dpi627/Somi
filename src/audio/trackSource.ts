import type { TrackId } from '../types/somi'
import type { AudioContextLike, AudioNodeLike } from './audioContextFactory'

export interface TrackSource {
  readonly id: TrackId
  prepare(ctx: AudioContextLike, onProgress?: (progress: number) => void): Promise<void>
  start(ctx: AudioContextLike, dest: AudioNodeLike): void
  stop(atTime?: number): void
  dispose(): void
}

export type TrackSourceFactory = () => TrackSource
