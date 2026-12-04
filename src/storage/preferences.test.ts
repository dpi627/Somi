import { describe, expect, it, vi } from 'vitest'
import { DEFAULT_PREFERENCES, type SomiPreferences } from '../types/somi'
import {
  PREFERENCES_STORAGE_KEY,
  loadPreferences,
  normalizePreferences,
  savePreferences,
} from './preferences'

describe('preferences storage contract', () => {
  it('uses somi_prefs_v1 storage key, preserves valid v1 preferences, and falls back on invalid version or non-object input', () => {
    expect(PREFERENCES_STORAGE_KEY).toBe('somi_prefs_v1')

    const valid: SomiPreferences = {
      version: 1,
      trackId: 'moon-tide',
      masterVolume: 0.42,
      noiseType: 'brown',
      noiseLevel: 0.7,
      timerMinutes: 45,
    }
    expect(normalizePreferences(valid)).toEqual(valid)

    expect(normalizePreferences(null)).toEqual(DEFAULT_PREFERENCES)
    expect(normalizePreferences(undefined)).toEqual(DEFAULT_PREFERENCES)
    expect(normalizePreferences('somi_prefs_v1')).toEqual(DEFAULT_PREFERENCES)
    expect(normalizePreferences(['moon-tide'])).toEqual(DEFAULT_PREFERENCES)
    expect(normalizePreferences({ ...valid, version: 2 })).toEqual(DEFAULT_PREFERENCES)
    expect(normalizePreferences({ ...valid, version: '1' })).toEqual(DEFAULT_PREFERENCES)
    expect(normalizePreferences({ trackId: 'bamboo-rain' })).toEqual(DEFAULT_PREFERENCES)
  })

  it('normalizes out-of-range volumes, falls back on invalid field values, and strips unexpected keys like sleepComputerOnEnd', () => {
    const normalized = normalizePreferences({
      version: 1,
      trackId: 'unknown-track',
      masterVolume: 1.8,
      noiseType: 'white',
      noiseLevel: -0.4,
      timerMinutes: 25,
      sleepComputerOnEnd: true,
      extraField: 'should-be-stripped',
    })

    expect(normalized).toEqual({
      version: 1,
      trackId: 'cloud-forest',
      masterVolume: 1,
      noiseType: 'off',
      noiseLevel: 0,
      timerMinutes: 30,
    })
    expect('sleepComputerOnEnd' in normalized).toBe(false)
    expect('extraField' in normalized).toBe(false)

    expect(
      normalizePreferences({
        version: 1,
        trackId: 'starry-paddies',
        masterVolume: Number.NaN,
        noiseType: 'pink',
        noiseLevel: Number.POSITIVE_INFINITY,
        timerMinutes: null,
      }),
    ).toEqual({
      version: 1,
      trackId: 'starry-paddies',
      masterVolume: 0.65,
      noiseType: 'pink',
      noiseLevel: 0.35,
      timerMinutes: null,
    })

    expect(
      normalizePreferences({
        version: 1,
        trackId: 'firefly-creek',
        masterVolume: '0.5',
        noiseType: 123,
        noiseLevel: Number.NEGATIVE_INFINITY,
        timerMinutes: '45',
      }),
    ).toEqual({
      version: 1,
      trackId: 'firefly-creek',
      masterVolume: 0.65,
      noiseType: 'off',
      noiseLevel: 0.35,
      timerMinutes: 30,
    })
  })

  it('migrates the three original v1 soundscapes to their closest new records', () => {
    const base = { version: 1, masterVolume: 0.5, noiseType: 'off', noiseLevel: 0.35, timerMinutes: 30 }
    expect(normalizePreferences({ ...base, trackId: 'deep-mist' }).trackId).toBe('cloud-forest')
    expect(normalizePreferences({ ...base, trackId: 'slow-tide' }).trackId).toBe('moon-tide')
    expect(normalizePreferences({ ...base, trackId: 'quiet-rain' }).trackId).toBe('bamboo-rain')
    expect(normalizePreferences({ ...base, trackId: 'constructor' }).trackId).toBe('cloud-forest')
  })

  it('round-trips valid preferences through storage and safely handles corrupt JSON, missing storage, and throwing storage access', () => {
    const store = new Map<string, string>()
    const memoryStorage: Pick<Storage, 'getItem' | 'setItem'> = {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => {
        store.set(key, value)
      },
    }

    expect(loadPreferences(memoryStorage)).toEqual(DEFAULT_PREFERENCES)

    const toSave = {
      version: 1 as const,
      trackId: 'bamboo-rain' as const,
      masterVolume: 0.5,
      noiseType: 'pink' as const,
      noiseLevel: 0.8,
      timerMinutes: 60 as const,
      sleepComputerOnEnd: true,
    } as unknown as SomiPreferences

    savePreferences(toSave, memoryStorage)

    const rawStored = store.get(PREFERENCES_STORAGE_KEY)
    expect(rawStored).toBeDefined()
    expect(JSON.parse(rawStored!)).toEqual({
      version: 1,
      trackId: 'bamboo-rain',
      masterVolume: 0.5,
      noiseType: 'pink',
      noiseLevel: 0.8,
      timerMinutes: 60,
    })
    expect(loadPreferences(memoryStorage)).toEqual({
      version: 1,
      trackId: 'bamboo-rain',
      masterVolume: 0.5,
      noiseType: 'pink',
      noiseLevel: 0.8,
      timerMinutes: 60,
    })

    // Corrupt JSON falls back safely without throwing
    store.set(PREFERENCES_STORAGE_KEY, '{not-valid-json')
    expect(loadPreferences(memoryStorage)).toEqual(DEFAULT_PREFERENCES)

    // Null storage falls back safely without throwing
    expect(loadPreferences(null)).toEqual(DEFAULT_PREFERENCES)
    expect(() => savePreferences(DEFAULT_PREFERENCES, null)).not.toThrow()

    // Throwing storage (e.g. SecurityError in private mode) never throws
    const throwingStorage = {
      getItem: vi.fn(() => {
        throw new DOMException('Storage disabled', 'SecurityError')
      }),
      setItem: vi.fn(() => {
        throw new DOMException('Quota or permission denied', 'SecurityError')
      }),
    }
    expect(loadPreferences(throwingStorage)).toEqual(DEFAULT_PREFERENCES)
    expect(() => savePreferences(DEFAULT_PREFERENCES, throwingStorage)).not.toThrow()
  })
})
