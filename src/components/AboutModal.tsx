import { ABOUT_COPY } from '../data/copy'
import { ResponsiveOverlay, type OverlayPlacement } from './ResponsiveOverlay'

interface AboutModalProps {
  open: boolean
  onClose: () => void
  placement: Extract<OverlayPlacement, 'sheet' | 'modal'>
}

function HomeScreenGuide() {
  // iOS Safari exposes navigator.standalone in both the browser and the installed app.
  const standalone = 'standalone' in navigator ? navigator.standalone : undefined
  if (standalone === undefined && !/iPhone/.test(navigator.userAgent)) return null
  if (standalone || window.matchMedia?.('(display-mode: standalone)').matches) return null

  return (
    <section className="somi-home-screen">
      <img src="./icons/hypnos-apple-touch-180.png" width="54" height="54" alt="" />
      <div>
        <h3>{ABOUT_COPY.homeScreenHeading}</h3>
        <ol>
          {ABOUT_COPY.homeScreenSteps.map((step) => <li key={step}>{step}</li>)}
        </ol>
      </div>
    </section>
  )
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
        <HomeScreenGuide />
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
