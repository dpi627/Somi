import { useRef, useState, type PointerEvent } from 'react'
import { clamp01 } from '../utils/colorAndMath'

/** A full turn of the knob, bottom-left to bottom-right, as on a hi-fi: -135° at 0, +135° at 1. */
export const KNOB_SWEEP_DEG = 270
/** Dragging this far (up or right) moves the knob from 0 to 1. */
export const KNOB_DRAG_PX = 160

/** The knob's pointer angle for a value. */
export function knobAngle(value: number): number {
  return -KNOB_SWEEP_DEG / 2 + clamp01(value) * KNOB_SWEEP_DEG
}

/**
 * The value after dragging from `startValue` by (dx, dy) screen pixels: up and right turn it up, down and left turn it
 * down, so a thumb can sweep it in whichever direction is comfortable. Rounded to whole percent.
 */
export function knobValueFromDrag(startValue: number, dx: number, dy: number, dragPx = KNOB_DRAG_PX): number {
  const delta = (dx - dy) / dragPx
  return Math.round(clamp01(startValue + delta) * 100) / 100
}

/** Pointer handling for a turn knob: drag to turn, with the pointer captured so the thumb can leave the knob. */
export function useRotaryKnob<T extends HTMLElement>(value: number, onChange: (next: number) => void) {
  const drag = useRef<{ pointerId: number; x: number; y: number; value: number } | null>(null)
  const [turning, setTurning] = useState(false)
  const valueRef = useRef(value)
  valueRef.current = value

  const end = (event: PointerEvent<T>) => {
    if (drag.current?.pointerId !== event.pointerId) return
    drag.current = null
    setTurning(false)
  }

  return {
    turning,
    handlers: {
      onPointerDown: (event: PointerEvent<T>) => {
        if (event.button !== 0 || event.isPrimary === false || drag.current) return
        drag.current = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, value: valueRef.current }
        setTurning(true)
        try {
          event.currentTarget.setPointerCapture?.(event.pointerId)
        } catch {
          // Synthetic pointer events carry no active browser pointer
        }
      },
      onPointerMove: (event: PointerEvent<T>) => {
        const start = drag.current
        if (!start || start.pointerId !== event.pointerId) return
        const next = knobValueFromDrag(start.value, event.clientX - start.x, event.clientY - start.y)
        if (next !== valueRef.current) onChange(next)
      },
      onPointerUp: end,
      onPointerCancel: end,
      onLostPointerCapture: end,
    },
  }
}
