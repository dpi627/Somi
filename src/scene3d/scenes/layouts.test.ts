import { describe, expect, it } from 'vitest'
import { TRACKS } from '../../data/tracks'
import { ANIMAL_KEY, PAGE, SCENE_LAYOUTS, TAG } from './layouts'

describe('scene layouts', () => {
  it('names a sleeper for every record', () => {
    expect(Object.keys(ANIMAL_KEY).sort()).toEqual(TRACKS.map((track) => track.id).sort())
    expect(new Set(Object.values(ANIMAL_KEY)).size).toBe(TRACKS.length)
  })

  it.each(TRACKS.map((track) => [track.id, SCENE_LAYOUTS[track.id]] as const))(
    '%s stands its cards far to near, each on its own fold line inside the page',
    (_id, layout) => {
      expect(layout.layers.length).toBeGreaterThanOrEqual(4)
      const folds = layout.layers.map((layer) => layer.hingeZ)
      for (let i = 1; i < folds.length; i += 1) expect(folds[i]).toBeGreaterThan(folds[i - 1])
      expect(folds[0]).toBeGreaterThan(0)
      expect(folds.at(-1)).toBeLessThan(PAGE.depth)
    },
  )

  it.each(TRACKS.map((track) => [track.id, SCENE_LAYOUTS[track.id]] as const))(
    '%s lays its sleeper on its own fold line and stands the tag clear beside it',
    (_id, layout) => {
      const sleepers = layout.layers.filter((layer) => layer.key === 'sleeper')
      expect(sleepers).toHaveLength(1)
      expect(sleepers[0].hingeZ).toBe(layout.animal.z)
      // an animal is about 6 units tall and up to ~9 long: the tag stands well to one side, still on the page
      expect(Math.abs(layout.tag.x - layout.animal.x)).toBeGreaterThanOrEqual(4.5)
      expect(Math.abs(layout.tag.x) + TAG.width / 2).toBeLessThanOrEqual(PAGE.width / 2)
      // the tag folds flat toward the reader with the rest of the page
      expect(layout.tag.z + TAG.height).toBeLessThanOrEqual(PAGE.depth - 0.2)
    },
  )
})
