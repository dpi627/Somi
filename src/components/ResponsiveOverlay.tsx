import { useEffect, useId, useLayoutEffect, useRef, useState, type PointerEvent, type ReactNode } from 'react'
import { useClickOutside } from '../hooks/useClickOutside'

export type OverlayPlacement = 'popover' | 'sheet' | 'modal'

interface ResponsiveOverlayProps {
  open: boolean
  onClose: () => void
  id?: string
  ariaLabel: string
  closeLabel?: string
  placement?: OverlayPlacement
  triggerSelector?: string
  children: ReactNode
}

const FOCUSABLE = 'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), a[href], [tabindex="0"]'
const DISMISS_DISTANCE = 72
const EXIT_MS = 180

export function ResponsiveOverlay({
  open,
  onClose,
  id,
  ariaLabel,
  closeLabel = '關閉面板',
  placement = 'popover',
  triggerSelector,
  children,
}: ResponsiveOverlayProps) {
  const titleId = useId()
  const [present, setPresent] = useState(open)
  const panelRef = useRef<HTMLDivElement>(null)
  const closeRef = useRef<HTMLButtonElement>(null)
  const onCloseRef = useRef(onClose)
  const drag = useRef<{ pointerId: number; y: number } | null>(null)
  onCloseRef.current = onClose
  const modal = placement !== 'popover'

  useEffect(() => {
    if (open) {
      setPresent(true)
    } else if (present) {
      const timeout = window.setTimeout(() => setPresent(false), EXIT_MS)
      return () => window.clearTimeout(timeout)
    }
  }, [open, present])

  useClickOutside({
    active: open && !modal,
    ignoreSelector: '[data-somi-panel], [data-somi-backdrop]' +
      (triggerSelector ? ', ' + triggerSelector : ''),
    onOutsideClick: onClose,
  })

  useLayoutEffect(() => {
    const panel = panelRef.current
    if (!open || !panel) return

    const previousFocus = document.activeElement
    const previousOverflow = document.body.style.overflow
    drag.current = null
    panel.removeAttribute('data-dragging')
    panel.style.removeProperty('--somi-sheet-drag')
    if (modal) document.body.style.overflow = 'hidden'
    closeRef.current?.focus({ preventScroll: true })

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        event.stopPropagation()
        onCloseRef.current()
        return
      }
      if (!modal) return
      event.stopPropagation()
      if (event.key !== 'Tab') return
      const controls = panel.querySelectorAll<HTMLElement>(FOCUSABLE)
      const first = controls[0]
      const last = controls[controls.length - 1]
      if (!first || !last) return
      const active = document.activeElement
      if (!panel.contains(active) || (event.shiftKey ? active === first : active === last)) {
        event.preventDefault()
        const next = event.shiftKey ? last : first
        next.focus()
      }
    }
    document.addEventListener('keydown', onKeyDown)

    return () => {
      if (modal) document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', onKeyDown)
      const focus = document.activeElement
      if (!modal && !panel.contains(focus) && focus !== document.body) return

      queueMicrotask(() => {
        const current = document.activeElement
        if (current !== document.body && !panel.contains(current)) return
        const trigger = triggerSelector ? document.querySelector<HTMLElement>(triggerSelector) : previousFocus
        if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({ preventScroll: true })
      })
    }
  }, [open, modal, triggerSelector])

  const startDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || event.isPrimary === false || drag.current) return
    drag.current = { pointerId: event.pointerId, y: event.clientY }
    panelRef.current?.setAttribute('data-dragging', '')
    event.currentTarget.setPointerCapture?.(event.pointerId)
  }

  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    const start = drag.current
    if (!start || start.pointerId !== event.pointerId) return
    const distance = Math.max(0, event.clientY - start.y)
    panelRef.current?.style.setProperty('--somi-sheet-drag', distance + 'px')
  }

  const finishDrag = (event: PointerEvent<HTMLDivElement>, completed: boolean) => {
    const start = drag.current
    if (!start || start.pointerId !== event.pointerId) return
    drag.current = null
    const panel = panelRef.current
    panel?.removeAttribute('data-dragging')
    if (completed && event.clientY - start.y >= DISMISS_DISTANCE) {
      onClose()
    } else {
      panel?.style.setProperty('--somi-sheet-drag', '0px')
    }
  }

  if (!open && !present) return null

  return (
    <div className="somi-overlay" data-placement={placement} data-open={open} inert={!open} aria-hidden={!open || undefined}>
      <div
        data-somi-backdrop=""
        data-testid={open ? (id === 'somi-about' ? 'about-backdrop' : 'overlay-backdrop') : undefined}
        aria-hidden="true"
        onClick={onClose}
        className="somi-overlay-backdrop"
      />
      <div
        ref={panelRef}
        id={id}
        data-somi-panel=""
        role={open ? 'dialog' : undefined}
        aria-modal={open && modal ? true : undefined}
        aria-labelledby={titleId}
        className="somi-panel"
      >
        {placement === 'sheet' && (
          <div
            className="somi-sheet-handle"
            data-sheet-handle=""
            aria-hidden="true"
            onPointerDown={startDrag}
            onPointerMove={moveDrag}
            onPointerUp={(event) => finishDrag(event, true)}
            onPointerCancel={(event) => finishDrag(event, false)}
            onLostPointerCapture={(event) => finishDrag(event, false)}
          >
            <span />
          </div>
        )}
        <div className="somi-panel-header">
          <h2 id={titleId}>{ariaLabel}</h2>
          <button ref={closeRef} type="button" aria-label={closeLabel} onClick={onClose} className="somi-control somi-panel-close">
            <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
              <path d="m5 5 10 10M15 5 5 15" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
            </svg>
          </button>
        </div>
        <div className="somi-panel-body">{children}</div>
      </div>
    </div>
  )
}
