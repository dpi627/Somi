import { rng, roughCircle } from './rng'

/** 磨石子: the desk's terrazzo chips (SVG path data in a `tile` x `tile` square), seeded so the desk top of every visit
 *  is the same. The desk world prints them onto the desk with Path2D. */
export function terrazzoChips(tile = 72, count = 26, seed = 31): { d: string; fill: string }[] {
  const r = rng(seed)
  const stone = ['#5f6f80', '#2b3646', '#7f7464', '#6c7b70', '#3a4658']
  const chips: { d: string; fill: string }[] = []
  for (let i = 0; i < count; i += 1) {
    const x = r() * tile
    const y = r() * tile
    const big = r() < 0.25
    const rx = big ? 2.6 + r() * 2 : 0.8 + r() * 1.3
    const ry = rx * (0.6 + r() * 0.5)
    const pick = r()
    const fill = pick < 0.05 ? '#b4524a' : pick < 0.12 ? '#d9c7a0' : stone[Math.floor(r() * stone.length)]
    chips.push({ d: roughCircle(x, y, rx, ry, 100 + i, 0.22), fill })
  }
  return chips
}
