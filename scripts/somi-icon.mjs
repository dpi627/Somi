// Somi's app icon as one SVG source: Somi herself as she stands up from the book's cover (the little god of sleep in
// a crown of 油桐花, wings at the temples, a poppy held under the chin, asleep), the cover's crescent moon behind her,
// on its cloth with the gold rules, stars and tung-blossom corners. Somi is drawn from the cover pop-up's own
// coordinates (src/scene3d/engine/book/somi.ts) and colours (also coverArt.ts and src/paper/tokens.css), so the icon
// is the first thing the reader sees when the app opens.
//
// Built the way papercraft's cut-paper icons are (skill: references/paper-ui.md section 4): every piece is a card with
// a short navy contact shadow, a pale lip on its lit upper-left edges and a thin warm-dark cut line; the gold tooling
// is printed on the cloth. No paper fibre: at home-screen size it is invisible, and noise makes the PNGs 3-6x larger.
//
// The art lives in a 1024 box. scripts/build-icons.mjs renders it to the PNGs and favicon in public/icons.

const SIZE = 1024
const C = SIZE / 2

const T = { shadow: '#121735', ink: '#2b1d17', core: '#f6ecd6', accent: '#b4524a', light: '#f2b55e' }
const COVER = { cloth: '#2f4372', gold: '#d4ad62', moon: '#efd9a0', leaf: '#6f8a5a', blossom: '#f6ecd6', heart: '#d9786a' }
const SOMI = {
  skin: '#f3d9bf',
  blush: '#e8a39a',
  mouth: '#b8665e',
  hair: '#8a5638',
  curl: '#6a3f28',
  robe: '#efe6d2',
  sleeve: '#e4d6b8',
  fold: '#d6c6a6',
  stole: '#5d5aa0',
  leaf: '#5f7a46',
  stem: '#7d9a5c',
  tung: '#fbf4e6',
  tungHeart: '#d9786a',
  featherTip: '#c4b6e0',
  poppyLight: '#d06a5a',
}

// Cut edge in box units: ~1.6 px line and ~2 px lip on the 180 px home-screen icon (paper-ui: 1.5-2.5 px, lip < 3 px)
const LINE = 9
const LIT = 12
const SHADOW_OFFSET = [10, 14] // light from the upper left, so shadows fall down and to the right

const f = (n) => Number(n.toFixed(2))

// Somi's drawing units (y up, feet on 0, head centre at 3.56) onto the box: the head a little above the middle
const S = 230
const HEAD_Y = 3.56
const X = (x) => f(C + x * S)
const Y = (y) => f(480 - (y - HEAD_Y) * S)
const L = (v) => f(v * S)
/** An ellipse in Somi's units; `rot` turns it anticlockwise as in her drawing. */
const ell = (x, y, rx, ry, rot = 0) =>
  `<ellipse cx="${X(x)}" cy="${Y(y)}" rx="${L(rx)}" ry="${L(ry)}"${rot ? ` transform="rotate(${f((-rot * 180) / Math.PI)} ${X(x)} ${Y(y)})"` : ''}/>`
const poly = (pts) => `<path d="M${pts.map(([x, y]) => `${X(x)} ${Y(y)}`).join('L')}Z"/>`

/** An SVG arc from `from` to `to` around `center` that passes through `via`. */
function arcThrough(center, r, from, to, via) {
  const TAU = Math.PI * 2
  const angle = (p) => Math.atan2(p[1] - center[1], p[0] - center[0])
  const norm = (t) => ((t % TAU) + TAU) % TAU
  const a1 = angle(from)
  const a2 = angle(to)
  const sweep = norm(angle(via) - a1) < norm(a2 - a1) ? 1 : 0
  const span = sweep ? norm(a2 - a1) : norm(a1 - a2)
  return `A${f(r)} ${f(r)} 0 ${span > Math.PI ? 1 : 0} ${sweep} ${f(to[0])} ${f(to[1])}`
}

/** A crescent in box units: the disc (cx, cy, r) with a disc of radius `biteR` at offset (dx, dy) bitten out of it. */
function crescent(cx, cy, r, dx, dy, biteR) {
  const d = Math.hypot(dx, dy)
  const u = [dx / d, dy / d]
  const a = (r * r - biteR * biteR + d * d) / (2 * d)
  const h = Math.sqrt(r * r - a * a)
  const p = [cx + a * u[0], cy + a * u[1]]
  const p1 = [p[0] - h * u[1], p[1] + h * u[0]]
  const p2 = [p[0] + h * u[1], p[1] - h * u[0]]
  const bite = [cx + dx, cy + dy]
  const far = [cx - r * u[0], cy - r * u[1]]
  const near = [bite[0] - biteR * u[0], bite[1] - biteR * u[1]]
  return `<path d="M${f(p1[0])} ${f(p1[1])} ${arcThrough([cx, cy], r, p1, p2, far)} ${arcThrough(bite, biteR, p2, p1, near)}Z"/>`
}

/** A five-pointed star in box units, point up (the cover's gold stars and the stole's print). */
function star(cx, cy, r) {
  const pts = []
  for (let i = 0; i < 10; i += 1) {
    const a = -Math.PI / 2 + (i * Math.PI) / 5
    const k = i % 2 ? 0.45 : 1
    pts.push(`${f(cx + Math.cos(a) * r * k)} ${f(cy + Math.sin(a) * r * k)}`)
  }
  return `<path d="M${pts.join('L')}Z"/>`
}

/** Five round petals of a tung blossom in box units (the shape only). */
function petals(cx, cy, r, turn) {
  let s = ''
  for (let i = 0; i < 5; i += 1) {
    const a = turn + (i * Math.PI * 2) / 5
    const px = f(cx + Math.cos(a) * r * 0.55)
    const py = f(cy + Math.sin(a) * r * 0.55)
    s += `<ellipse cx="${px}" cy="${py}" rx="${f(r * 0.5)}" ry="${f(r * 0.42)}" transform="rotate(${f((a * 180) / Math.PI)} ${px} ${py})"/>`
  }
  return s
}

/** A blossom's heart: rosy, with a yellow eye. */
const heart = (cx, cy, r, colour) =>
  `<circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.24)}" fill="${colour}"/><circle cx="${f(cx)}" cy="${f(cy)}" r="${f(r * 0.1)}" fill="#f2c46a"/>`

/**
 * Renders the icon.
 * @param {object} [options]
 * @param {number} [options.safeScale=1] scale of the art about the centre over a full-bleed cloth (for maskable icons)
 * @param {number} [options.corner=0] corner radius as a fraction of the size (the browser-tab favicon; iOS masks its own)
 */
export function somiIcon({ safeScale = 1, corner = 0 } = {}) {
  const defs = [
    `<filter id="contact" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="8"/></filter>`,
  ]
  let uid = 0

  /**
   * One cut card: contact shadow, the cut line, the face with its lit lip, then prints clipped to it. The line is
   * stroked under the face, so where a piece is several shapes (curls, petals, feathers) only their outer rim shows.
   * The shape is written once and reused (a clipPath may not reference a group, so it gets its own copy).
   */
  const piece = (shape, fill, prints = '') => {
    const id = `cut${uid++}`
    defs.push(`<g id="${id}s">${shape}</g>`, `<clipPath id="${id}">${shape}</clipPath>`)
    const use = (attrs) => `<use href="#${id}s" ${attrs}/>`
    return [
      `<g filter="url(#contact)" opacity="0.6">${use(`fill="${T.shadow}" transform="translate(${SHADOW_OFFSET.join(' ')})"`)}</g>`,
      use(`fill="none" stroke="${T.ink}" stroke-opacity="0.75" stroke-width="${LINE * 2}" stroke-linejoin="round"`),
      `<g clip-path="url(#${id})">`,
      use(`fill="${fill}"`),
      use(`fill="${T.core}" opacity="0.55"`),
      use(`fill="${fill}" transform="translate(${LIT} ${LIT})"`),
      prints,
      `</g>`,
    ].join('')
  }

  // --- the cover: gold rules concentric with iOS's rounded mask, stars, tung blossoms in the lower corners ---
  const rule = (inset, width) =>
    `<rect x="${inset}" y="${inset}" width="${SIZE - 2 * inset}" height="${SIZE - 2 * inset}" rx="${229 - inset}" fill="none" stroke="${COVER.gold}" stroke-width="${width}"/>`
  const cornerBlossom = (cx, cy, turn) =>
    piece(
      `<ellipse cx="${cx - 40}" cy="${cy + 8}" rx="34" ry="14" transform="rotate(-30 ${cx - 40} ${cy + 8})"/>` +
        `<ellipse cx="${cx + 40}" cy="${cy + 8}" rx="34" ry="14" transform="rotate(30 ${cx + 40} ${cy + 8})"/>` +
        petals(cx, cy, 48, turn),
      COVER.leaf,
      `<g fill="${COVER.blossom}">${petals(cx, cy, 48, turn)}</g>${heart(cx, cy, 48, COVER.heart)}`,
    )
  const cover = [
    rule(52, 9),
    rule(76, 4),
    `<g fill="${COVER.gold}">${[
      [676, 112, 18],
      [858, 182, 26],
      [930, 300, 13],
      [896, 600, 17],
      [150, 700, 15],
      [212, 820, 20],
      [830, 790, 13],
    ]
      .map(([x, y, r]) => star(x, y, r))
      .join('')}</g>`,
    cornerBlossom(150, 886, 0.3),
    cornerBlossom(874, 886, 1.1),
  ].join('')

  // --- Somi ---
  // wings at the temples: three cream feathers fanning up and out, lilac at the tips (mirrored by hand, not by a
  // transform, so both shadows still fall down and to the right)
  const wing = (side) => {
    const root = [C + side * 248, 420]
    const feathers = [
      [18, 105, 36],
      [45, 105, 36],
      [72, 90, 30],
    ].map(([deg, rx, ry]) => {
      const a = (deg * Math.PI) / 180
      const dir = [side * Math.cos(a), -Math.sin(a)]
      const at = (k) => [f(root[0] + dir[0] * rx * k), f(root[1] + dir[1] * rx * k)]
      const turn = f(side > 0 ? -deg : deg)
      return {
        shape: `<ellipse cx="${at(0.7)[0]}" cy="${at(0.7)[1]}" rx="${rx}" ry="${ry}" transform="rotate(${turn} ${at(0.7).join(' ')})"/>`,
        tip: `<ellipse cx="${at(1.32)[0]}" cy="${at(1.32)[1]}" rx="${f(rx * 0.36)}" ry="${f(ry * 0.7)}" transform="rotate(${turn} ${at(1.32).join(' ')})"/>`,
      }
    })
    return piece(
      feathers.map((x) => x.shape).join(''),
      SOMI.tung,
      `<g fill="${SOMI.featherTip}">${feathers.map((x) => x.tip).join('')}</g>`,
    )
  }

  // curls behind the head, hanging to the jaw at the sides
  let hair = ell(0, HEAD_Y + 0.06, 1.12, 1.04)
  for (let i = 0; i <= 8; i += 1) {
    const a = Math.PI * (-0.12 + (i / 8) * 1.24)
    hair += ell(Math.cos(a) * 1.04, HEAD_Y + 0.06 + Math.sin(a) * 1.0, 0.3, 0.28)
  }
  hair += ell(-0.98, 3.06, 0.27, 0.32) + ell(0.98, 3.06, 0.27, 0.32)
  const curlPrints = `<g fill="${SOMI.curl}">${[
    [-0.86, 3.9],
    [0.9, 3.92],
    [-0.2, 4.34],
    [0.42, 4.32],
    [-1.02, 3.4],
    [1.04, 3.42],
  ]
    .map(([x, y]) => ell(x, y, 0.1, 0.07, x * 0.6))
    .join('')}</g>`

  // fast asleep: closed eyes as soft lash curves with three lashes hanging from each, blush, a small round mouth
  const eyes = [-0.33, 0.35]
    .map((ex) => {
      const r = L(0.15)
      const cx = X(ex)
      const cy = Y(3.42 + 0.15 * 0.35)
      const lid = `<path d="M${f(cx - r * 1.05)} ${cy}A${f(r * 1.05)} ${f(r * 0.78)} 0 0 0 ${f(cx + r * 1.05)} ${cy}A${f(r * 1.05)} ${f(r * 0.4)} 0 0 1 ${f(cx - r * 1.05)} ${cy}Z"/>`
      const lashes = [-0.7, 0, 0.7].map((k) => ell(ex + k * 0.135, 3.42 - 0.063 + Math.abs(k) * 0.018, 0.022, 0.055, k * 0.5))
      return lid + lashes.join('')
    })
    .join('')
  const face = [
    `<g fill="${SOMI.curl}">${eyes}</g>`,
    `<g fill="${SOMI.blush}">${ell(-0.56, 3.16, 0.17, 0.085)}${ell(0.58, 3.16, 0.17, 0.085)}</g>`,
    `<g fill="${SOMI.mouth}">${ell(0.02, 3.06, 0.075, 0.05)}</g>`,
  ].join('')

  // the crown: six leaves, then five tung blossoms along the top of the curls
  let crownLeaves = ''
  for (let i = 0; i < 6; i += 1) {
    const a = Math.PI * (0.16 + (i / 5) * 0.68)
    crownLeaves += ell(Math.cos(a) * 1.06, HEAD_Y + 0.1 + Math.sin(a) * 0.98, 0.2, 0.09, a + Math.PI / 2)
  }
  const crownBlossoms = []
  for (let i = 0; i < 5; i += 1) {
    const a = Math.PI * (0.2 + (i / 4) * 0.6)
    const cx = X(Math.cos(a) * 1.04)
    const cy = Y(HEAD_Y + 0.12 + Math.sin(a) * 0.98)
    crownBlossoms.push(piece(petals(cx, cy, L(0.25), i * 0.7), SOMI.tung, heart(cx, cy, L(0.25), SOMI.tungHeart)))
  }

  // the poppy held in both hands: a stem up beside the face, a red flower with a dark heart under the chin
  const P = [-0.26, 1.58] // the poppy's own origin in Somi's units
  const pp = (x, y, rx, ry, rot = 0) => ell(P[0] + x, P[1] + y, rx, ry, rot)
  const poppyPetals = pp(-0.24, 1.1, 0.25, 0.21, 0.4) + pp(0.12, 1.12, 0.25, 0.21, -0.4) + pp(-0.06, 1.24, 0.27, 0.21)
  let stamens = ''
  for (let i = 0; i < 5; i += 1) stamens += pp(-0.05 + Math.cos(i * 1.26) * 0.12, 1.12 + Math.sin(i * 1.26) * 0.11, 0.03, 0.03)

  const somi = [
    wing(-1),
    wing(1),
    // the chiton, a bell from the shoulders running past the bottom edge, with its folds
    piece(
      poly([
        [-1.3, -1.2],
        [1.3, -1.2],
        [0.64, 2.62],
        [-0.64, 2.62],
      ]) +
        ell(-0.56, 2.48, 0.34, 0.26) +
        ell(0.56, 2.48, 0.34, 0.26),
      SOMI.robe,
      `<g fill="${SOMI.fold}">${ell(-0.48, 1.25, 0.05, 0.78, -0.1)}${ell(0.02, 1.1, 0.05, 0.82)}${ell(0.5, 1.2, 0.05, 0.74, 0.12)}</g>`,
    ),
    // the stole over one shoulder, printed with stars
    piece(
      poly([
        [-0.74, 2.66],
        [-0.22, 2.7],
        [1.04, 1.28],
        [1.0, 0.7],
        [0.56, 0.78],
        [-0.2, 1.86],
      ]),
      SOMI.stole,
      `<g fill="${T.light}">${[
        [-0.42, 2.35, 0.1],
        [0.2, 1.72, 0.12],
        [0.72, 1.12, 0.1],
        [0.05, 2.12, 0.06],
        [0.62, 1.5, 0.06],
      ]
        .map(([x, y, r]) => star(X(x), Y(y), L(r)))
        .join('')}</g>`,
    ),
    piece(ell(0, 2.66, 0.2, 0.16), SOMI.skin),
    piece(hair, SOMI.hair, curlPrints),
    piece(ell(0, HEAD_Y - 0.1, 0.86, 0.8), SOMI.skin, face),
    // the fringe over the forehead
    piece(ell(-0.48, 4.12, 0.38, 0.25, 0.32) + ell(0.06, 4.22, 0.42, 0.25) + ell(0.54, 4.1, 0.36, 0.23, -0.32), SOMI.hair, curlPrints),
    piece(crownLeaves, SOMI.leaf),
    ...crownBlossoms,
    // sleeves folded in toward the chest, gold at the cuffs, two small hands round the poppy's stem
    piece(ell(-0.6, 2.02, 0.21, 0.44, 0.8), SOMI.sleeve, `<g fill="${T.light}">${ell(-0.33, 1.8, 0.1, 0.17, 0.8)}</g>`),
    piece(ell(0.6, 2.0, 0.21, 0.44, -0.8), SOMI.sleeve, `<g fill="${T.light}">${ell(0.33, 1.78, 0.1, 0.17, -0.8)}</g>`),
    piece(
      poly([
        [P[0] + 0.22, P[1]],
        [P[0] + 0.32, P[1]],
        [P[0], P[1] + 0.98],
        [P[0] - 0.1, P[1] + 0.95],
      ]) + pp(0.2, 0.42, 0.2, 0.08, 1.1),
      SOMI.stem,
    ),
    piece(ell(-0.15, 1.7, 0.14, 0.12) + ell(0.13, 1.68, 0.14, 0.12), SOMI.skin),
    piece(
      poppyPetals,
      T.accent,
      `<g fill="${SOMI.poppyLight}">${pp(-0.06, 1.24, 0.27, 0.21)}</g><g fill="${T.ink}">${pp(-0.05, 1.12, 0.09, 0.08)}</g><g fill="${T.light}">${stamens}</g>`,
    ),
  ].join('')

  const art = cover + piece(crescent(338, 380, 262, 112, -46, 236), COVER.moon) + somi
  const scaled =
    safeScale === 1 ? art : `<g transform="translate(${C} ${C}) scale(${safeScale}) translate(${-C} ${-C})">${art}</g>`

  let body = `<rect width="${SIZE}" height="${SIZE}" fill="${COVER.cloth}"/>${scaled}`
  if (corner > 0) {
    defs.push(`<clipPath id="sheet"><rect width="${SIZE}" height="${SIZE}" rx="${f(corner * SIZE)}"/></clipPath>`)
    body = `<g clip-path="url(#sheet)">${body}</g>`
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${SIZE} ${SIZE}"><defs>${defs.join('')}</defs>${body}</svg>\n`
}
