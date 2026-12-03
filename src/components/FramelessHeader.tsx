import type { ReactNode } from 'react'
import type { PlatformAdapter } from '../platform/platformAdapter'

export interface FramelessHeaderProps {
  platform: PlatformAdapter
}

interface WindowControlSpec {
  label: string
  onPress: () => Promise<void> | void
  icon: ReactNode
}

/**
 * Renders the Phase 2 desktop frameless drag strip and minimalist monochrome window controls
 * inside the reserved 36px top breathing space. Renders null on Web (`isDesktop === false`).
 */
export function FramelessHeader({ platform }: FramelessHeaderProps) {
  if (!platform.isDesktop) {
    return null
  }

  const controls: readonly WindowControlSpec[] = [
    {
      label: '縮至系統匣',
      onPress: () => platform.minimizeToTray(),
      icon: (
        <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5">
          <path
            d="M3 10.5v2a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-2M8 2.5v6.5M5.5 6.5 8 9l2.5-2.5"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      ),
    },
    {
      label: '最小化',
      onPress: () => platform.minimizeWindow(),
      icon: (
        <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5">
          <path
            d="M3.5 8h9"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      ),
    },
    {
      label: '關閉',
      onPress: () => platform.closeWindow(),
      icon: (
        <svg aria-hidden="true" viewBox="0 0 16 16" fill="none" className="w-3.5 h-3.5">
          <path
            d="M4 4l8 8M12 4l-8 8"
            stroke="currentColor"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
        </svg>
      ),
    },
  ]

  return (
    <div
      data-testid="frameless-header"
      className="w-full h-9 min-h-[36px] flex items-center justify-between shrink-0"
    >
      <div
        data-tauri-drag-region=""
        data-testid="frameless-drag-region"
        className="flex-1 h-full"
      />
      <div className="flex items-center h-full pr-1">
        {controls.map((control) => (
          <button
            key={control.label}
            type="button"
            onClick={() => void control.onPress()}
            aria-label={control.label}
            title={control.label}
            className="w-11 h-11 min-w-[44px] min-h-[44px] flex items-center justify-center rounded-md opacity-35 hover:opacity-75 focus-visible:opacity-90 hover:bg-[rgba(220,224,234,0.08)] transition-opacity text-[rgba(220,224,234,0.85)] cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[rgba(220,224,234,0.28)]"
          >
            {control.icon}
          </button>
        ))}
      </div>
    </div>
  )
}
