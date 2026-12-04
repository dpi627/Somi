import { FormosanPangolin } from '../animals'
import { Fireflies, GrassTuft, SkyLantern, Stars, Zzz } from '../pieces'
import { ridgePath, scatter, smoothPath } from '../rng'
import type { SceneSpec } from './types'

/** 稻田星夜: a pangolin curled on a paddy bank, a red-brick sanheyuan with lit windows, stars in the flooded rice. */

const MILKY_WAY = smoothPath([[-14, 120], [60, 80], [140, 60], [220, 40], [300, 18], [376, 4], [376, 30], [300, 48], [220, 72], [140, 92], [60, 112], [-14, 150]], true)
const SEEDLINGS = scatter(57, 30, 10, 238, 350, 266)
const REFLECTIONS = scatter(58, 10, 20, 226, 340, 262)

function Sanheyuan() {
  // 三合院: the main hall with two wings, red brick, swallowtail ridges, lamplit windows
  const roof = (x: number, y: number, w: number) =>
    `M${x - 6} ${y + 10}L${x + 4} ${y}L${x + w - 4} ${y}L${x + w + 6} ${y + 10}Q${x + w + 10} ${y + 2} ${x + w + 12} ${y - 4}L${x + w + 9} ${y + 12}L${x - 9} ${y + 12}L${x - 12} ${y - 4}Q${x - 10} ${y + 2} ${x - 6} ${y + 10}Z`
  return (
    <g>
      {/* wings */}
      <rect x="132" y="206" width="38" height="50" fill="#8e4636" className="pc-cut" />
      <rect x="270" y="206" width="38" height="50" fill="#8e4636" className="pc-cut" />
      <path d={roof(132, 196, 38)} fill="#5e3430" className="pc-cut" />
      <path d={roof(270, 196, 38)} fill="#5e3430" className="pc-cut" />
      <rect x="142" y="220" width="10" height="11" rx="1.5" fill="#f2b55e" />
      <rect x="288" y="220" width="10" height="11" rx="1.5" fill="#f2b55e" />
      {/* main hall */}
      <rect x="168" y="190" width="104" height="66" fill="#9a4a3a" className="pc-cut" />
      <path d={roof(168, 176, 104)} fill="#6e3a33" className="pc-cut" />
      <path d="M168 200L272 200" stroke="#7e3b2f" strokeWidth="1.2" />
      <path d="M168 214L272 214M168 228L272 228M168 242L272 242" stroke="#7e3b2f" strokeWidth="0.9" opacity="0.7" />
      <rect x="208" y="218" width="24" height="38" rx="2" fill="#5e3b24" className="pc-cut" />
      <rect x="212" y="222" width="16" height="30" rx="1.5" fill="#f2b55e" opacity="0.9" />
      <rect x="182" y="214" width="16" height="16" rx="1.5" fill="#f2b55e" />
      <rect x="242" y="214" width="16" height="16" rx="1.5" fill="#f2b55e" />
      <path d="M190 214V230M182 222H198M250 214V230M242 222H258" stroke="#8a5a3a" strokeWidth="1.4" />
      {/* lamplight on the walls */}
      <ellipse cx="220" cy="236" rx="44" ry="20" fill="#f2b55e" opacity="0.08" />
    </g>
  )
}

function Banyan() {
  return (
    <g>
      <path d="M78 256C80 230 76 210 70 196L84 194C88 210 92 232 94 256Z" fill="#5e3b24" className="pc-cut" />
      <path d={smoothPath([[30, 200], [24, 170], [44, 142], [80, 132], [116, 144], [130, 172], [118, 200], [76, 206]], true)} fill="#3f5a4c" className="pc-cut" />
      <path d={smoothPath([[42, 180], [50, 156], [78, 146], [104, 154], [92, 172], [64, 182]], true)} fill="#4f6b5a" />
    </g>
  )
}

export const STARRY_PADDIES_SCENE: SceneSpec = {
  skyTone: '#1a2747',
  sky: (
    <>
      <path d={MILKY_WAY} fill="#efdcae" opacity="0.06" />
      <Stars seed={51} count={22} y1={160} twinkle={9} />
      <g className="pc-lantern-rise">
        <SkyLantern x={74} y={120} s={0.8} />
      </g>
    </>
  ),
  ground: '#2e4640',
  groundMarks: (
    <>
      <GrassTuft x={60} y={306} s={0.8} tone="#4f6b5a" />
      <GrassTuft x={262} y={310} s={0.7} tone="#4f6b5a" />
    </>
  ),
  layers: [
    {
      key: 'mountains',
      hinge: 248,
      card: 'far',
      blur: 'far',
      content: <path d={ridgePath(53, 248, 168, 3, 0.16)} fill="#2c3d55" className="pc-cut" />,
    },
    {
      key: 'farmstead',
      hinge: 256,
      content: (
        <>
          <Banyan />
          <Sanheyuan />
        </>
      ),
    },
    {
      key: 'paddies',
      hinge: 272,
      content: (
        <>
          <path d="M-14 272L-14 226L376 222L376 272Z" fill="#24385a" className="pc-cut" />
          <path d="M-14 244L376 240M120 224L96 272M250 222L276 272" stroke="#3f5a4c" strokeWidth="3.4" />
          {SEEDLINGS.map(([x, y, k], i) => <GrassTuft key={i} x={x} y={y} s={0.35 + k * 0.2} tone="#7d9671" />)}
        </>
      ),
      life: (
        <>
          {REFLECTIONS.map(([x, y, k], i) => (
            <circle key={i} cx={x} cy={y} r={0.9 + k} fill="#efdcae" className={i % 2 ? 'pc-twinkle' : undefined} style={{ animationDelay: `${-k * 6}s` }} opacity="0.6" />
          ))}
          <Fireflies seed={59} count={6} x0={30} y0={180} x1={330} y1={250} />
        </>
      ),
    },
    {
      key: 'sleeper',
      hinge: 298,
      content: (
        <>
          <path d="M90 298C110 284 250 282 276 298Z" fill="#4f6b5a" className="pc-cut" />
          <path d="M110 290C150 284 230 284 262 291" stroke="#7d9671" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <g transform="translate(186 292)">
            <FormosanPangolin />
          </g>
        </>
      ),
      life: <Zzz x={150} y={234} />,
    },
    {
      key: 'rice',
      hinge: 318,
      blur: 'near',
      sway: true,
      content: (
        <>
          {[[-4, 324, 2.4], [24, 326, 1.8], [336, 324, 2.4], [312, 326, 1.6]].map(([x, y, s]) => (
            <GrassTuft key={x} x={x} y={y} s={s} tone="#4f6b5a" />
          ))}
        </>
      ),
    },
  ],
}
