import { rng, roughCircle, scatter, smoothPath } from './rng'

/**
 * Small printed pieces the five scenes share. Every piece is a cut card: a print, a thin dark cut line (`pc-cut`) and,
 * through the `pc-card` filter on its layer, a navy shadow and a pale lip on the moonlit side.
 */

export function Moon({ x, y, r, phase = 'full' }: { x: number; y: number; r: number; phase?: 'full' | 'crescent' }) {
  return (
    <g className="pc-moon">
      {/* light through thin tissue: the only glow in the book */}
      <circle cx={x} cy={y} r={r * 2.3} fill="#efdcae" opacity="0.06" />
      <circle cx={x} cy={y} r={r * 1.55} fill="#efdcae" opacity="0.1" />
      <path d={roughCircle(x, y, r, r, Math.round(x * 7 + y), 0.025)} fill="#efdcae" className="pc-cut" />
      {phase === 'crescent' ? (
        <path d={roughCircle(x + r * 0.45, y - r * 0.2, r * 0.86, r * 0.86, 3, 0.02)} fill="#1e2b4d" />
      ) : (
        <>
          <circle cx={x - r * 0.3} cy={y - r * 0.15} r={r * 0.22} fill="#e2c995" />
          <circle cx={x + r * 0.28} cy={y + r * 0.3} r={r * 0.14} fill="#e2c995" />
          <circle cx={x + r * 0.1} cy={y - r * 0.45} r={r * 0.09} fill="#e2c995" />
        </>
      )}
    </g>
  )
}

/** Rounded four-point sparkles and dots; a few twinkle (their opacity breathes, CSS `pc-twinkle`). */
export function Stars({ seed, count, x0 = 18, y0 = 14, x1 = 342, y1 = 150, twinkle = 6 }: {
  seed: number
  count: number
  x0?: number
  y0?: number
  x1?: number
  y1?: number
  twinkle?: number
}) {
  const points = scatter(seed, count, x0, y0, x1, y1)
  return (
    <g className="pc-stars">
      {points.map(([x, y, k], i) => {
        const s = 1.4 + k * 2.4
        const sparkle = k > 0.55
        const animated = i < twinkle
        return (
          <g
            key={i}
            className={animated ? 'pc-twinkle' : undefined}
            style={animated ? { animationDelay: `${(-k * 7).toFixed(2)}s`, animationDuration: `${(5 + k * 4).toFixed(2)}s` } : undefined}
          >
            {sparkle ? (
              <path
                d={`M${x} ${y - s}Q${x + s * 0.18} ${y - s * 0.18} ${x + s} ${y}Q${x + s * 0.18} ${y + s * 0.18} ${x} ${y + s}Q${x - s * 0.18} ${y + s * 0.18} ${x - s} ${y}Q${x - s * 0.18} ${y - s * 0.18} ${x} ${y - s}Z`}
                fill="#efdcae"
                opacity={0.65 + k * 0.3}
              />
            ) : (
              <circle cx={x} cy={y} r={0.9 + k * 0.6} fill="#efdcae" opacity={0.45 + k * 0.3} />
            )}
          </g>
        )
      })}
    </g>
  )
}

/** A Taiwan red cypress / conifer: stacked tiers laid bottom-up, each with a pale cut along its lower edge. */
export function Conifer({ x, base, h, tone = '#4f6b5a', light = '#64806b', seed = 1 }: {
  x: number
  base: number
  h: number
  tone?: string
  light?: string
  seed?: number
}) {
  const r = rng(seed)
  const tiers = 4
  const w = h * 0.42
  const out = []
  out.push(<rect key="trunk" x={x - h * 0.035} y={base - h * 0.14} width={h * 0.07} height={h * 0.14} fill="#5e3b24" />)
  for (let t = 0; t < tiers; t += 1) {
    const top = base - h * (0.3 + t * 0.2) - h * 0.22
    const bottom = base - h * (0.1 + t * 0.2)
    const half = (w / 2) * (1 - t * 0.2) * (0.92 + r() * 0.16)
    const d = smoothPath(
      [
        [x, top],
        [x + half * 0.55, top + (bottom - top) * 0.55],
        [x + half, bottom],
        [x + half * 0.35, bottom - 2],
        [x, bottom + 1],
        [x - half * 0.35, bottom - 2],
        [x - half, bottom],
        [x - half * 0.55, top + (bottom - top) * 0.55],
      ],
      true,
    )
    out.push(<path key={t} d={d} fill={t % 2 === 0 ? tone : light} className="pc-cut" />)
  }
  return <g>{out}</g>
}

/** A fern frond fanned from its foot: fat leaflets, no hairlines. */
export function Fern({ x, y, len, angle, tone = '#4f6b5a', flip = false }: {
  x: number
  y: number
  len: number
  angle: number
  tone?: string
  flip?: boolean
}) {
  const leaflets = []
  const n = 7
  for (let i = 1; i <= n; i += 1) {
    const t = i / (n + 1)
    const lx = t * len
    const s = (1 - t) * len * 0.22 + 3
    leaflets.push(
      <path key={`a${i}`} d={`M${lx} 0Q${lx + s * 0.4} ${-s * 0.9} ${lx + s * 1.1} ${-s * 1.1}Q${lx + s * 0.7} ${-s * 0.2} ${lx} 0Z`} />,
      <path key={`b${i}`} d={`M${lx} 0Q${lx + s * 0.4} ${s * 0.9} ${lx + s * 1.1} ${s * 1.1}Q${lx + s * 0.7} ${s * 0.2} ${lx} 0Z`} />,
    )
  }
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${flip ? -1 : 1} 1)`} fill={tone} className="pc-cut">
      <path d={`M0 -1.6Q${len * 0.5} -3 ${len} 0Q${len * 0.5} 3 0 1.6Z`} />
      {leaflets}
    </g>
  )
}

export function GrassTuft({ x, y, s = 1, tone = '#64806b' }: { x: number; y: number; s?: number; tone?: string }) {
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`} fill={tone}>
      <path d="M0 0Q-6 -10 -9 -18Q-3 -10 2 0Z" />
      <path d="M1 0Q1 -12 3 -22Q5 -11 4 0Z" />
      <path d="M3 0Q9 -9 13 -15Q8 -6 6 0Z" />
    </g>
  )
}

/** A rounded river stone with a paler lit facet. */
export function Stone({ x, y, rx, ry, seed, tone = '#5f6f80', lit = '#76869a' }: {
  x: number
  y: number
  rx: number
  ry: number
  seed: number
  tone?: string
  lit?: string
}) {
  return (
    <g>
      <path d={roughCircle(x, y, rx, ry, seed, 0.1)} fill={tone} className="pc-cut" />
      <path d={roughCircle(x - rx * 0.22, y - ry * 0.28, rx * 0.55, ry * 0.42, seed + 1, 0.12)} fill={lit} />
    </g>
  )
}

/** Light-ink lens slivers on water, in staggered rows. */
export function Ripples({ seed, count, x0, y0, x1, y1, tone = '#9fb3c8' }: {
  seed: number
  count: number
  x0: number
  y0: number
  x1: number
  y1: number
  tone?: string
}) {
  return (
    <g fill={tone} opacity="0.55">
      {scatter(seed, count, x0, y0, x1, y1).map(([x, y, k], i) => {
        const w = 6 + k * 12
        return <path key={i} d={`M${x - w} ${y}Q${x} ${y - 1.8} ${x + w} ${y}Q${x} ${y + 0.6} ${x - w} ${y}Z`} />
      })}
    </g>
  )
}

/** Sleeping marks that float up from an animal while the music plays (CSS `pc-zzz`). */
export function Zzz({ x, y }: { x: number; y: number }) {
  return (
    <g className="pc-zzz" fill="#efdcae" fontFamily="var(--serif)" fontStyle="italic" aria-hidden="true">
      <text x={x} y={y} fontSize="11" style={{ animationDelay: '0s' }}>z</text>
      <text x={x + 8} y={y - 10} fontSize="14" style={{ animationDelay: '-2s' }}>z</text>
      <text x={x + 18} y={y - 23} fontSize="17" style={{ animationDelay: '-4s' }}>Z</text>
    </g>
  )
}

/** Warm fireflies drifting low: amber paper dots with a soft light-on-paper bloom. */
export function Fireflies({ seed, count, x0, y0, x1, y1 }: {
  seed: number
  count: number
  x0: number
  y0: number
  x1: number
  y1: number
}) {
  return (
    <g className="pc-fireflies">
      {scatter(seed, count, x0, y0, x1, y1).map(([x, y, k], i) => (
        <g
          key={i}
          className="pc-firefly"
          style={{
            animationDelay: `${(-k * 9).toFixed(2)}s, ${(-k * 5).toFixed(2)}s`,
            animationDuration: `${(9 + k * 6).toFixed(2)}s, ${(3.5 + k * 3).toFixed(2)}s`,
            ['--fx' as string]: `${((k - 0.5) * 22).toFixed(1)}px`,
            ['--fy' as string]: `${(-6 - k * 12).toFixed(1)}px`,
          }}
        >
          <circle cx={x} cy={y} r="4.2" fill="#f2b55e" opacity="0.16" />
          <circle cx={x} cy={y} r="1.5" fill="#f2b55e" />
        </g>
      ))}
    </g>
  )
}

/** A sky lantern (天燈): warm paper lit from inside, rising slowly. */
export function SkyLantern({ x, y, s = 1 }: { x: number; y: number; s?: number }) {
  return (
    <g className="pc-lantern" transform={`translate(${x} ${y}) scale(${s})`}>
      <g className="pc-lantern-float">
        <ellipse cx="0" cy="2" rx="16" ry="18" fill="#f2b55e" opacity="0.12" />
        <path d="M-9 -12Q0 -16 9 -12L7 10Q0 12 -7 10Z" fill="#e9a65a" className="pc-cut" />
        <path d="M-4 -13L-3 11M4 -13L3 11" stroke="#b4524a" strokeWidth="1" opacity="0.6" />
        <ellipse cx="0" cy="9" rx="3" ry="1.6" fill="#f6ecd6" />
      </g>
    </g>
  )
}
