import { useEffect, type ReactNode } from 'react'

export interface ResponsiveOverlayProps {
  open: boolean
  onClose: () => void
  ariaLabel: string
  anchorAlign?: 'left' | 'center' | 'right'
  children: ReactNode
}

const ALIGN_CLASSES: Record<'left' | 'center' | 'right', string> = {
  left: 'md:left-0',
  center: 'md:left-1/2 md:-translate-x-1/2',
  right: 'md:right-0',
}

export function ResponsiveOverlay({
  open,
  onClose,
  ariaLabel,
  anchorAlign = 'right',
  children,
}: ResponsiveOverlayProps) {
  useEffect(() => {
    if (!open) return

    function handleKeyDown(event: KeyboardEvent): void {
      if (event.key === 'Escape') {
        event.stopPropagation()
        onClose()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [open, onClose])

  if (!open) return null

  return (
    <>
      <div
        data-testid="overlay-backdrop"
        aria-hidden="true"
        onClick={onClose}
        className="fixed inset-0 z-30 bg-[#080A0F]/60 md:bg-transparent"
      />
      <div
        role="dialog"
        aria-label={ariaLabel}
        onClick={(e) => e.stopPropagation()}
        className={`fixed inset-x-0 bottom-0 z-40 rounded-t-[24px] px-6 pt-3 pb-8 pb-safe md:inset-x-auto md:absolute md:bottom-[calc(100%+12px)] md:w-[320px] md:rounded-[20px] md:p-5 backdrop-blur-[28px] ${ALIGN_CLASSES[anchorAlign]}`}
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
