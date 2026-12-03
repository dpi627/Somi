import { useEffect, useRef } from 'react'

export interface UseClickOutsideOptions {
  active: boolean
  ignoreSelector: string
  onOutsideClick: () => void
}

/**
 * Invokes `onOutsideClick` when a document click lands outside elements matching `ignoreSelector`.
 */
export function useClickOutside({
  active,
  ignoreSelector,
  onOutsideClick,
}: UseClickOutsideOptions): void {
  const onOutsideClickRef = useRef(onOutsideClick)
  onOutsideClickRef.current = onOutsideClick

  useEffect(() => {
    if (!active) return

    function handleDocumentClick(event: MouseEvent): void {
      const target = event.target as Element | null
      if (!target || target.closest(ignoreSelector)) {
        return
      }
      onOutsideClickRef.current()
    }

    document.addEventListener('click', handleDocumentClick)
    return () => {
      document.removeEventListener('click', handleDocumentClick)
    }
  }, [active, ignoreSelector])
}
