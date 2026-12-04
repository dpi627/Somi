import { FormosanBlackBear } from '../animals'
import { Conifer, Fern, GrassTuft, Moon, Stars, Zzz } from '../pieces'
import { ridgePath, smoothPath } from '../rng'
import type { SceneSpec } from './types'

/** 雲海檜林: a black bear asleep at the foot of an Alishan red cypress, a sea of cloud below Yushan's ridges. */

const MID_RIDGE = 'M-12 262L-12 214C40 200 90 196 140 204C190 212 230 196 280 188C320 182 350 190 372 196L372 262Z'
const CYPRESSES: [number, number, number][] = [
  [150, 206, 46], [176, 208, 38], [214, 202, 52], [246, 194, 44], [288, 188, 58], [326, 186, 42], [352, 192, 50],
]
const CLOUD_A = smoothPath(
  [[-14, 200], [30, 186], [70, 194], [112, 180], [160, 190], [210, 178], [256, 188], [300, 176], [344, 186], [376, 182], [376, 250], [-14, 250]],
  true,
)
const CLOUD_B = smoothPath(
  [[-14, 214], [40, 206], [96, 214], [150, 204], [208, 214], [262, 204], [318, 212], [376, 206], [376, 250], [-14, 250]],
  true,
)

function AlishanTrain() {
  // Three little red carriages crossing the ridge, windows lit
  return (
    <g transform="translate(150 192) rotate(-7)">
      <path d="M-4 15L96 15" stroke="#2b1d17" strokeWidth="1.6" opacity="0.7" />
      {[0, 30, 60].map((x, i) => (
        <g key={x} transform={`translate(${x} 0)`}>
          <rect x="0" y="0" width="27" height="12" rx="3" fill={i === 0 ? '#8a3f38' : '#b4524a'} className="pc-cut" />
          <rect x="0" y="-2" width="27" height="3" rx="1.5" fill="#6b4329" />
          <rect x="4" y="3" width="5" height="4" rx="1" fill="#f2b55e" />
          <rect x="11" y="3" width="5" height="4" rx="1" fill="#f2b55e" />
          <rect x="18" y="3" width="5" height="4" rx="1" fill="#f2b55e" />
          <circle cx="6" cy="13.5" r="2" fill="#2b1d17" />
          <circle cx="21" cy="13.5" r="2" fill="#2b1d17" />
        </g>
      ))}
    </g>
  )
}

const CROWN_BACK = smoothPath(
  [[-14, 96], [-10, 50], [14, 30], [40, 34], [62, 14], [96, 18], [118, 40], [142, 46], [150, 72], [128, 92], [96, 86], [70, 100], [34, 96], [8, 108]],
  true,
)
const CROWN_FRONT = smoothPath([[0, 84], [10, 58], [36, 50], [58, 34], [88, 38], [104, 58], [124, 66], [116, 84], [86, 80], [56, 90], [26, 86]], true)

function RedCypress() {
  // 阿里山紅檜: a fat old trunk with a hollow at its foot, a ragged crown of sprays reaching off the page
  return (
    <g>
      <path d="M14 292C28 272 36 230 38 170C40 130 40 100 46 70L88 70C92 100 92 130 94 170C96 230 104 272 120 292Z" fill="#8a5a3a" className="pc-cut" />
      <path d="M52 90C50 140 54 200 50 268M68 84C70 150 66 214 72 280M84 96C86 150 82 214 92 282" stroke="#6b4329" strokeWidth="2" fill="none" strokeLinecap="round" />
      <path d="M44 90C46 130 44 170 44 210" stroke="#a87150" strokeWidth="2.6" fill="none" strokeLinecap="round" />
      {/* the hollow at its foot */}
      <path d="M50 290C47 270 53 252 66 250C80 252 85 270 82 290Z" fill="#3a2418" />
      <path d={CROWN_BACK} fill="#3f5a4c" className="pc-cut" />
      <path d={CROWN_FRONT} fill="#4f6b5a" className="pc-cut" />
      <path d="M20 74Q40 66 58 70M70 56Q90 50 108 60M30 88Q50 82 70 86" stroke="#7d9671" strokeWidth="2.4" fill="none" strokeLinecap="round" />
    </g>
  )
}

export const CLOUD_FOREST_SCENE: SceneSpec = {
  skyTone: '#1e2b4d',
  sky: (
    <>
      <Stars seed={11} count={14} x0={130} />
      <Moon x={290} y={60} r={19} />
    </>
  ),
  ground: '#2f4a48',
  groundMarks: (
    <>
      <GrassTuft x={40} y={300} s={0.7} tone="#4f6b5a" />
      <GrassTuft x={300} y={306} s={0.8} tone="#4f6b5a" />
      <GrassTuft x={150} y={312} s={0.6} tone="#3f5a4c" />
    </>
  ),
  layers: [
    {
      key: 'yushan',
      hinge: 248,
      card: 'far',
      blur: 'far',
      content: (
        <>
          <path d={ridgePath(5, 248, 96, 3, 0.22)} fill="#3b5372" className="pc-cut" />
          <path d={ridgePath(6, 248, 128, 4, 0.2)} fill="#33496a" />
        </>
      ),
    },
    {
      key: 'cloud-sea',
      hinge: 250,
      card: 'none',
      content: (
        <g className="pc-tissue">
          <path d={CLOUD_A} fill="#efdcae" opacity="0.34" transform="translate(0 -18)" />
          <path d={CLOUD_B} fill="#efdcae" opacity="0.26" transform="translate(0 -14)" />
        </g>
      ),
    },
    {
      key: 'ridge-forest',
      hinge: 262,
      content: (
        <>
          <path d={MID_RIDGE} fill="#2b4146" className="pc-cut" />
          {CYPRESSES.map(([x, base, h], i) => (
            <Conifer key={x} x={x} base={base + 4} h={h} seed={i + 3} tone="#3f5a4c" light="#4f6b5a" />
          ))}
          <AlishanTrain />
        </>
      ),
    },
    { key: 'red-cypress', hinge: 290, content: <RedCypress /> },
    {
      key: 'sleeper',
      hinge: 298,
      content: (
        <>
          <path d="M96 298C120 276 260 272 300 298Z" fill="#4f6b5a" className="pc-cut" />
          <path d="M120 284C160 274 240 272 280 286C240 278 160 278 120 284Z" fill="#7d9671" />
          <Fern x={112} y={294} len={46} angle={-130} tone="#64806b" />
          <Fern x={288} y={296} len={44} angle={-48} tone="#64806b" />
          <g transform="translate(196 292)">
            <FormosanBlackBear />
          </g>
        </>
      ),
      life: <Zzz x={146} y={232} />,
    },
    {
      key: 'foreground',
      hinge: 318,
      blur: 'near',
      sway: true,
      content: (
        <>
          <Fern x={-6} y={322} len={96} angle={-58} tone="#3f5a4c" />
          <Fern x={366} y={322} len={92} angle={-122} tone="#3f5a4c" />
          <GrassTuft x={330} y={320} s={1.6} tone="#4f6b5a" />
        </>
      ),
    },
  ],
}
