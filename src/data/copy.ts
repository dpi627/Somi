import type { TimePeriod, TrackId, TrackMetadata } from '../types/somi'

export const BRAND_NAME = 'Somi'

export const GREETINGS: Record<TimePeriod, string> = {
  day: '白晝喧囂暫時擱在一旁，深呼吸，讓節奏緩下來。',
  evening: '夜色慢慢降臨了，把今天的光亮與思緒輕輕收好。',
  'late-night': '已經很晚了，讓 Somi 陪你把節奏放慢。',
  dawn: '凌晨的夜很安靜，不需要急著睡著，只管閉眼休息。',
}

export function getTimePeriod(date: Date = new Date()): TimePeriod {
  const hour = date.getHours()
  if (hour >= 6 && hour < 18) return 'day'
  if (hour >= 18 && hour < 22) return 'evening'
  if (hour >= 22 || hour < 2) return 'late-night'
  return 'dawn'
}

export function getGreetingForDate(date: Date = new Date()): string {
  return GREETINGS[getTimePeriod(date)]
}

export const TRACKS: readonly TrackMetadata[] = [
  {
    id: 'deep-mist',
    title: '深夜微霧',
    subtitle: 'Deep Mist',
    accent: '#C9A97E',
    auraSecondary: '#6B4E2E',
  },
  {
    id: 'slow-tide',
    title: '緩慢潮汐',
    subtitle: 'Slow Tide',
    accent: '#7B8CDE',
    auraSecondary: '#374480',
  },
  {
    id: 'quiet-rain',
    title: '窗邊微雨',
    subtitle: 'Quiet Rain',
    accent: '#7FA99B',
    auraSecondary: '#34544B',
  },
] as const

export const TRACK_BY_ID: Record<TrackId, TrackMetadata> = {
  'deep-mist': TRACKS[0],
  'slow-tide': TRACKS[1],
  'quiet-rain': TRACKS[2],
}

export const ORB_HINTS = {
  idle: '輕觸光球開始陪伴',
  loading: '正在輕輕鋪陳夜色…',
  playing: '正在陪伴中 · 輕觸暫停',
  zen: '正在陪伴中 · 輕觸暫停',
  completed: '晚安，祝你好夢 · 輕觸光球重新陪伴',
} as const

export const GOODNIGHT_COPY = {
  title: '晚安，夜深了',
  subtitle: '願這段靜謐陪伴你安穩入眠 · 輕觸光球可再次開始',
} as const

export interface ShortcutHint {
  keys: string
  label: string
}

export const ABOUT_COPY = {
  title: '關於 Somi',
  acousticHeading: '聲學設計原則',
  summary:
    '採即時聲學合成環境音景並支援疊加粉紅／布朗噪音，全路徑套用 ≤ 4 kHz 柔和低通濾波、統一響度與防削波保護，並以 1.5 秒平滑淡變與最後 60 秒指數淡出避免突兀聲響與刺眼光害。',
  shortcutsHeading: '鍵盤快捷鍵',
  shortcuts: [
    { keys: 'Space', label: '播放／暫停' },
    { keys: '← / →', label: '切換上一首／下一首音景' },
    { keys: '↑ / ↓', label: '微調主音量（±5%）' },
    { keys: 'M', label: '靜音切換' },
    { keys: 'Z', label: '手動進出 Zen Mode' },
    { keys: 'Esc', label: '關閉彈出面板與視窗' },
  ] satisfies readonly ShortcutHint[],
  disclaimerHeading: 'General Wellness 合規聲明',
  disclaimer: '本應用僅提供放鬆與營造睡眠氛圍之用，非醫療器材，亦不具診斷或治療失眠之功效。',
} as const
