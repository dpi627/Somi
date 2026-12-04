import { ABOUT_COPY } from '../data/copy'
import { ResponsiveOverlay, type OverlayPlacement } from './ResponsiveOverlay'

interface AboutModalProps {
  open: boolean
  onClose: () => void
  placement: Extract<OverlayPlacement, 'sheet' | 'modal'>
}

export function AboutModal({ open, onClose, placement }: AboutModalProps) {
  return (
    <ResponsiveOverlay
      id="somi-about"
      open={open}
      onClose={onClose}
      ariaLabel={ABOUT_COPY.title}
      closeLabel="關閉關於視窗"
      placement={placement}
      triggerSelector="[data-about-trigger]"
    >
      <div className="somi-about-content">
        <section>
          <p>{ABOUT_COPY.intro}</p>
        </section>
        <section>
          <h3>{ABOUT_COPY.acousticHeading}</h3>
          <p>{ABOUT_COPY.summary}</p>
        </section>
        <section>
          <h3>{ABOUT_COPY.shortcutsHeading}</h3>
          <ul className="somi-shortcuts">
            {ABOUT_COPY.shortcuts.map(({ keys, label }) => (
              <li key={keys}>
                <span>{label}</span>
                <kbd className="font-numeric">{keys}</kbd>
              </li>
            ))}
          </ul>
        </section>
        <section className="somi-disclaimer">
          <h3>{ABOUT_COPY.disclaimerHeading}</h3>
          <p>{ABOUT_COPY.disclaimer}</p>
        </section>
      </div>
    </ResponsiveOverlay>
  )
}
