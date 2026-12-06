import type { TrackId } from '../../../../types/somi'
import type { Kit } from '../../types'
import type { SceneCards } from '../sceneCards'
import { bambooRain } from './bambooRain'
import { cloudForest } from './cloudForest'
import { fireflyCreek } from './fireflyCreek'
import { PAGE, assembleScene, printedSheet, type SceneSpec } from './kit'
import { moonTide } from './moonTide'
import { starryPaddies } from './starryPaddies'

/** One spread per record. Adding a record: its layer plan in scenes/layouts.ts, its spread here. */
const SCENES: Record<TrackId, (kit: Kit) => SceneSpec> = {
  'cloud-forest': cloudForest,
  'firefly-creek': fireflyCreek,
  'moon-tide': moonTide,
  'bamboo-rain': bambooRain,
  'starry-paddies': starryPaddies,
}

/** Builds the spread of a record: its printed ground and sky, its cards on their folds, its sleeper and its life. */
export function buildScene(kit: Kit, id: TrackId): SceneCards {
  const spec = SCENES[id](kit)
  return assembleScene(spec, printedSheet(kit, PAGE.width, PAGE.depth, spec.ground), printedSheet(kit, PAGE.width, PAGE.backHeight, spec.sky))
}
