import { MoltrechtTreeFrog } from '../animals'
import { Fireflies, GrassTuft, Moon, Ripples, Stars, Stone, Zzz } from '../pieces'
import { ridgePath, scatter, smoothPath } from '../rng'
import type { SceneSpec } from './types'

/** 螢火溪澗: a Moltrecht's tree frog asleep on a creek stone, tung blossoms drifting, fireflies low over the water. */

const WATER = smoothPath(
  [[-14, 222], [40, 214], [100, 220], [160, 212], [220, 218], [280, 210], [330, 216], [376, 212], [376, 268], [-14, 268]],
  true,
)
const TUNG_CROWN = smoothPath(
  [[250, 168], [236, 132], [252, 96], [288, 74], [330, 70], [372, 84], [376, 168], [330, 176], [292, 172]],
  true,
)
const BLOSSOMS = scatter(41, 16, 250, 84, 360, 162)

function Blossom({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {[0, 72, 144, 216, 288].map((a) => (
        <ellipse key={a} cx="0" cy="-2.6" rx="2" ry="2.8" fill="#f1e4c4" transform={`rotate(${a})`} />
      ))}
      <circle r="1.2" fill="#c9605a" />
    </g>
  )
}

export const FIREFLY_CREEK_SCENE: SceneSpec = {
  skyTone: '#1c2a48',
  sky: (
    <>
      <Stars seed={21} count={12} x1={230} />
      <Moon x={84} y={54} r={15} phase="crescent" />
    </>
  ),
  ground: '#2b4442',
  groundMarks: (
    <>
      <Stone x={60} y={304} rx={10} ry={5} seed={8} tone="#4b5a5e" lit="#5d6d70" />
      <Stone x={290} y={310} rx={13} ry={6} seed={9} tone="#4b5a5e" lit="#5d6d70" />
    </>
  ),
  layers: [
    {
      key: 'forest',
      hinge: 248,
      card: 'far',
      blur: 'far',
      content: <path d={ridgePath(23, 248, 132, 7, 0.12)} fill="#2a4046" className="pc-cut" />,
    },
    {
      key: 'tung-tree',
      hinge: 254,
      content: (
        <>
          <path d="M318 254C316 222 312 196 300 170L314 168C324 196 330 222 334 254Z" fill="#5e3b24" className="pc-cut" />
          <path d={TUNG_CROWN} fill="#3f5a4c" className="pc-cut" />
          <path d={smoothPath([[262, 150], [258, 120], [282, 96], [320, 88], [300, 112], [284, 140]], true)} fill="#4f6b5a" />
          {BLOSSOMS.map(([x, y, k], i) => <Blossom key={i} x={x} y={y} s={0.8 + k * 0.6} />)}
          <path d={ridgePath(24, 254, 222, 5, 0.1)} fill="#34524e" />
        </>
      ),
      // blossoms drifting down
      life: [[244, 140], [214, 120], [282, 182], [190, 160]].map(([x, y], i) => (
        <g key={i} className="pc-fall" style={{ animationDelay: `${-i * 3.1}s`, animationDuration: `${11 + i * 2}s` }}>
          <Blossom x={x} y={y} s={0.9} />
        </g>
      )),
    },
    {
      key: 'creek',
      hinge: 268,
      content: (
        <>
          <path d={WATER} fill="#2d4a5e" className="pc-cut" />
          <path d={smoothPath([[-14, 226], [60, 220], [140, 224], [220, 218], [300, 222], [376, 218], [376, 230], [-14, 232]], true)} fill="#3d5f74" />
          <Ripples seed={25} count={14} x0={10} y0={232} x1={350} y1={262} />
          <Stone x={70} y={248} rx={18} ry={9} seed={3} />
          <Stone x={290} y={252} rx={22} ry={10} seed={4} />
          <Stone x={330} y={240} rx={11} ry={6} seed={5} />
        </>
      ),
      life: <Fireflies seed={27} count={10} x0={30} y0={150} x1={330} y1={240} />,
    },
    {
      key: 'sleeper',
      hinge: 298,
      content: (
        <>
          <Stone x={180} y={286} rx={46} ry={16} seed={12} tone="#6c7b70" lit="#83927f" />
          <GrassTuft x={122} y={296} s={1.1} />
          <GrassTuft x={232} y={298} s={0.9} />
          <g transform="translate(180 276)">
            <MoltrechtTreeFrog />
          </g>
        </>
      ),
      life: <Zzz x={214} y={208} />,
    },
    {
      key: 'reeds',
      hinge: 318,
      blur: 'near',
      sway: true,
      content: (
        <>
          <GrassTuft x={8} y={322} s={2.6} tone="#3f5a4c" />
          <GrassTuft x={330} y={324} s={2.3} tone="#3f5a4c" />
          <GrassTuft x={300} y={326} s={1.6} tone="#4f6b5a" />
        </>
      ),
    },
  ],
}
