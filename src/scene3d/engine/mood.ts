import * as THREE from 'three'
import { PAPER_LIGHT, enableSoftShadows, paperLights, type LensOptions, type PaperLights, type PaperPost } from '../../vendor/papercraft/paperkit-3d.js'
import { NIGHT } from './palette'

/**
 * The night, as the papercraft skill measured it (harness MOODS.night): an even pale-blue moon from the left, navy
 * only in the deep shadows and far away. The one place the look of the world is written. Zen dims the room around the
 * book; the owl lamp is a warm pool of its own.
 */
const NIGHT_LIGHT = {
  key: '#c8d6ff',
  keyIntensity: 1.6,
  // from the left and a little toward the camera: card faces stay lit, shadows fall sideways where they show
  keyDir: [-0.78, 0.85, 0.55] as [number, number, number],
  fill: '#7890d0',
  fillIntensity: 0.7,
  fillDir: [0.45, 0.5, 1.0] as [number, number, number],
  sky: '#3a56b0',
  ground: '#22243a',
  skyIntensity: 0.85,
  // the shadow camera's box is baked into the soft-shadow patch on its first call: big enough for every layout
  shadowExtent: 34,
  distance: 100,
  mapSize: 4096,
}

/** Toward the moon from the desk (not normalised): the bokeh layer lights its dust along this beam. */
export const MOON_DIR: readonly [number, number, number] = NIGHT_LIGHT.keyDir

export const NIGHT_LENS: Partial<LensOptions> = {
  // depth of field: the book sharp, the far wall and window fully melted, the near desk only softened
  focusBand: 0.4,
  ramp: 0.34,
  maxBlur: 18,
  nearGain: 0.45,
  farGain: 1.6,
  // grade
  exposure: 0.95,
  tint: [0.98, 0.98, 1.03],
  saturation: 1.12,
  contrast: 1.18,
  greenDesat: 0.3,
  shadowTint: '#141c48',
  shadowLift: 0.04,
  aoTint: '#1e2a6a',
  edgeLineColor: '#8a86a8',
  // haze is measured along the ground from the focus: it starts past the nearest desk object, so only the wall goes navy
  haze: NIGHT.haze,
  hazeStart: 26,
  hazeEnd: 72,
  hazeAmount: 0.7,
  vignette: 0.14,
  vignetteColor: '#0a0c24',
}

export interface Mood {
  readonly lights: PaperLights
  readonly lamp: THREE.PointLight
  readonly bookGlow: THREE.PointLight
  /** zen: 0 awake .. 1 Zen; lamp: 0 off .. 1 on; book: how much light the book itself gives off, 0 .. 1. */
  set(levels: { zen: number; lamp: number; book: number }): void
  attachPost(post: PaperPost): void
}

const LAMP_POWER = 4.5
const BOOK_GLOW_POWER = 1.6

export function createMood(scene: THREE.Scene): Mood {
  const lights = paperLights(scene, { ...NIGHT_LIGHT, target: new THREE.Vector3(0, 0, -2) })
  PAPER_LIGHT.leak.value.set(NIGHT.leak)
  PAPER_LIGHT.wrap.value = 0.4
  enableSoftShadows(lights.key, { softness: 0.26, maxPenumbra: 1.4 })

  // Practical lights are made once, at full count: changing how many lights there are recompiles every material
  const lamp = new THREE.PointLight(NIGHT.lamp, LAMP_POWER, 12, 1)
  const bookGlow = new THREE.PointLight('#ffd9a8', BOOK_GLOW_POWER, 20, 1)
  scene.add(lamp, bookGlow)

  let post: PaperPost | null = null
  const base = { exposure: NIGHT_LENS.exposure ?? 0.95, vignette: NIGHT_LENS.vignette ?? 0.14 }

  return {
    lights,
    lamp,
    bookGlow,
    attachPost(next) {
      post = next
    },
    set({ zen, lamp: lampOn, book }) {
      const awake = 1 - zen
      lights.key.intensity = NIGHT_LIGHT.keyIntensity * (0.35 + 0.65 * awake)
      lights.fill.intensity = NIGHT_LIGHT.fillIntensity * (0.3 + 0.7 * awake)
      lights.sky.intensity = NIGHT_LIGHT.skyIntensity * (0.4 + 0.6 * awake)
      lamp.intensity = LAMP_POWER * lampOn
      // the book keeps its own glow: in Zen it is the one lit thing left on the desk
      bookGlow.intensity = BOOK_GLOW_POWER * book * (1 + 0.25 * zen)
      if (post) {
        post.o.exposure = base.exposure * (1 - 0.18 * zen)
        post.o.vignette = base.vignette + 0.16 * zen
        post.apply()
      }
    },
  }
}
