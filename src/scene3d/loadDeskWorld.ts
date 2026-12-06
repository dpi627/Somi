import type { DeskWorldFactory } from './contract'

/**
 * Loads the three.js desk world on demand. Everything that imports three sits behind this one dynamic import, so the
 * first paint never waits for it and tests (which mock this module) never touch WebGL.
 */
export async function loadDeskWorld(): Promise<DeskWorldFactory> {
  const engine = await import('./engine/createDeskWorld')
  return engine.createDeskWorld
}
