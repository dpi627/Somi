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
  subtitle: '浮島故事書',
  hint: '翻開故事書',
  openLabel: '翻開 Somi 故事書',
  closeTitle: '闔上故事書',
  closeLabel: '扣上書扣，闔上故事書',
} as const

/** The accessible name of the record on the platter: what tapping it will do now. */
export function platterLabel(track: TrackMetadata, status: AppStatus): string {
  const name = `${track.title} · ${track.subtitle}`
  if (status === 'playing' || status === 'zen') return `暫停 ${name}`
  if (status === 'loading') return `正在準備 ${name}`
  return `播放 ${name}`
}

export const STATUS_HINTS = {
  idle: '按播放鍵開始聆聽',
  loading: '聲音準備中，再按播放鍵取消',
  playing: '正在播放，再按播放鍵暫停',
  zen: '正在播放，再按播放鍵暫停',
  completed: '晚安，祝你好夢 · 按播放鍵重新開始',
} as const

export const SWIPE_HINT = '左右滑動播放鍵或書頁換一首'

export const GOODNIGHT_COPY = {
  title: '晚安，夜深了',
  subtitle: '願這段靜謐陪伴你安穩入眠 · 按播放鍵可再次開始',
} as const

export interface ShortcutHint {
  keys: string
  label: string
}

export const ABOUT_COPY = {
  title: '關於 Somi',
  homeScreenHeading: '從主畫面打開 Somi',
  homeScreenSteps: [
    '在 Safari 點「分享」。',
    '選「加入主畫面」。',
    '開啟「打開為網頁 App」（若有）。',
    '點「加入」。',
  ],
  intro:
    '在台灣的五座故事島上，和小動物一起休息或工作。左右滑動書頁換曲，點動物收集星星。拖曳下方的動物唱片到播放鍵也能開始聽。',
  acousticHeading: '聲音的設計',
  summary:
    '睡眠曲會逐漸放慢、減少旋律，讓自然聲浮現。工作曲維持節奏，也可選「竹屋聽雨」只聽雨聲。音樂與粉紅、布朗噪音經過 ≤ 4 kHz 低通和動態壓縮，換曲有 1.5 秒平滑淡變，計時最後 60 秒逐漸淡出。請從低音量開始，依舒適度調整。',
  shortcutsHeading: '鍵盤快捷鍵',
  shortcuts: [
    { keys: 'Space', label: '播放／暫停' },
    { keys: '← / →', label: '換上一張／下一張唱片' },
    { keys: '↑ / ↓', label: '微調主音量（±5%）' },
    { keys: 'M', label: '靜音切換' },
    { keys: 'Z', label: '手動進出 Zen Mode' },
    { keys: 'Esc', label: '關閉面板' },
  ] satisfies readonly ShortcutHint[],
  disclaimerHeading: 'General Wellness 合規聲明',
  disclaimer: '本應用僅提供放鬆與營造睡眠氛圍之用，非醫療器材，亦不具診斷或治療失眠之功效。',
} as const
