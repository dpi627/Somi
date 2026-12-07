import * as THREE from 'three'
import { paperMaterial } from '../../../vendor/papercraft/paperkit-3d.js'
import { WINDOW, type DeskLayout } from '../deskLayout'
import { greyBox, greyMaterial } from '../greybox'
import { NIGHT, TERRAZZO } from '../palette'
import type { Kit, Part } from '../types'

/**
 * The terrazzo desk top and the wall behind it, with the window the moon comes through (greybox: plain planes, a
 * frame and a pane of night sky; the printed terrazzo and the iron grille come with the backdrop pass). The moon and
 * the stars are not in this scene: they are lights the bokeh layer draws over the melted pane.
 */
export function createDesk(kit: Kit): Part {
  const root = new THREE.Group()
  root.name = 'desk'

  const tile = kit.paper.map.clone()
  tile.wrapS = THREE.RepeatWrapping
  tile.wrapT = THREE.RepeatWrapping
  tile.repeat.set(40, 40)
  tile.needsUpdate = true
  const top = new THREE.Mesh(
    new THREE.PlaneGeometry(200, 200),
    paperMaterial({ color: TERRAZZO.ground, map: tile }),
  )
  top.rotation.x = -Math.PI / 2
  top.receiveShadow = true
  root.add(top)

  const wall = new THREE.Mesh(new THREE.PlaneGeometry(200, 70), greyMaterial(kit, NIGHT.wall))
  wall.position.y = 35
  wall.receiveShadow = true
  root.add(wall)

  const window = new THREE.Group()
  const frameColor = '#4a4f5c'
  const { width: W, height: H } = WINDOW
  const pane = new THREE.Mesh(new THREE.PlaneGeometry(W, H), greyMaterial(kit, NIGHT.sky, NIGHT.skyLow, 0.45))
  pane.position.set(0, H / 2, 0.05)
  window.add(pane)
  for (const [w, h, x, y] of [
    [W + 1, 0.7, 0, -0.35],
    [W + 1, 0.7, 0, H],
    [0.7, H + 0.6, -(W + 0.3) / 2, 0],
    [0.7, H + 0.6, (W + 0.3) / 2, 0],
    [0.35, H, 0, 0],
  ] as const) {
    const bar = greyBox(kit, w, h, 0.5, frameColor)
    bar.position.set(x, y, 0.25)
    window.add(bar)
  }
  root.add(window)

  return {
    root,
    place(layout: DeskLayout) {
      wall.position.z = layout.wallZ
      window.position.set(layout.window.x, layout.window.sill, layout.wallZ + 0.02)
    },
    dispose() {
      tile.dispose()
    },
  }
}
