// Colours the desk world prints with. Roles mirror src/paper/tokens.css (paper instead of white, ink instead of black);
// prints are painted in their own paper colours and the night comes from the light, never from darker prints.

export const INK = '#2b1d17'
export const PAGE = '#efdcae'
export const PAGE_2 = '#e6d0a0'
export const EDGE = '#cdb687'
export const CORE = '#f6ecd6'
export const ACCENT = '#b4524a'
export const COOL = '#4f78b5'
export const LIGHT = '#f2b55e'
export const CEDAR = '#8a5a3a'
export const CEDAR_DARK = '#5e3b24'
export const SHADOW = '#121735'
export const SURROUND = '#151a2e'

/** The paper stock multiplied under every print: a warm cream that the moonlight cools. */
export const STOCK = '#f4ecdc'

/** The night: navy in the far haze and the deepest shadows only. */
export const NIGHT = {
  wall: '#1a2340',
  sky: '#22305a',
  skyLow: '#2e3f6e',
  haze: '#121a3a',
  leak: '#26368a',
  moon: '#f3ead2',
  moonGlow: '#c8d6ff',
  lamp: '#ffb070',
} as const

/** Terrazzo (磨石子) desk top: a cool grey-green ground with chips of the room's colours. */
export const TERRAZZO = {
  ground: '#8c9590',
  chips: ['#e8dcc4', '#b4524a', '#4f6b5a', '#c9b48a', '#5e6a78', '#d8cbb0', '#2f3a4a'],
} as const
