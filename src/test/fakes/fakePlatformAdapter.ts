import type { PlatformAdapter } from '../../platform/platformAdapter'

export class FakePlatformAdapter implements PlatformAdapter {
  readonly isDesktop: boolean
  minimizeWindowCalls = 0
  minimizeToTrayCalls = 0
  closeWindowCalls = 0
  systemSleepCalls = 0

  constructor(isDesktop = false) {
    this.isDesktop = isDesktop
  }

  minimizeWindow(): void {
    this.minimizeWindowCalls += 1
  }

  minimizeToTray(): void {
    this.minimizeToTrayCalls += 1
  }

  closeWindow(): void {
    this.closeWindowCalls += 1
  }

  requestSystemSleep(): void {
    this.systemSleepCalls += 1
  }
}
