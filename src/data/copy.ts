import type { AppStatus, TimePeriod, TrackMetadata } from '../types/somi'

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

export const COVER_COPY = {
  title: 'Somi',
  subtitle: '福爾摩沙的夜',
  hint: '輕觸書封，翻開今晚',
  openLabel: '翻開 Somi 紙雕夜',
  closeLabel: '拉書籤闔上書本，回到封面',
} as const

/** The accessible name of the record on the platter: what tapping it will do now. */
export function platterLabel(track: TrackMetadata, status: AppStatus): string {
  const name = `${track.title} · ${track.subtitle}`
  if (status === 'playing' || status === 'zen') return `暫停 ${name}`
  if (status === 'loading') return `正在準備 ${name}`
  return `播放 ${name}`
}

export const STATUS_HINTS = {
  idle: '把唱片放上唱盤，輕觸唱片開始',
  loading: '唱臂正慢慢落下…',
  playing: '正在陪伴中 · 輕觸唱片暫停',
  zen: '正在陪伴中 · 輕觸唱片暫停',
  completed: '晚安，祝你好夢 · 輕觸唱片重新開始',
} as const

export const SWIPE_HINT = '左右滑動唱片或書頁換一首'

export const GOODNIGHT_COPY = {
  title: '晚安，夜深了',
  subtitle: '願這段靜謐陪伴你安穩入眠 · 輕觸唱片可再次開始',
} as const

export interface ShortcutHint {
  keys: string
  label: string
}

export const ABOUT_COPY = {
  title: '關於 Somi',
  intro:
    '床頭的紙雕夜：五個台灣夜晚的角落，各有一隻熟睡的特有種小動物。把唱片放上唱盤，讓音樂陪你慢慢睡著。',
  acousticHeading: '聲音的設計',
  summary:
    '每首都是即時合成的毛氈鋼琴、豎琴與暖鐘樂譜，疊加台灣夜間的自然聲，也可再鋪一層粉紅／布朗噪音。播放時音樂會隨「入睡弧線」逐漸變慢、變稀疏、變暗，最後溶進自然聲。全程套用 ≤ 4 kHz 柔和低通、統一響度與防削波保護，並以 1.5 秒平滑淡變與最後 60 秒指數淡出避免突兀聲響。',
  shortcutsHeading: '鍵盤快捷鍵',
  shortcuts: [
    { keys: 'Space', label: '播放／暫停' },
    { keys: '← / →', label: '換上一張／下一張唱片' },
    { keys: '↑ / ↓', label: '微調主音量（±5%）' },
    { keys: 'M', label: '靜音切換' },
    { keys: 'Z', label: '手動進出 Zen Mode' },
    { keys: 'Esc', label: '關閉展開的紙條與視窗' },
  ] satisfies readonly ShortcutHint[],
  disclaimerHeading: 'General Wellness 合規聲明',
  disclaimer: '本應用僅提供放鬆與營造睡眠氛圍之用，非醫療器材，亦不具診斷或治療失眠之功效。',
} as const
