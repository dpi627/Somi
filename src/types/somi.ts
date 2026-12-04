export type TrackId =
  | 'cloud-forest'
  | 'firefly-creek'
  | 'moon-tide'
  | 'bamboo-rain'
  | 'starry-paddies'

/** Legacy v1 track ids, migrated on load. */
export type LegacyTrackId = 'deep-mist' | 'slow-tide' | 'quiet-rain'

export type NoiseType = 'off' | 'pink' | 'brown'

export type TimerMinutes = 15 | 30 | 45 | 60 | null

export type AppStatus = 'idle' | 'loading' | 'playing' | 'zen' | 'completed'

export type ActivePanel = 'none' | 'volume' | 'timer' | 'noise' | 'about'

export type TimePeriod = 'day' | 'evening' | 'late-night' | 'dawn'

/**
 * The world's lighting mode. Only `night` (sleep) is implemented; `day` is the seam for future
 * focus / flow scenes, which re-light the same paper prints instead of repainting them.
 */
export type WorldMode = 'night' | 'day'

/** What a track is for: `sleep` now, `focus` reserved for future daytime flow tracks. */
export type TrackMode = 'sleep' | 'focus'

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
  trackId: 'cloud-forest',
  masterVolume: 0.65,
  noiseType: 'off',
  noiseLevel: 0.35,
  timerMinutes: 30,
}

/** Paper colours a scene and its record print with. */
export interface TrackPalette {
  /** The record label and the scene's lead colour. */
  lead: string
  /** A contrasting accent on the label. */
  accent: string
  /** The far sky card behind the scene. */
  sky: string
  /** The scene's printed ground. */
  ground: string
}

export interface TrackMetadata {
  id: TrackId
  title: string
  subtitle: string
  /** The cute Taiwanese endemic animal asleep in this scene. */
  animal: string
  /** Where in Taiwan the scene is set. */
  habitat: string
  mode: TrackMode
  /** One line about what the music does. */
  mood: string
  accent: string
  palette: TrackPalette
}
