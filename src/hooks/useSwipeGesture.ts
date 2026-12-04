import { useEffect, useRef, type MouseEvent, type PointerEvent, type TouchEvent } from 'react'

export const SWIPE_THRESHOLD_PX = 48
export const TAP_SLOP_PX = 8

export interface SwipeGestureOptions {
  /** A plain tap or click (also keyboard activation, which arrives as a click). */
  onTap?: () => void
  onSwipePrev?: () => void
  onSwipeNext?: () => void
  /** Horizontal drag offset while a sideways swipe is in progress; null when it ends. */
  onDrag?: (dx: number | null) => void
}

interface GestureState {
  active: boolean
  source: 'pointer' | 'touch' | null
  pointerId: number | null
  startX: number
  startY: number
  moved: boolean
  axis: 'x' | 'y' | null
  suppressNextClick: boolean
  suppressTimer: ReturnType<typeof setTimeout> | null
}

/**
 * Tap versus sideways swipe on one element, for pointer and touch input alike: a swipe of at least 48 px left goes to
 * the next record, right to the previous one, and the click a swipe leaves behind is swallowed so it never toggles
 * playback by accident.
 */
export function useSwipeGesture<T extends HTMLElement>(options: SwipeGestureOptions) {
  const optionsRef = useRef(options)
  optionsRef.current = options
  const state = useRef<GestureState>({
    active: false,
    source: null,
    pointerId: null,
    startX: 0,
    startY: 0,
    moved: false,
    axis: null,
    suppressNextClick: false,
    suppressTimer: null,
  })

  useEffect(() => {
    const gesture = state.current
    return () => {
      if (gesture.suppressTimer !== null) clearTimeout(gesture.suppressTimer)
    }
  }, [])

  const clearSuppress = () => {
    const g = state.current
    if (g.suppressTimer !== null) {
      clearTimeout(g.suppressTimer)
      g.suppressTimer = null
    }
  }

  const armSuppress = () => {
    const g = state.current
    clearSuppress()
    g.suppressNextClick = true
    g.suppressTimer = setTimeout(() => {
      g.suppressNextClick = false
      g.suppressTimer = null
    }, 400)
  }

  const move = (x: number, y: number) => {
    const g = state.current
    const dx = x - g.startX
    const dy = y - g.startY
    if (!g.axis && Math.max(Math.abs(dx), Math.abs(dy)) > TAP_SLOP_PX) {
      g.moved = true
      g.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'
    }
    if (g.axis === 'x') optionsRef.current.onDrag?.(dx)
  }

  const reset = () => {
    const g = state.current
    g.active = false
    g.source = null
    g.pointerId = null
    if (g.axis === 'x') optionsRef.current.onDrag?.(null)
  }

  const complete = (x: number, y: number) => {
    const g = state.current
    move(x, y)
    const dx = x - g.startX
    const dy = y - g.startY
    const wasSwipe = g.axis === 'x' && Math.abs(dx) >= SWIPE_THRESHOLD_PX && Math.abs(dx) > Math.abs(dy)
    reset()
    if (g.moved) armSuppress()
    if (wasSwipe) {
      if (dx < 0) optionsRef.current.onSwipeNext?.()
      else optionsRef.current.onSwipePrev?.()
    }
  }

  const start = (source: 'pointer' | 'touch', x: number, y: number, pointerId: number | null) => {
    const g = state.current
    if (g.active) return false
    clearSuppress()
    g.suppressNextClick = false
    g.active = true
    g.source = source
    g.pointerId = pointerId
    g.startX = x
    g.startY = y
    g.moved = false
    g.axis = null
    return true
  }

  const cancel = (source: 'pointer' | 'touch') => {
    const g = state.current
    if (g.source !== source) return
    if (g.moved) armSuppress()
    reset()
  }

  return {
    onPointerDown: (event: PointerEvent<T>) => {
      if (event.isPrimary === false) {
        if (event.pointerType === 'touch') cancel('pointer')
        return
      }
      if (event.button !== undefined && event.button !== 0) return
      if (!start('pointer', event.clientX, event.clientY, event.pointerId ?? null)) return
      try {
        event.currentTarget.setPointerCapture?.(event.pointerId)
      } catch {
        // Synthetic pointer events carry no active browser pointer
      }
    },
    onPointerMove: (event: PointerEvent<T>) => {
      const g = state.current
      if (g.source === 'pointer' && g.pointerId === event.pointerId) move(event.clientX, event.clientY)
    },
    onPointerUp: (event: PointerEvent<T>) => {
      const g = state.current
      if (!g.active || g.source !== 'pointer') return
      if (g.pointerId !== null && event.pointerId !== g.pointerId) return
      complete(event.clientX, event.clientY)
    },
    onPointerCancel: (event: PointerEvent<T>) => {
      if (state.current.pointerId === event.pointerId) cancel('pointer')
    },
    onLostPointerCapture: (event: PointerEvent<T>) => {
      if (state.current.pointerId === event.pointerId) cancel('pointer')
    },
    onTouchStart: (event: TouchEvent<T>) => {
      if (event.touches.length !== 1) {
        cancel('touch')
        return
      }
      const touch = event.touches[0] ?? event.changedTouches[0]
      if (touch) start('touch', touch.clientX, touch.clientY, null)
    },
    onTouchMove: (event: TouchEvent<T>) => {
      const touch = event.touches[0]
      if (state.current.source === 'touch' && touch) move(touch.clientX, touch.clientY)
    },
    onTouchEnd: (event: TouchEvent<T>) => {
      const g = state.current
      if (!g.active || g.source !== 'touch') return
      const touch = event.changedTouches[0]
      if (touch) complete(touch.clientX, touch.clientY)
    },
    onTouchCancel: () => cancel('touch'),
    onClick: (event: MouseEvent<T>) => {
      const g = state.current
      if (g.suppressNextClick && event.detail > 0) {
        clearSuppress()
        g.suppressNextClick = false
        event.preventDefault()
        event.stopPropagation()
        return
      }
      optionsRef.current.onTap?.()
    },
  }
}
