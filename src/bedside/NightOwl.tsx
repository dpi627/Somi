interface NightOwlProps {
  open: boolean
  /** The lamp is switched off in Zen Mode, and the owl dozes. */
  dim: boolean
  onToggle: () => void
}

/** The sprouting wordmark opens the about dialog. */
export function NightOwl({ open, dim, onToggle }: NightOwlProps) {
  return (
    <button
      type="button"
      data-about-trigger="true"
      data-hotspot="owl"
      onClick={onToggle}
      aria-label="關於 Somi"
      title="關於 Somi"
      aria-expanded={open}
      aria-controls={open ? 'somi-about' : undefined}
      aria-haspopup="dialog"
      className="somi-hotspot bt-owl"
      data-dim={dim ? 'true' : undefined}
    >
      <span>Somi</span>
      <svg viewBox="0 0 35 24" aria-hidden="true">
        <path
          d="M15 21Q-3 22 3 3Q21 4 15 21M17 20Q15 0 33 4Q33 21 17 20"
          fill="#69ba55"
          stroke="#fffbe0"
          strokeWidth="3"
        />
      </svg>
    </button>
  )
}
