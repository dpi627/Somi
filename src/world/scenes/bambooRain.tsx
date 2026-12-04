import { TaiwanBlueMagpie } from '../animals'
import { GrassTuft, Stars, Zzz } from '../pieces'
import { rng, smoothPath } from '../rng'
import type { SceneSpec } from './types'

/** 竹林夜雨: a Taiwan blue magpie under a Meinong oil-paper umbrella in a bamboo grove, rain dripping off the eaves. */

function Bamboo({ x, base, h, tone, node, lean = 0, seed }: {
  x: number
  base: number
  h: number
  tone: string
  node: string
  lean?: number
  seed: number
}) {
  const r = rng(seed)
  const w = 7
  const top = base - h
  const segments = 5
  return (
    <g transform={`rotate(${lean} ${x} ${base})`}>
      <path d={`M${x - w / 2} ${base}L${x - w / 2 + 1} ${top}L${x + w / 2 - 1} ${top}L${x + w / 2} ${base}Z`} fill={tone} className="pc-cut" />
      {Array.from({ length: segments }, (_, i) => {
        const y = base - ((i + 1) * h) / (segments + 0.4) + (r() - 0.5) * 6
        return <rect key={i} x={x - w / 2 - 0.6} y={y} width={w + 1.2} height="2.2" rx="1" fill={node} />
      })}
      {/* a spray of fat leaves at two nodes */}
      {[0.55, 0.85].map((t, i) => {
        const y = base - h * t
        const dir = i % 2 === 0 ? 1 : -1
        return (
          <g key={t} transform={`translate(${x} ${y}) scale(${dir} 1)`} fill={i === 0 ? '#64806b' : '#7d9671'}>
            <path d="M0 0Q14 -8 30 -4Q16 2 0 0Z" />
            <path d="M0 0Q16 2 28 10Q12 8 0 0Z" />
            <path d="M0 0Q10 -14 22 -18Q14 -6 0 0Z" />
          </g>
        )
      })}
    </g>
  )
}

function Eave() {
  // Tiled eave at the top left: rows of curved tiles, rain gathering at the drip edge
  return (
    <g>
      <path d="M-14 6L170 6L176 44C120 52 50 54 -14 56Z" fill="#4a3c3e" className="pc-cut" />
      {[0, 1, 2].map((row) => (
        <path
          key={row}
          d={Array.from({ length: 10 }, (_, i) => {
            const x = -14 + i * 19
            const y = 18 + row * 12
            return `M${x} ${y}Q${x + 9.5} ${y - 6} ${x + 19} ${y}`
          }).join('')}
          stroke="#6a585a"
          strokeWidth="2.2"
          fill="none"
        />
      ))}
      <path d="M-14 56C50 54 120 52 176 44L176 49C120 57 50 59 -14 61Z" fill="#2f2628" />
    </g>
  )
}

const CLOUDS = smoothPath(
  [[-14, 70], [30, 52], [80, 60], [130, 40], [190, 54], [240, 36], [300, 50], [376, 40], [376, 96], [300, 104], [220, 96], [140, 106], [60, 98], [-14, 104]],
  true,
)

export const BAMBOO_RAIN_SCENE: SceneSpec = {
  skyTone: '#19243f',
  sky: (
    <>
      <Stars seed={41} count={5} x0={200} y1={60} twinkle={2} />
      <circle cx="282" cy="72" r="20" fill="#efdcae" opacity="0.2" />
      <path d={CLOUDS} fill="#2a3858" opacity="0.92" />
      <path d={CLOUDS} fill="#33446a" opacity="0.5" transform="translate(16 26) scale(0.96 0.9)" />
    </>
  ),
  ground: '#2c3e3c',
  groundMarks: (
    <>
      <ellipse cx="90" cy="300" rx="34" ry="6" fill="#2d4a5e" />
      <ellipse cx="90" cy="300" rx="20" ry="3" fill="none" stroke="#6f8aa3" strokeWidth="1" opacity="0.6" className="pc-ring" />
      <ellipse cx="282" cy="308" rx="26" ry="5" fill="#2d4a5e" />
    </>
  ),
  layers: [
    {
      key: 'far-grove',
      hinge: 248,
      card: 'far',
      blur: 'far',
      content: (
        <>
          {Array.from({ length: 14 }, (_, i) => (
            <rect key={i} x={-6 + i * 27 + (i % 3) * 5} y={70 + (i % 4) * 14} width="5" height="190" fill="#24393c" />
          ))}
          <path d={smoothPath([[-14, 150], [40, 120], [100, 136], [160, 112], [220, 132], [280, 110], [376, 128], [376, 180], [-14, 180]], true)} fill="#2a4046" />
        </>
      ),
    },
    {
      key: 'eave-bamboo',
      hinge: 260,
      content: (
        <>
          <Eave />
          <Bamboo x={248} base={262} h={226} tone="#6f8a5e" node="#566d48" lean={3} seed={1} />
          <Bamboo x={286} base={262} h={250} tone="#62804f" node="#4e6440" lean={-2} seed={2} />
          <Bamboo x={330} base={262} h={238} tone="#6f8a5e" node="#566d48" lean={4} seed={3} />
          <Bamboo x={36} base={262} h={196} tone="#62804f" node="#4e6440" lean={-3} seed={4} />
        </>
      ),
    },
    {
      key: 'sleeper',
      hinge: 298,
      content: (
        <>
          <path d="M110 298C130 288 240 286 262 298Z" fill="#3f5a4c" className="pc-cut" />
          <g transform="translate(184 292)">
            <TaiwanBlueMagpie />
          </g>
          <GrassTuft x={120} y={298} />
        </>
      ),
      life: <Zzz x={148} y={212} />,
    },
    {
      key: 'leaves',
      hinge: 318,
      blur: 'near',
      sway: true,
      content: (
        <g fill="#4e6440">
          <path d="M-14 300Q30 270 80 280Q34 296 -14 312Z" />
          <path d="M-14 318Q20 296 60 300Q24 314 -14 326Z" />
          <path d="M374 296Q330 268 286 282Q330 296 374 310Z" />
        </g>
      ),
    },
  ],
  overlay: (
    <g className="pc-rain" aria-hidden="true">
      {Array.from({ length: 14 }, (_, i) => {
        const r = rng(400 + i)
        const x = 8 + i * 25 + r() * 10
        return (
          <rect
            key={i}
            x={x}
            y={-20}
            width="1.6"
            height={12 + r() * 8}
            rx="0.8"
            fill="#c9d4e6"
            opacity="0.42"
            style={{ animationDelay: `${(-r() * 2).toFixed(2)}s`, animationDuration: `${(1.5 + r() * 0.7).toFixed(2)}s` }}
          />
        )
      })}
      {/* drops gathering at the eave and falling */}
      {[40, 96, 150].map((x, i) => (
        <ellipse key={x} className="pc-drip" cx={x} cy={60 - i} rx="1.6" ry="2.4" fill="#c9d4e6" opacity="0.6" style={{ animationDelay: `${-i * 1.3}s` }} />
      ))}
    </g>
  ),
}
