import { rng, roughCircle } from '../world/rng'

/** 磨石子: the desk's terrazzo chips, seeded so the floor of every visit is the same. */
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

/** The same tile as a CSS background image (a data URL), for the tabletop that runs under the whole desk. */
export function terrazzoTileUrl(): string {
  const chips = terrazzoChips()
  const svg =
    `<svg xmlns='http://www.w3.org/2000/svg' width='72' height='72' viewBox='0 0 72 72'>` +
    `<rect width='72' height='72' fill='#3a4656'/>` +
    chips.map((c) => `<path d='${c.d}' fill='${c.fill}' opacity='0.42'/>`).join('') +
    `</svg>`
  return `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
}
