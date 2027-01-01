import { useCallback, useEffect, useState } from 'react'
import { isTrackId, TRACKS } from '../data/tracks'
import type { TrackId, TrackMode } from '../types/somi'

export const SEASONS = { auto: '自動', spring: '春', summer: '夏', autumn: '秋', winter: '冬' } as const
export const LIGHTS = { auto: '自動', day: '晴日', dusk: '黃昏', night: '星夜' } as const
export const FRIENDS = { bunny: '米米兔', cat: '橘子貓', pup: '奶油犬' } as const
export const GENDERS = { girl: '女生', boy: '男生', neutral: '不指定' } as const
export type Season = Exclude<keyof typeof SEASONS, 'auto'>
export type Light = Exclude<keyof typeof LIGHTS, 'auto'>
export interface IslandPrefs {
  mode: TrackMode
  season: keyof typeof SEASONS
  light: keyof typeof LIGHTS
  friend: keyof typeof FRIENDS
  gender: keyof typeof GENDERS
  stamps: TrackId[]
}
export interface Island {
  mode: TrackMode
  season: Season
  light: Light
  friend: IslandPrefs['friend']
  crowned: boolean
}

export const ISLAND_KEY = 'somi_island_v1'
const defaults: IslandPrefs = {
  mode: 'sleep',
  season: 'spring',
  light: 'day',
  friend: 'bunny',
  gender: 'neutral',
  stamps: [],
}

function choice<T extends string>(options: Record<T, string>, value: unknown, fallback: T): T {
  return typeof value === 'string' && Object.hasOwn(options, value) ? (value as T) : fallback
}

export function readIsland(): IslandPrefs {
  try {
    const raw = JSON.parse(localStorage.getItem(ISLAND_KEY) ?? '{}')
    return {
      mode: raw.mode === 'focus' ? 'focus' : 'sleep',
      season: choice(SEASONS, raw.season, defaults.season),
      light: choice(LIGHTS, raw.light, defaults.light),
      friend: choice(FRIENDS, raw.friend, defaults.friend),
      gender: choice(GENDERS, raw.gender, defaults.gender),
      stamps: Array.isArray(raw.stamps) ? [...new Set<TrackId>(raw.stamps.filter(isTrackId))] : [],
    }
  } catch {
    return defaults
  }
}

export function resolveIsland(prefs: IslandPrefs, date: Date): Island {
  const h = date.getHours()
  const seasons: Season[] = ['winter', 'spring', 'summer', 'autumn']
  return {
    mode: prefs.mode,
    friend: prefs.friend,
    crowned: prefs.stamps.length === TRACKS.length,
    light: prefs.light !== 'auto' ? prefs.light : h < 6 || h >= 19 ? 'night' : h >= 16 ? 'dusk' : 'day',
    season: prefs.season !== 'auto' ? prefs.season : seasons[Math.floor(((date.getMonth() + 1) % 12) / 3)],
  }
}

export function useIsland() {
  const [prefs, setPrefs] = useState(readIsland)
  const [date, setDate] = useState(() => new Date())
  useEffect(() => {
    const sync = () => setDate(new Date())
    const id = window.setInterval(sync, 60000)
    document.addEventListener('visibilitychange', sync)
    return () => {
      window.clearInterval(id)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [])
  useEffect(() => {
    try {
      localStorage.setItem(ISLAND_KEY, JSON.stringify(prefs))
    } catch {
      /* Session only. */
    }
  }, [prefs])
  const update = useCallback((patch: Partial<IslandPrefs>) => setPrefs((current) => ({ ...current, ...patch })), [])
  const collect = (id: TrackId) =>
    setPrefs((current) => (current.stamps.includes(id) ? current : { ...current, stamps: [...current.stamps, id] }))
  return { prefs, update, collect, date, island: resolveIsland(prefs, date) }
}
