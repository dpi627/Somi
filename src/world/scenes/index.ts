import type { TrackId } from '../../types/somi'
import { BAMBOO_RAIN_SCENE } from './bambooRain'
import { CLOUD_FOREST_SCENE } from './cloudForest'
import { FIREFLY_CREEK_SCENE } from './fireflyCreek'
import { MOON_TIDE_SCENE } from './moonTide'
import { STARRY_PADDIES_SCENE } from './starryPaddies'
import type { SceneSpec } from './types'

/** The scene registry: one pop-up spread per record. A future day world adds its own spreads here, keyed the same way. */
export const SCENES: Record<TrackId, SceneSpec> = {
  'cloud-forest': CLOUD_FOREST_SCENE,
  'firefly-creek': FIREFLY_CREEK_SCENE,
  'moon-tide': MOON_TIDE_SCENE,
  'bamboo-rain': BAMBOO_RAIN_SCENE,
  'starry-paddies': STARRY_PADDIES_SCENE,
}

export type { SceneLayer, SceneSpec } from './types'
export { BOOK_H, BOOK_W, GUTTER_Y } from './types'
