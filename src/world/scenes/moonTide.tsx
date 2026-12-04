import { TaiwanPinkDolphin } from '../animals'
import { Moon, Ripples, Stars, Zzz } from '../pieces'
import { smoothPath } from '../rng'
import type { SceneSpec } from './types'

/** 月光潮汐: a pink dolphin floating asleep off Penghu, the double-heart stone weir and a lighthouse on the basalt. */

const SEA = 'M-14 256L-14 206C60 202 140 204 220 202C280 201 330 204 376 204L376 256Z'
const HEART = 'M0 6C-10 -2 -14 -8 -10 -12C-6 -15 -2 -13 0 -9C2 -13 6 -15 10 -12C14 -8 10 -2 0 6Z'

function Lighthouse() {
  return (
    <g>
      <path d={smoothPath([[226, 210], [240, 196], [272, 188], [312, 184], [350, 190], [376, 196], [376, 212]], true)} fill="#2e3c52" className="pc-cut" />
      <path d="M238 198L246 186L262 190L270 186L280 190" stroke="#46566e" strokeWidth="2" fill="none" />
      {/* the beam: lamplight on paper, nothing else glows */}
      <path d="M306 136L230 120L232 132Z" fill="#f2b55e" opacity="0.12" />
      <path d="M296 188L299 146L313 146L316 188Z" fill="#efdcae" className="pc-cut" />
      <path d="M297.5 168L314.5 168L315 176L297 176Z" fill="#b4524a" />
      <rect x="298" y="136" width="16" height="10" rx="2" fill="#f2b55e" className="pc-cut" />
      <path d="M296 136L306 126L316 136Z" fill="#b4524a" className="pc-cut" />
      <circle cx="306" cy="141" r="9" fill="#f2b55e" opacity="0.16" />
    </g>
  )
}

function DoubleHeartWeir() {
  // 雙心石滬: two hearts of stacked stones in the shallows, flattened by the low view
  return (
    <g transform="translate(118 228) scale(2.4 0.9)" fill="none" stroke="#6b7c8e" strokeWidth="2.4" strokeLinecap="round" strokeDasharray="0.1 3.2">
      <path d={HEART} />
      <path d={HEART} transform="translate(0 1) scale(0.55)" />
    </g>
  )
}

export const MOON_TIDE_SCENE: SceneSpec = {
  skyTone: '#1d2b4f',
  sky: (
    <>
      <Stars seed={31} count={11} x1={220} />
      <Moon x={262} y={64} r={25} />
    </>
  ),
  ground: '#3a4658',
  groundMarks: (
    <>
      <path d="M30 300Q60 296 90 300M240 306Q270 302 300 306" stroke="#56647a" strokeWidth="2" fill="none" strokeLinecap="round" />
    </>
  ),
  layers: [
    {
      key: 'islands',
      hinge: 248,
      card: 'far',
      blur: 'far',
      content: (
        <>
          <Lighthouse />
          <path d={smoothPath([[-14, 212], [10, 200], [44, 196], [74, 204], [86, 214]], true)} fill="#2a3850" />
        </>
      ),
    },
    {
      key: 'sea',
      hinge: 258,
      content: (
        <>
          <path d={SEA} fill="#233a5c" className="pc-cut" />
          <path d="M-14 206C60 202 140 204 220 202C280 201 330 204 376 204L376 212C300 210 220 212 140 212C60 212 20 210 -14 212Z" fill="#2c4770" />
          <DoubleHeartWeir />
          <Ripples seed={33} count={12} x0={10} y0={214} x1={350} y1={252} />
        </>
      ),
      life: (
        <>
          {/* the moon's path on the water */}
          {[214, 222, 231, 241, 251].map((y, i) => (
            <path
              key={y}
              className={i % 2 === 0 ? 'pc-twinkle' : undefined}
              style={{ animationDelay: `${-i * 1.7}s`, animationDuration: '6s' }}
              d={`M${262 - 16 + i * 2} ${y}Q262 ${y - 2.4} ${262 + 16 - i} ${y}Q262 ${y + 0.8} ${262 - 16 + i * 2} ${y}Z`}
              fill="#efdcae"
              opacity={0.6 - i * 0.06}
            />
          ))}
        </>
      ),
    },
    {
      key: 'sleeper',
      hinge: 296,
      content: (
        <>
          <g transform="translate(184 280)">
            <TaiwanPinkDolphin />
          </g>
          {/* the near swell, covering the dolphin's belly: foam scallops in light ink */}
          <path d="M70 296C90 280 120 278 150 282C180 286 210 278 240 280C270 282 296 286 310 296Z" fill="#2a4468" className="pc-cut" />
          <path d="M84 286Q96 280 108 285Q120 280 132 285Q144 281 156 285M200 284Q212 279 224 284Q236 280 248 284Q260 280 272 285" stroke="#c9d4e6" strokeWidth="1.8" fill="none" strokeLinecap="round" opacity="0.6" />
        </>
      ),
      life: <Zzz x={136} y={226} />,
    },
    {
      key: 'basalt',
      hinge: 318,
      blur: 'near',
      content: (
        <>
          <path d="M-10 320L-10 268L6 262L22 268L22 320ZM22 320L22 282L36 276L50 282L50 320Z" fill="#34495a" />
          <path d="M-10 268L6 262L22 268L6 274Z M22 282L36 276L50 282L36 288Z" fill="#4a5f75" />
          <path d="M318 320L318 276L334 270L350 276L350 320ZM346 320L346 262L360 256L374 262L374 320Z" fill="#34495a" />
          <path d="M318 276L334 270L350 276L334 282Z M346 262L360 256L374 262L360 268Z" fill="#4a5f75" />
        </>
      ),
    },
  ],
}
