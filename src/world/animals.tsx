/**
 * The five sleepers, each a Taiwan endemic animal drawn as a cute paper creature (papercraft creature recipe, back to
 * front: tail, body, legs, head, ears, pale cheek, printed eyes). Local origin = the centre of the ground contact.
 *
 * - `.pc-breath` is the chest card: it rises over 4 s and settles over 6 s while the music plays (the same
 *   BREATH constants the nature beds swell with).
 * - `.pc-eyes-open` / `.pc-eyes-closed` swap with the player state: half-awake while idle, asleep while playing.
 */

const INK = '#2b1d17'

function Eyes({ open, closed }: { open: [number, number][]; closed: [number, number][] }) {
  return (
    <>
      <g className="pc-eyes-open">
        {open.map(([x, y], i) => (
          <g key={i}>
            <ellipse cx={x} cy={y} rx="2.3" ry="2.6" fill={INK} />
            <circle cx={x - 0.7} cy={y - 0.9} r="0.75" fill="#f6ecd6" />
            {/* a heavy sleepy lid */}
            <path d={`M${x - 3.2} ${y - 1.2}Q${x} ${y - 3.6} ${x + 3.2} ${y - 1.2}`} stroke={INK} strokeWidth="1.3" fill="none" strokeLinecap="round" />
          </g>
        ))}
      </g>
      <g className="pc-eyes-closed" fill="none" stroke={INK} strokeWidth="1.5" strokeLinecap="round">
        {closed.map(([x, y], i) => (
          <path key={i} d={`M${x - 3.4} ${y - 0.6}Q${x} ${y + 2.6} ${x + 3.4} ${y - 0.6}`} />
        ))}
      </g>
    </>
  )
}

/** 台灣黑熊: curled up in a night cap under a Hakka floral blanket, the cream V on its chest. */
export function FormosanBlackBear() {
  return (
    <g className="pc-animal" data-animal="bear">
      <ellipse cx="2" cy="-1" rx="56" ry="5" fill="#121735" opacity="0.45" />
      <g className="pc-breath">
        <path d="M-50 0C-56 -26 -40 -50 -6 -52C30 -54 54 -36 54 -12C54 -4 50 0 44 0Z" fill="#2e2833" className="pc-cut" />
        <path d="M-30 -44C-14 -50 14 -50 32 -42C18 -46 -10 -46 -30 -44Z" fill="#433b4a" />
        {/* the blanket: 客家花布 with a cream hem */}
        <path d="M-4 0C-8 -18 2 -40 26 -42C44 -42 58 -28 56 -8C56 -3 54 0 50 0Z" fill="url(#pc-hakka)" className="pc-cut" />
        <path d="M-4 0C-7 -14 -2 -30 10 -38L13 -35C2 -27 -2 -14 0 0Z" fill="#efdcae" />
      </g>
      <ellipse cx="-30" cy="-3" rx="9" ry="5" fill="#2e2833" className="pc-cut" />
      {/* head */}
      <g transform="translate(-30 -30)">
        <circle cx="-14" cy="-19" r="8.5" fill="#2e2833" className="pc-cut" />
        <circle cx="12" cy="-22" r="8.5" fill="#2e2833" className="pc-cut" />
        <circle cx="-14" cy="-19" r="4" fill="#5a4652" />
        <path d="M-24 2C-26 -16 -14 -26 0 -26C16 -26 26 -14 24 2C22 14 10 18 0 18C-12 18 -22 14 -24 2Z" fill="#2e2833" className="pc-cut" />
        <ellipse cx="-4" cy="7" rx="11" ry="8" fill="#c9a27a" />
        <ellipse cx="-5" cy="3" rx="3.4" ry="2.4" fill={INK} />
        <path d="M-5 6V9M-9 10Q-5 13 -1 10" stroke={INK} strokeWidth="1.1" fill="none" strokeLinecap="round" />
        <circle cx="-17" cy="4" r="3.2" fill="#b4524a" opacity="0.35" />
        <circle cx="10" cy="3" r="3.2" fill="#b4524a" opacity="0.35" />
        <Eyes open={[[-12, -4], [6, -5]]} closed={[[-12, -3], [6, -4]]} />
        {/* the night cap, drooping over one ear, a cream pompom */}
        <path d="M-20 -14C-12 -32 12 -34 22 -16C14 -20 -8 -20 -20 -14Z" fill="#4f78b5" className="pc-cut" />
        <path d="M18 -20C28 -26 36 -18 40 -6L35 -5C32 -14 26 -18 20 -15Z" fill="#4f78b5" className="pc-cut" />
        <path d="M-21 -13C-10 -18 10 -19 22 -15L23 -12C10 -16 -10 -15 -20 -10Z" fill="#efdcae" />
        <circle cx="38" cy="-4" r="4.5" fill="#efdcae" className="pc-cut" />
      </g>
      {/* the V on the chest */}
      <path d="M-28 -6L-20 2L-10 -8L-13 -9L-20 -3L-25 -8Z" fill="#efdcae" />
    </g>
  )
}

/** 莫氏樹蛙: sitting on a creek stone under a taro-leaf umbrella, a small leaf for a blanket. */
export function MoltrechtTreeFrog() {
  return (
    <g className="pc-animal" data-animal="frog">
      <ellipse cx="0" cy="-1" rx="34" ry="4" fill="#121735" opacity="0.45" />
      {/* 姑婆芋 leaf held as an umbrella */}
      <path d="M14 -2C16 -30 18 -54 10 -70" stroke="#4f6b5a" strokeWidth="3.4" fill="none" strokeLinecap="round" />
      <path d="M-46 -60C-40 -86 -4 -98 26 -88C50 -80 62 -60 54 -50C34 -62 -20 -64 -46 -60Z" fill="#4f6b5a" className="pc-cut" />
      <path d="M-30 -66C-14 -82 18 -86 40 -70M6 -88L4 -64M-18 -82L-14 -64M26 -84L22 -64" stroke="#7d9671" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <g className="pc-breath">
        <path d="M-26 0C-30 -14 -22 -28 0 -29C22 -28 30 -14 26 0Z" fill="#78a35b" className="pc-cut" />
        <path d="M-14 0C-15 -10 -8 -17 0 -17C8 -17 15 -10 14 0Z" fill="#e6d79a" />
        {/* the leaf blanket */}
        <path d="M-24 0C-22 -10 -6 -14 10 -12C22 -10 28 -4 26 0Z" fill="#64806b" className="pc-cut" />
        <path d="M-20 -2C-6 -8 10 -8 22 -3" stroke="#9cb38a" strokeWidth="1.2" fill="none" />
      </g>
      <g transform="translate(0 -30)">
        <path d="M-22 6C-24 -6 -14 -14 0 -14C14 -14 24 -6 22 6C16 10 -16 10 -22 6Z" fill="#78a35b" className="pc-cut" />
        <circle cx="-11" cy="-12" r="7.5" fill="#78a35b" className="pc-cut" />
        <circle cx="11" cy="-12" r="7.5" fill="#78a35b" className="pc-cut" />
        <circle cx="-15" cy="3" r="3" fill="#e7948a" opacity="0.6" />
        <circle cx="15" cy="3" r="3" fill="#e7948a" opacity="0.6" />
        <path d="M-6 4Q0 7 6 4" stroke={INK} strokeWidth="1.2" fill="none" strokeLinecap="round" />
        <Eyes open={[[-11, -12], [11, -12]]} closed={[[-11, -11], [11, -11]]} />
      </g>
      <ellipse cx="-20" cy="-2" rx="6" ry="3" fill="#d27a4f" className="pc-cut" />
      <ellipse cx="20" cy="-2" rx="6" ry="3" fill="#d27a4f" className="pc-cut" />
    </g>
  )
}

/** 台灣白海豚: the pink Taiwanese humpback dolphin, floating asleep on the moonlit tide. */
export function TaiwanPinkDolphin() {
  return (
    <g className="pc-animal" data-animal="dolphin">
      <g className="pc-breath">
        <path d="M-60 -8C-50 -30 -10 -38 22 -30C42 -25 54 -16 58 -6C48 -10 30 -8 10 -4C-14 0 -40 0 -60 -8Z" fill="#e3a6a0" className="pc-cut" />
        <path d="M-50 -10C-30 -6 0 -6 30 -12C40 -14 50 -12 56 -8C44 -4 20 -2 -6 -2C-26 -2 -42 -4 -50 -10Z" fill="#f1c9bd" />
        <path d="M-6 -33C-2 -46 6 -50 14 -50C8 -44 8 -38 10 -32Z" fill="#d48f8b" className="pc-cut" />
        <circle cx="-26" cy="-22" r="1.8" fill="#c58884" />
        <circle cx="-12" cy="-28" r="1.4" fill="#c58884" />
        <circle cx="20" cy="-24" r="2" fill="#c58884" />
        <circle cx="34" cy="-19" r="1.3" fill="#c58884" />
      </g>
      {/* tail flukes resting on the water */}
      <path d="M56 -7C62 -16 72 -20 78 -18C72 -14 70 -10 72 -4C66 -6 60 -6 56 -7Z" fill="#d48f8b" className="pc-cut" />
      {/* beak and face */}
      <path d="M-58 -9C-66 -10 -74 -8 -76 -5C-70 -3 -64 -3 -56 -5Z" fill="#e3a6a0" className="pc-cut" />
      <path d="M-74 -5Q-66 -2 -58 -5" stroke={INK} strokeWidth="1" fill="none" strokeLinecap="round" />
      <circle cx="-48" cy="-11" r="3" fill="#d9817c" opacity="0.45" />
      <Eyes open={[[-50, -17]]} closed={[[-50, -16]]} />
    </g>
  )
}

/** 台灣藍鵲: the Taiwan blue magpie, tucked under a Meinong oil-paper umbrella in a little night cap. */
export function TaiwanBlueMagpie() {
  return (
    <g className="pc-animal" data-animal="magpie">
      <ellipse cx="0" cy="-1" rx="40" ry="4.5" fill="#121735" opacity="0.45" />
      {/* 美濃油紙傘: amber oiled paper, radial ribs, a painted blossom */}
      <g transform="translate(-6 -82) rotate(-12)">
        <path d="M0 0L2 86" stroke="#6b4329" strokeWidth="2.6" strokeLinecap="round" />
        <path d="M-58 8C-48 -26 48 -26 58 8C40 2 22 4 0 8C-22 4 -40 2 -58 8Z" fill="#d38a4a" className="pc-cut" />
        <path d="M-58 8C-40 2 -22 4 0 8C22 4 40 2 58 8C52 12 -52 12 -58 8Z" fill="#b4524a" />
        <path d="M0 -18L-58 8M0 -18L-30 5M0 -18L0 8M0 -18L30 5M0 -18L58 8" stroke="#8a5a3a" strokeWidth="0.9" opacity="0.7" />
        <circle cx="-22" cy="-6" r="5" fill="#efdcae" />
        <circle cx="-22" cy="-6" r="2" fill="#b4524a" />
        <circle cx="-14" cy="-2" r="3" fill="#efdcae" />
        <circle cx="0" cy="-18" r="2.4" fill="#6b4329" />
      </g>
      {/* the long tail with cream tips */}
      <path d="M14 -10C30 -6 52 4 66 2C68 0 66 -4 62 -4C48 -6 32 -14 18 -20Z" fill="#4f78b5" className="pc-cut" />
      <path d="M58 -4C62 -4 66 -2 66 1C63 2 60 1 57 0Z" fill="#efdcae" />
      <path d="M50 -5L52 0" stroke={INK} strokeWidth="2.2" />
      <g className="pc-breath">
        <path d="M-20 -6C-24 -24 -12 -40 6 -38C22 -36 26 -20 20 -6C14 0 -14 0 -20 -6Z" fill="#4f78b5" className="pc-cut" />
        <path d="M-12 -8C-12 -20 -4 -28 6 -26C0 -20 -2 -14 0 -6Z" fill="#c9d4e6" />
        <path d="M8 -30C18 -30 22 -20 18 -10C14 -16 10 -22 8 -30Z" fill="#3c5f99" />
      </g>
      <path d="M-6 0L-6 -6M4 0L4 -6" stroke="#b4524a" strokeWidth="2" strokeLinecap="round" />
      {/* head: ink-dark, red beak, a tiny striped cap */}
      <g transform="translate(-10 -46)">
        <circle cx="0" cy="0" r="12" fill="#2b2633" className="pc-cut" />
        <path d="M-11 2L-22 5L-11 7Z" fill="#b4524a" className="pc-cut" />
        <circle cx="-4" cy="5" r="2.4" fill="#b4524a" opacity="0.35" />
        <Eyes open={[[-3, -1]]} closed={[[-3, 0]]} />
        <path d="M-10 -6C-6 -20 10 -20 12 -6C4 -9 -4 -9 -10 -6Z" fill="#efdcae" className="pc-cut" />
        <path d="M-7 -11C-2 -13 4 -13 9 -11M-5 -15C-1 -16 4 -16 7 -15" stroke="#4f78b5" strokeWidth="1.4" fill="none" />
        <path d="M11 -7C16 -10 20 -6 20 0" stroke="#efdcae" strokeWidth="2.6" fill="none" strokeLinecap="round" />
        <circle cx="20" cy="1.5" r="2.8" fill="#b4524a" />
      </g>
    </g>
  )
}

/** 台灣穿山甲: the Formosan pangolin curled into a ball of shingled scales under a corner of Hakka cloth. */
export function FormosanPangolin() {
  return (
    <g className="pc-animal" data-animal="pangolin">
      <ellipse cx="0" cy="-1" rx="38" ry="4.5" fill="#121735" opacity="0.45" />
      <g className="pc-breath">
        <path d="M-32 -2C-38 -26 -18 -46 4 -46C26 -46 40 -28 36 -8C34 -2 30 0 24 0L-26 0Z" fill="url(#pc-scales)" className="pc-cut" />
        {/* the tail wrapped round to the front */}
        <path d="M24 0C34 -2 38 -12 32 -20C40 -14 42 -2 32 2C20 6 -10 4 -22 2Z" fill="#8a5a3a" className="pc-cut" />
        <path d="M2 -46C16 -46 30 -38 36 -24C26 -28 14 -40 2 -46Z" fill="url(#pc-hakka)" className="pc-cut" />
        <path d="M2 -46C14 -42 26 -34 34 -22L36 -25C28 -36 16 -44 2 -46Z" fill="#efdcae" />
      </g>
      {/* face tucked into the curl */}
      <g transform="translate(-22 -14)">
        <path d="M-14 4C-16 -6 -8 -12 0 -12C8 -12 12 -6 10 2C6 8 -10 9 -14 4Z" fill="#c9a27a" className="pc-cut" />
        <ellipse cx="-14" cy="3" rx="3" ry="2.2" fill="#d98f84" />
        <circle cx="-14" cy="2.6" r="0.9" fill={INK} />
        <circle cx="-4" cy="3" r="2.6" fill="#d98f84" opacity="0.5" />
        <Eyes open={[[-3, -3]]} closed={[[-3, -2]]} />
        <path d="M4 -10C6 -14 10 -14 10 -10Z" fill="#a8825e" />
      </g>
      <ellipse cx="-8" cy="-1" rx="6" ry="2.6" fill="#a8825e" className="pc-cut" />
    </g>
  )
}
