export interface PlatformAdapter {
  readonly isDesktop: boolean
  minimizeWindow(): Promise<void> | void
  minimizeToTray(): Promise<void> | void
  closeWindow(): Promise<void> | void
  requestSystemSleep(): Promise<void> | void
}

export class WebAdapter implements PlatformAdapter {
  readonly isDesktop = false

  minimizeWindow(): void {}

  minimizeToTray(): void {}

  closeWindow(): void {}

  requestSystemSleep(): void {}
}

export function createWebAdapter(): PlatformAdapter {
  return new WebAdapter()
}
