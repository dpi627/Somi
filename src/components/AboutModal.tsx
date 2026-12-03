import { useEffect, useId } from 'react'
import { ABOUT_COPY } from '../data/copy'

export interface AboutModalProps {
  open: boolean
  accentColor: string
  onClose: () => void
}

/**
 * Low-glare frosted dark glass modal displaying Somi acoustic principles,
 * desktop keyboard shortcuts, and the General Wellness non-medical disclaimer.
 */
export function AboutModal({ open, accentColor, onClose }: AboutModalProps) {
  const titleId = useId()

  useEffect(() => {
    if (!open) return

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
      }
    }

    function handleDocumentClick(event: MouseEvent): void {
      const target = event.target as Element | null
      if (!target) return
      if (
        target.closest(
          '[role="dialog"], [data-testid="about-backdrop"], [data-about-trigger="true"]',
        )
      ) {
        return
      }
      onClose()
    }

    document.addEventListener('keydown', handleKeyDown)
    document.addEventListener('click', handleDocumentClick)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.removeEventListener('click', handleDocumentClick)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6">
      <div
        data-testid="about-backdrop"
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 bg-[#080A0F]/72 backdrop-blur-[4px]"
      />

      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(event) => event.stopPropagation()}
        className="relative z-10 w-full max-w-[440px] max-h-[85dvh] overflow-y-auto rounded-[20px] p-6 backdrop-blur-[28px] text-[rgba(220,224,234,0.85)]"
        style={{
          backgroundColor: 'rgba(22, 27, 40, 0.88)',
          border: '1px solid rgba(220, 224, 234, 0.08)',
        }}
      >
        <div className="flex items-center justify-between gap-4 mb-4">
          <h2
            id={titleId}
            className="text-[15px] font-medium tracking-[0.06em] text-[rgba(220,224,234,0.85)]"
          >
            {ABOUT_COPY.title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="關閉關於視窗"
            className="w-11 h-11 min-w-[44px] min-h-[44px] -mr-2 rounded-full flex items-center justify-center text-[rgba(220,224,234,0.52)] hover:text-[rgba(220,224,234,0.85)] hover:bg-[rgba(220,224,234,0.06)] transition-colors cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(220,224,234,0.28)]"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 20 20"
              fill="none"
              className="w-[18px] h-[18px]"
            >
              <path
                d="M5.5 5.5 14.5 14.5M14.5 5.5l-9 9"
                stroke="currentColor"
                strokeWidth="1.5"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>

        <div className="flex flex-col gap-5">
          <section className="flex flex-col gap-1.5">
            <h3
              className="text-[12px] font-medium tracking-[0.06em]"
              style={{ color: accentColor }}
            >
              {ABOUT_COPY.acousticHeading}
            </h3>
            <p className="text-[13px] font-light leading-[1.7] text-[rgba(220,224,234,0.68)]">
              {ABOUT_COPY.summary}
            </p>
          </section>

          <section className="flex flex-col gap-2">
            <h3
              className="text-[12px] font-medium tracking-[0.06em]"
              style={{ color: accentColor }}
            >
              {ABOUT_COPY.shortcutsHeading}
            </h3>
            <ul className="grid grid-cols-1 gap-1.5">
              {ABOUT_COPY.shortcuts.map((shortcut) => (
                <li
                  key={shortcut.keys}
                  className="flex items-center justify-between gap-3 py-1 text-[13px]"
                >
                  <span className="font-light text-[rgba(220,224,234,0.68)]">
                    {shortcut.label}
                  </span>
                  <kbd
                    className="font-numeric px-2 py-0.5 rounded-md text-[11px] tracking-[0.04em] text-[rgba(220,224,234,0.82)] shrink-0"
                    style={{
                      backgroundColor: 'rgba(18, 22, 32, 0.72)',
                      border: '1px solid rgba(220, 224, 234, 0.14)',
                    }}
                  >
                    {shortcut.keys}
                  </kbd>
                </li>
              ))}
            </ul>
          </section>

          <section
            className="pt-4 flex flex-col gap-1.5"
            style={{ borderTop: '1px solid rgba(220, 224, 234, 0.08)' }}
          >
            <h3 className="text-[12px] font-medium tracking-[0.06em] text-[rgba(220,224,234,0.52)]">
              {ABOUT_COPY.disclaimerHeading}
            </h3>
            <p className="text-[12px] font-light leading-[1.65] text-[rgba(220,224,234,0.58)]">
              {ABOUT_COPY.disclaimer}
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
