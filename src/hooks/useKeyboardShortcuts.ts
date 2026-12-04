import { useEffect, useRef } from 'react'
import type { ActivePanel } from '../types/somi'
import { isTextEditableTarget } from './keyboardTarget'

export const VOLUME_KEYBOARD_STEP = 0.05

export interface UseKeyboardShortcutsOptions {
  activePanel: ActivePanel
  onTogglePlayback: () => void
  onPrevTrack: () => void
  onNextTrack: () => void
  onStepVolume: (delta: number) => void
  onToggleMute: () => void
  onToggleZen: () => void
  onClosePanel: () => void
}

function isRangeInput(target: EventTarget | null): boolean {
  return target instanceof HTMLInputElement && target.type === 'range'
}

/** The record on the platter: Space there toggles playback once, through the global shortcut. */
function isPlatterButton(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest('[data-platter-button="true"]') !== null
}

function isOtherInteractiveControl(target: EventTarget | null): boolean {
  if (!(target instanceof Element) || isPlatterButton(target)) return false
  return target.closest('button, [role="button"], [role="switch"], a[href]') !== null
}

function isSpaceKey(event: KeyboardEvent): boolean {
  return event.code === 'Space' || event.key === ' '
}

/**
 * Registers global desktop keyboard shortcuts for playback, track cycling, volume, mute, Zen Mode, and panel dismissal.
 */
export function useKeyboardShortcuts(options: UseKeyboardShortcutsOptions): void {
  const optionsRef = useRef(options)
  optionsRef.current = options

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const current = optionsRef.current

      if (event.key === 'Escape') {
        if (current.activePanel !== 'none') {
          current.onClosePanel()
        }
        return
      }

      if (event.ctrlKey || event.metaKey || event.altKey) return
      if (isTextEditableTarget(event.target)) return

      if (isSpaceKey(event)) {
        if (event.repeat) return
        if (isOtherInteractiveControl(event.target)) return
        event.preventDefault()
        current.onTogglePlayback()
        return
      }

      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        if (isRangeInput(event.target)) return
        event.preventDefault()
        if (event.key === 'ArrowLeft') {
          current.onPrevTrack()
        } else {
          current.onNextTrack()
        }
        return
      }

      if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
        if (isRangeInput(event.target)) return
        event.preventDefault()
        current.onStepVolume(
          event.key === 'ArrowUp' ? VOLUME_KEYBOARD_STEP : -VOLUME_KEYBOARD_STEP,
        )
        return
      }

      const lowerKey = event.key.toLowerCase()
      if (lowerKey === 'm') {
        if (event.repeat) return
        event.preventDefault()
        current.onToggleMute()
        return
      }

      if (lowerKey === 'z') {
        if (event.repeat) return
        event.preventDefault()
        current.onToggleZen()
      }
    }

    const handleKeyUp = (event: KeyboardEvent) => {
      if (isSpaceKey(event) && isPlatterButton(event.target)) {
        event.preventDefault()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [])
}
