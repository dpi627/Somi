import { terrazzoChips } from './terrazzo'

/**
 * Shared SVG definitions, rendered once at the app root and referenced by id from every piece:
 *
 * - `pc-card`: a standing card. A soft cast shadow in the world's navy toward the lower right, the print, then a pale
 *   lip just inside the cut on the edges that face the moon (upper left) and nothing on the shaded side.
 * - `pc-card-far`: the same for distant cards (wider, fainter shadow, thinner lip).
 * - `pc-lift`: a loose piece lifted above the desk (a record, a sleeve): a larger gap to its shadow.
 * - Patterns printed on the pieces: Hakka floral cloth, terrazzo, the iron window grille, pangolin scales.
 *
 * All filters are static (no feTurbulence), so the browser rasterises each layer once.
 */

const TERRAZZO = terrazzoChips()

/** One Hakka peony: five round petals, a cream heart, two leaves. */
function Peony({ x, y, s, petal, heart }: { x: number; y: number; s: number; petal: string; heart: string }) {
  const petals = [0, 72, 144, 216, 288]
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-3 4C-10 8-14 4-15 1C-10 0-6 1-3 4Z" fill="#4f6b5a" />
      <path d="M3 4C9 9 14 6 15 3C10 1 6 2 3 4Z" fill="#64806b" />
      {petals.map((a) => (
        <ellipse key={a} cx="0" cy="-5" rx="4.4" ry="5.4" fill={petal} transform={`rotate(${a})`} />
      ))}
      <circle r="3.6" fill={heart} />
      <circle r="1.4" fill="#8c3a35" />
    </g>
  )
}

export function PaperDefs() {
  return (
    <svg aria-hidden="true" focusable="false" width="0" height="0" className="pc-defs">
      <defs>
        <filter id="pc-card" x="-8%" y="-8%" width="120%" height="125%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="2" result="blur" />
          <feOffset in="blur" dx="2.4" dy="3" result="off" />
          <feFlood floodColor="#121735" floodOpacity="0.6" />
          <feComposite in2="off" operator="in" result="shadow" />
          <feOffset in="SourceAlpha" dx="1.1" dy="1.1" result="shifted" />
          <feComposite in="SourceAlpha" in2="shifted" operator="out" result="lipMask" />
          <feFlood floodColor="#f6ecd6" floodOpacity="0.42" />
          <feComposite in2="lipMask" operator="in" result="lip" />
          <feMerge>
            <feMergeNode in="shadow" />
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="lip" />
          </feMerge>
        </filter>
        <filter id="pc-card-far" x="-8%" y="-8%" width="120%" height="125%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="3.2" result="blur" />
          <feOffset in="blur" dx="3" dy="4" result="off" />
          <feFlood floodColor="#121735" floodOpacity="0.45" />
          <feComposite in2="off" operator="in" result="shadow" />
          <feOffset in="SourceAlpha" dx="0.8" dy="0.8" result="shifted" />
          <feComposite in="SourceAlpha" in2="shifted" operator="out" result="lipMask" />
          <feFlood floodColor="#f6ecd6" floodOpacity="0.28" />
          <feComposite in2="lipMask" operator="in" result="lip" />
          <feMerge>
            <feMergeNode in="shadow" />
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="lip" />
          </feMerge>
        </filter>
        <filter id="pc-lift" x="-15%" y="-15%" width="140%" height="145%" colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceAlpha" stdDeviation="1.4" result="tight" />
          <feOffset in="tight" dx="1.5" dy="2" result="tightOff" />
          <feGaussianBlur in="SourceAlpha" stdDeviation="5" result="wide" />
          <feOffset in="wide" dx="5" dy="8" result="wideOff" />
          <feFlood floodColor="#121735" floodOpacity="0.55" />
          <feComposite in2="tightOff" operator="in" result="contact" />
          <feFlood floodColor="#121735" floodOpacity="0.35" />
          <feComposite in2="wideOff" operator="in" result="cast" />
          <feOffset in="SourceAlpha" dx="1" dy="1" result="shifted" />
          <feComposite in="SourceAlpha" in2="shifted" operator="out" result="lipMask" />
          <feFlood floodColor="#f6ecd6" floodOpacity="0.4" />
          <feComposite in2="lipMask" operator="in" result="lip" />
          <feMerge>
            <feMergeNode in="cast" />
            <feMergeNode in="contact" />
            <feMergeNode in="SourceGraphic" />
            <feMergeNode in="lip" />
          </feMerge>
        </filter>
        {/* Blur for the far ridges and the near foreground: the miniature's tilt-shift */}
        <filter id="pc-blur-far" x="-5%" y="-5%" width="110%" height="110%">
          <feGaussianBlur stdDeviation="1.4" />
        </filter>
        <filter id="pc-blur-near" x="-10%" y="-10%" width="120%" height="120%">
          <feGaussianBlur stdDeviation="4" />
        </filter>

        {/* 客家花布: red cloth, pink and cream peonies, green leaves */}
        <pattern id="pc-hakka" width="44" height="44" patternUnits="userSpaceOnUse">
          <rect width="44" height="44" fill="#b4524a" />
          <Peony x={11} y={12} s={0.9} petal="#e3a39c" heart="#efdcae" />
          <Peony x={33} y={33} s={0.75} petal="#efdcae" heart="#e3a39c" />
          <circle cx="34" cy="9" r="1.6" fill="#efdcae" />
          <circle cx="37" cy="13" r="1.1" fill="#4f78b5" />
          <circle cx="8" cy="34" r="1.4" fill="#4f78b5" />
          <circle cx="13" cy="38" r="1" fill="#efdcae" />
        </pattern>
        <pattern id="pc-hakka-small" href="#pc-hakka" patternTransform="scale(0.5)" />

        {/* 磨石子: a cool grey terrazzo desk */}
        <pattern id="pc-terrazzo" width="72" height="72" patternUnits="userSpaceOnUse">
          <rect width="72" height="72" fill="#465567" />
          {TERRAZZO.map((chip, i) => (
            <path key={i} d={chip.d} fill={chip.fill} />
          ))}
        </pattern>

        {/* 鐵窗花: an iron window grille, a quatrefoil in each square */}
        <pattern id="pc-grille" width="20" height="20" patternUnits="userSpaceOnUse">
          <g fill="none" stroke="#efdcae" strokeWidth="0.9" strokeOpacity="0.5">
            <rect x="0.5" y="0.5" width="19" height="19" />
            <path d="M10 2.5C13 6 13 7 10 10C7 7 7 6 10 2.5ZM10 17.5C7 14 7 13 10 10C13 13 13 14 10 17.5ZM2.5 10C6 7 7 7 10 10C7 13 6 13 2.5 10ZM17.5 10C14 13 13 13 10 10C13 7 14 7 17.5 10Z" />
          </g>
        </pattern>

        {/* Shingled scales for the pangolin */}
        <pattern id="pc-scales" width="9" height="7" patternUnits="userSpaceOnUse">
          <rect width="9" height="7" fill="#8a5a3a" />
          <path d="M0 7C0 3 4.5 2 4.5 2S9 3 9 7" fill="#a06d47" stroke="#5e3b24" strokeWidth="0.7" />
          <path d="M-4.5 3.5C-4.5 0 0 -1 0 -1S4.5 0 4.5 3.5M4.5 3.5C4.5 0 9 -1 9 -1S13.5 0 13.5 3.5" fill="none" stroke="#5e3b24" strokeWidth="0.7" />
        </pattern>
      </defs>
    </svg>
  )
}
