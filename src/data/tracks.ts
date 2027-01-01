import type { LegacyTrackId, TrackId, TrackMetadata, TrackMode } from '../types/somi'

/**
 * The five sleep records. Each one is a Taiwanese night habitat with a cute endemic animal asleep in it,
 * and a composed felt-piano score over a nature bed from that place.
 */
export const TRACKS: readonly TrackMetadata[] = [
  {
    id: 'cloud-forest',
    title: '雲海檜林',
    subtitle: 'Cloud Forest',
    animal: '台灣黑熊',
    habitat: '阿里山',
    mode: 'sleep',
    mood: '溫暖低音與林間微風，包覆紛亂思緒',
    accent: '#D8B47A',
    palette: { lead: '#4F6B5A', accent: '#B4524A', sky: '#1E2B4D', ground: '#34495A' },
  },
  {
    id: 'firefly-creek',
    title: '螢火溪澗',
    subtitle: 'Firefly Creek',
    animal: '莫氏樹蛙',
    habitat: '淺山溪谷',
    mode: 'sleep',
    mood: '豎琴撥弦，伴著溪水與遠方蛙鳴',
    accent: '#D6C773',
    palette: { lead: '#56795A', accent: '#EFDCAE', sky: '#1B2A44', ground: '#2F4A4C' },
  },
  {
    id: 'moon-tide',
    title: '月光潮汐',
    subtitle: 'Moon Tide',
    animal: '台灣白海豚',
    habitat: '澎湖',
    mode: 'sleep',
    mood: '潮聲每十秒一次起伏，陪你放慢呼吸',
    accent: '#A9B9E2',
    palette: { lead: '#4D6A8A', accent: '#D99A92', sky: '#1C2850', ground: '#3A4A5C' },
  },
  {
    id: 'bamboo-rain',
    title: '竹林夜雨',
    subtitle: 'Bamboo Rain',
    animal: '台灣藍鵲',
    habitat: '美濃',
    mode: 'sleep',
    mood: '雨打竹葉，鋼琴從小調慢慢走回大調',
    accent: '#9CB7CF',
    palette: { lead: '#6F8A5E', accent: '#D9A441', sky: '#1A2742', ground: '#33473F' },
  },
  {
    id: 'starry-paddies',
    title: '稻田星夜',
    subtitle: 'Starry Paddies',
    animal: '台灣穿山甲',
    habitat: '嘉南平原',
    mode: 'sleep',
    mood: '最稀疏的搖籃曲，夏夜蟲鳴相伴',
    accent: '#E2A873',
    palette: { lead: '#9A5A43', accent: '#F2B55E', sky: '#1A2448', ground: '#3D5148' },
  },
] as const

export const TRACK_IDS: readonly TrackId[] = TRACKS.map((track) => track.id)

export const TRACK_BY_ID = Object.fromEntries(TRACKS.map((track) => [track.id, track])) as Record<
  TrackId,
  TrackMetadata
>

// Both albums visit the same five places. Keeping the page ID stable preserves bookmarks.
const FOCUS_COPY: Record<TrackId, Pick<TrackMetadata, 'title' | 'subtitle' | 'mood'>> = {
  'cloud-forest': {
    title: '森林程式', subtitle: 'Geek Grove',
    mood: 'Geek 晶片樂，方波短音踏著輕快的八分拍',
  },
  'firefly-creek': {
    title: '溪畔咖啡', subtitle: 'Lo-fi Café',
    mood: 'Lo-fi 鋼琴和輕鼓，窗外有潺潺溪水',
  },
  'moon-tide': {
    title: '海島電台', subtitle: 'Island FM',
    mood: '復古合成器、規律低音與潮聲',
  },
  'bamboo-rain': {
    title: '竹屋聽雨', subtitle: 'Rain Room',
    mood: '純環境音，只有雨聲和竹葉的沙沙聲',
  },
  'starry-paddies': {
    title: '稻浪書房', subtitle: 'Field Notes',
    mood: '三拍子的豎琴撥弦，伴著田間微風',
  },
}

export const FOCUS_TRACKS: readonly TrackMetadata[] = TRACKS.map((track) => ({
  ...track,
  ...FOCUS_COPY[track.id],
  mode: 'focus',
}))

export function tracksFor(mode: TrackMode): readonly TrackMetadata[] {
  return mode === 'focus' ? FOCUS_TRACKS : TRACKS
}

export function trackFor(id: TrackId, mode: TrackMode): TrackMetadata {
  return tracksFor(mode)[trackIndex(id)]
}

/** v1 preferences stored the three original soundscapes; each maps to its closest new record. */
export const LEGACY_TRACK_IDS: Record<LegacyTrackId, TrackId> = {
  'deep-mist': 'cloud-forest',
  'slow-tide': 'moon-tide',
  'quiet-rain': 'bamboo-rain',
}

export function isTrackId(value: unknown): value is TrackId {
  return typeof value === 'string' && Object.hasOwn(TRACK_BY_ID, value)
}

export function trackIndex(id: TrackId): number {
  const index = TRACK_IDS.indexOf(id)
  return index === -1 ? 0 : index
}

export function trackLabel(track: TrackMetadata): string {
  return `${track.title} · ${track.subtitle}`
}
