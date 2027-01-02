interface NightOwlProps {
  open: boolean
  dim: boolean
  onToggle: () => void
}

/** The Hypnos wordmark opens the about dialog. */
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
      <img
        src="./icons/hypnos-64.png"
        srcSet="./icons/hypnos-128.png 2x, ./icons/hypnos-256.png 3x"
        width="64"
        height="64"
        alt=""
        draggable={false}
      />
      <span>Somi</span>
    </button>
  )
}
