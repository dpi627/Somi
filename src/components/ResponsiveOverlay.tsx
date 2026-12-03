import { useEffect, useRef, type ReactNode } from 'react'

export interface ResponsiveOverlayProps {
  open: boolean
  onClose: () => void
  ariaLabel: string
  children: ReactNode
}

/**
 * Renders a bottom sheet on mobile viewports and an upward-anchored frosted popover on desktop.
 */
export function ResponsiveOverlay({
  open,
  onClose,
  ariaLabel,
  children,
}: ResponsiveOverlayProps) {
  const onCloseRef = useRef(onClose)
  onCloseRef.current = onClose

  useEffect(() => {
    if (!open) return

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onCloseRef.current()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  if (!open) return null

  return (
    <>
      <div
        data-testid="overlay-backdrop"
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-30 md:z-10 bg-[#080A0F]/60 md:bg-transparent"
      />
      <div
        role="dialog"
        aria-label={ariaLabel}
        onClick={(e) => e.stopPropagation()}
        className="fixed inset-x-0 bottom-0 z-40 rounded-t-[24px] px-6 pt-3 pb-8 pb-safe md:inset-x-auto md:right-0 md:absolute md:bottom-[calc(100%+12px)] md:w-[320px] md:rounded-[20px] md:p-5 backdrop-blur-[28px]"
        style={{
          backgroundColor: 'rgba(22, 27, 40, 0.88)',
          border: '1px solid rgba(220, 224, 234, 0.08)',
        }}
      >
        <div
          aria-hidden="true"
          className="w-9 h-1 rounded-full mx-auto mb-5 md:hidden"
          style={{ backgroundColor: 'rgba(220, 224, 234, 0.18)' }}
        />
        {children}
      </div>
    </>
  )
}
