import { LEGACY_TRACK_IDS, isTrackId } from '../data/tracks'
import {
  DEFAULT_PREFERENCES,
  type LegacyTrackId,
  type NoiseType,
  type SomiPreferences,
  type TimerMinutes,
  type TrackId,
} from '../types/somi'

export const PREFERENCES_STORAGE_KEY = 'somi_prefs_v1'

/** Accepts a current track id, or migrates one of the three original v1 soundscapes. */
function normalizeTrackId(value: unknown): TrackId {
  if (isTrackId(value)) return value
  if (typeof value === 'string' && Object.hasOwn(LEGACY_TRACK_IDS, value)) {
    return LEGACY_TRACK_IDS[value as LegacyTrackId]
  }
  return DEFAULT_PREFERENCES.trackId
}

function isNoiseType(value: unknown): value is NoiseType {
  return value === 'off' || value === 'pink' || value === 'brown'
}

function isTimerMinutes(value: unknown): value is TimerMinutes {
  return value === 15 || value === 30 || value === 45 || value === 60 || value === null
}

function normalizeUnitInterval(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback
  }
  const clamped = Math.min(1, Math.max(0, value))
  return clamped === 0 ? 0 : clamped
}

/**
 * Normalizes untrusted input into a strict v1 SomiPreferences object,
 * clamping finite out-of-range volumes and falling back on invalid values.
 */
export function normalizePreferences(raw: unknown): SomiPreferences {
  if (typeof raw !== 'object' || raw === null || Array.isArray(raw)) {
    return { ...DEFAULT_PREFERENCES }
  }

  const record = raw as Record<string, unknown>
  if (record.version !== 1) {
    return { ...DEFAULT_PREFERENCES }
  }

  return {
    version: 1,
    trackId: normalizeTrackId(record.trackId),
    masterVolume: normalizeUnitInterval(record.masterVolume, DEFAULT_PREFERENCES.masterVolume),
    noiseType: isNoiseType(record.noiseType) ? record.noiseType : DEFAULT_PREFERENCES.noiseType,
    noiseLevel: normalizeUnitInterval(record.noiseLevel, DEFAULT_PREFERENCES.noiseLevel),
    timerMinutes: isTimerMinutes(record.timerMinutes)
      ? record.timerMinutes
      : DEFAULT_PREFERENCES.timerMinutes,
  }
}

function getDefaultStorage(): Storage | null {
  try {
    if (typeof globalThis !== 'undefined' && 'localStorage' in globalThis) {
      return globalThis.localStorage ?? null
    }
  } catch {
    return null
  }
  return null
}

/**
 * Loads and normalizes user preferences from localStorage (or injected storage),
 * silently returning defaults when storage is unavailable, corrupt, or restricted.
 */
export function loadPreferences(
  storage?: Pick<Storage, 'getItem'> | null,
): SomiPreferences {
  try {
    const target = storage === undefined ? getDefaultStorage() : storage
    if (!target) {
      return { ...DEFAULT_PREFERENCES }
    }
    const raw = target.getItem(PREFERENCES_STORAGE_KEY)
    if (raw === null) {
      return { ...DEFAULT_PREFERENCES }
    }
    const parsed: unknown = JSON.parse(raw)
    return normalizePreferences(parsed)
  } catch {
    return { ...DEFAULT_PREFERENCES }
  }
}

/**
 * Persists normalized v1 preferences to localStorage (or injected storage),
 * silently ignoring quota or SecurityError storage restrictions.
 */
export function savePreferences(
  prefs: SomiPreferences,
  storage?: Pick<Storage, 'setItem'> | null,
): void {
  try {
    const target = storage === undefined ? getDefaultStorage() : storage
    if (!target) {
      return
    }
    const normalized = normalizePreferences(prefs)
    target.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(normalized))
  } catch {
    // Ignore storage quota or SecurityError restrictions
  }
}
