interface NightOwlProps {
  open: boolean
  /** The lamp is switched off in Zen Mode, and the owl dozes. */
  dim: boolean
  onToggle: () => void
}

/**
 * A collared scops owl (領角鴞) on a paper night-light, drawn by the desk world: the way to the about sheet. It keeps
 * watch with round amber eyes that blink now and then; in Zen Mode the lamp goes out and it dozes too.
 */
export function NightOwl({ open, dim, onToggle }: NightOwlProps) {
  return (
    <button
      type="button"
      data-about-trigger="true"
      data-hotspot="owl"
      onClick={onToggle}
      aria-label="關於 Somi"
      aria-expanded={open}
      aria-controls={open ? 'somi-about' : undefined}
      aria-haspopup="dialog"
      className="somi-hotspot bt-owl"
      data-dim={dim ? 'true' : undefined}
    />
  )
}
