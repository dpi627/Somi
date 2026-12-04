interface NightOwlProps {
  open: boolean
  /** The lamp is switched off in Zen Mode, and the owl dozes. */
  dim: boolean
  onToggle: () => void
}

/**
 * A collared scops owl (領角鴞) on a paper bedside lamp: the way to the about sheet. It keeps watch with round amber eyes
 * that blink now and then; in Zen Mode the lamp goes out and it dozes too.
 */
export function NightOwl({ open, dim, onToggle }: NightOwlProps) {
  return (
    <button
      type="button"
      data-about-trigger="true"
      onClick={onToggle}
      aria-label="關於 Somi"
      aria-expanded={open}
      aria-controls={open ? 'somi-about' : undefined}
      aria-haspopup="dialog"
      className="bt-object bt-owl"
      data-dim={dim ? 'true' : undefined}
    >
      <svg viewBox="0 0 64 96" aria-hidden="true">
        <ellipse cx="34" cy="91" rx="22" ry="4" fill="#121735" opacity="0.45" />
        {/* the lamp: a pleated warm paper shade on a cedar stem */}
        <ellipse className="bt-lamp-pool" cx="32" cy="60" rx="30" ry="26" fill="#f2b55e" opacity="0.14" />
        <path d="M30 88L30 62L35 62L35 88Z" fill="#6b4329" className="pc-cut" />
        <ellipse cx="32.5" cy="88" rx="13" ry="3.6" fill="#8a5a3a" className="pc-cut" />
        <path className="bt-lamp-shade pc-cut" d="M18 62L24 40L42 40L48 62Q33 66 18 62Z" fill="#e9b872" filter="url(#pc-card)" />
        <path d="M26 41L23 62M33 40L33 64M40 41L43 62" stroke="#c98f4f" strokeWidth="1" opacity="0.7" />
        {/* the owl, perched on the shade */}
        <g transform="translate(33 26)">
          <path d="M-12 12C-15 -2 -10 -12 0 -12C10 -12 15 -2 12 12C8 16 -8 16 -12 12Z" fill="#8a7a66" className="pc-cut" />
          <path d="M-10 -9L-12 -17L-5 -11ZM10 -9L12 -17L5 -11Z" fill="#8a7a66" className="pc-cut" />
          <path d="M-10 -1C-10 -8 -5 -10 0 -7C5 -10 10 -8 10 -1C10 5 5 7 0 4C-5 7 -10 5 -10 -1Z" fill="#e6d0a0" />
          <g className="bt-owl-eyes">
            <circle cx="-4.6" cy="-2" r="3.4" fill="#f2b55e" />
            <circle cx="4.6" cy="-2" r="3.4" fill="#f2b55e" />
            <circle cx="-4.6" cy="-2" r="1.6" fill="#2b1d17" />
            <circle cx="4.6" cy="-2" r="1.6" fill="#2b1d17" />
          </g>
          <g className="bt-owl-sleep" fill="none" stroke="#2b1d17" strokeWidth="1.3" strokeLinecap="round">
            <path d="M-7.5 -2Q-4.6 0.5 -1.7 -2M1.7 -2Q4.6 0.5 7.5 -2" />
          </g>
          <path d="M-1.4 1.5L0 4L1.4 1.5Z" fill="#c9a27a" />
          <path d="M-6 8Q-4 10 -2 8M2 8Q4 10 6 8" stroke="#6b5c4a" strokeWidth="1" fill="none" />
          <path d="M-5 13L-5 15M5 13L5 15" stroke="#c9a27a" strokeWidth="1.6" strokeLinecap="round" />
        </g>
      </svg>
    </button>
  )
}
