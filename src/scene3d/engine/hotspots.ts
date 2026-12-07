import * as THREE from 'three'
import type { HotspotId, HotspotRects, ScreenRect } from '../contract'
import type { HotspotHull } from './types'

const _v = new THREE.Vector3()
const _view = new THREE.Vector3()

/** The viewport rectangle a hull covers, or null when it is behind the camera or wholly off screen. */
export function projectHull(hull: HotspotHull, camera: THREE.PerspectiveCamera, canvasRect: DOMRect): ScreenRect | null {
  let x0 = Infinity
  let x1 = -Infinity
  let y0 = Infinity
  let y1 = -Infinity
  let nearest = Infinity
  for (const point of hull.points) {
    _v.copy(point).applyMatrix4(hull.object.matrixWorld)
    _view.copy(_v).applyMatrix4(camera.matrixWorldInverse)
    if (_view.z > -camera.near) return null
    nearest = Math.min(nearest, -_view.z)
    _v.project(camera)
    x0 = Math.min(x0, _v.x)
    x1 = Math.max(x1, _v.x)
    y0 = Math.min(y0, _v.y)
    y1 = Math.max(y1, _v.y)
  }
  if (x1 < -1 || x0 > 1 || y1 < -1 || y0 > 1) return null
  const w = canvasRect.width
  const h = canvasRect.height
  const left = canvasRect.left + ((x0 + 1) / 2) * w
  const right = canvasRect.left + ((x1 + 1) / 2) * w
  const top = canvasRect.top + ((1 - y1) / 2) * h
  const bottom = canvasRect.top + ((1 - y0) / 2) * h
  return { left, top, width: right - left, height: bottom - top, depth: Math.max(0, nearest - (hull.nearer ?? 0)) }
}

/** True when the two sets differ by more than half a pixel anywhere, or name different hotspots. */
export function rectsChanged(a: HotspotRects | null, b: HotspotRects, tolerance = 0.5): boolean {
  if (!a || a.size !== b.size) return true
  for (const [id, rect] of b) {
    const old = a.get(id as HotspotId)
    if (!old) return true
    if (
      Math.abs(old.left - rect.left) > tolerance ||
      Math.abs(old.top - rect.top) > tolerance ||
      Math.abs(old.width - rect.width) > tolerance ||
      Math.abs(old.height - rect.height) > tolerance
    )
      return true
  }
  return false
}
