export type TrackId = 'deep-mist' | 'slow-tide' | 'quiet-rain'

export type NoiseType = 'off' | 'pink' | 'brown'

export type TimerMinutes = 15 | 30 | 45 | 60 | null

export type AppStatus = 'idle' | 'loading' | 'playing' | 'zen' | 'completed'

export type ActivePanel = 'none' | 'volume' | 'timer' | 'noise' | 'about'

export type TimePeriod = 'day' | 'evening' | 'late-night' | 'dawn'

export interface SomiPreferences {
  version: 1
  trackId: TrackId
  masterVolume: number
  noiseType: NoiseType
  noiseLevel: number
  timerMinutes: TimerMinutes
}

export const DEFAULT_PREFERENCES: SomiPreferences = {
  version: 1,
  trackId: 'deep-mist',
  masterVolume: 0.65,
  noiseType: 'off',
  noiseLevel: 0.35,
  timerMinutes: 30,
}

export interface TrackMetadata {
  id: TrackId
  title: string
  subtitle: string
  accent: string
  auraSecondary: string
}
