import * as THREE from 'three'
import { PaperPost, paperTextures, setPrintScale } from '../../vendor/papercraft/paperkit-3d.js'
import type { DeskWorld, DeskWorldFactory, HotspotId, HotspotRects, PickHit, ScreenRect, WorldState } from '../contract'
import { COVER_OPEN_MS } from '../timings'
import { createBokeh } from './bokeh'
import { createBook } from './book/book'
import { blendView, fitView, type View } from './camera'
import { COVER_FIGURE, bookCorners, bookToDesk, layoutFor, type DeskLayout, type Spot } from './deskLayout'
import { createDesk } from './desk/desk'
import { createMosquitoCoil } from './desk/mosquitoCoil'
import { createOwlLamp } from './desk/owlLamp'
import { createRecordCrate } from './desk/recordCrate'
import { createRetroFan } from './desk/retroFan'
import { TURNTABLE_EXTENT, createTurntable } from './desk/turntable'
import { projectHull, rectsChanged } from './hotspots'
import { NIGHT_LENS, createMood } from './mood'
import { NIGHT, STOCK } from './palette'
import { createStage } from './stage'
import { boxCorners, disposeTree, type Part } from './types'
import { PAGE, SCENE_LAYOUTS } from '../scenes/layouts'

// The soft-shadow patch and print scale are global to the page, and a running WebGL world cannot swap its modules:
// any edit under engine/ reloads the page instead of hot-updating.
if (import.meta.hot) import.meta.hot.accept(() => location.reload())

const toVectors = (points: ReadonlyArray<readonly [number, number, number]>) => points.map(([x, y, z]) => new THREE.Vector3(x, y, z))

/** A desk object's box, turned with it: x0..x1 and z0..z1 in its own frame, h tall. */
function footprint(spot: Spot, x0: number, x1: number, z0: number, z1: number, h: number): THREE.Vector3[] {
  const yaw = spot.yaw ?? 0
  const c = Math.cos(yaw)
  const s = Math.sin(yaw)
  return boxCorners(x0, 0, z0, x1, h, z1, THREE.Vector3).map((p) => p.set(spot.x + p.x * c + p.z * s, p.y, spot.z - p.x * s + p.z * c))
}

/** Every object that must be in frame, for the camera fit: the open book, and each desk object's footprint. */
function framePoints(layout: DeskLayout): THREE.Vector3[] {
  return [
    ...toVectors(bookCorners(layout, true)),
    ...footprint(layout.turntable, ...TURNTABLE_EXTENT),
    ...footprint(layout.crate, -6.4, 6.4, -2, 2, 5),
    ...footprint(layout.coil, -2.6, 2.6, -2.6, 2.6, 1),
    ...footprint(layout.fan, -2.3, 2.3, -1.5, 1.5, 6.8),
    ...footprint(layout.owl, -1.7, 1.7, -1.6, 1.6, 4.4),
  ]
}

/** The desk: the open book and everything you can touch, at the 45° the paper reads best from. */
function deskView(layout: DeskLayout, aspect: number): View {
  return fitView({ points: framePoints(layout), pitchDeg: layout.pitchDeg, yawDeg: 0, fov16x9: layout.fov16x9, margin: layout.margin }, aspect)
}

/**
 * The way in: closer and higher over the shut book and Somi asleep on it, from a little to one side, the way you come
 * up to a desk; the nearest of the desk's things stand round the frame's edges, out of focus.
 */
function coverView(layout: DeskLayout, aspect: number): View {
  const portrait = layout.kind !== 'landscape'
  return fitView(
    {
      points: toVectors(bookCorners(layout, false)),
      pitchDeg: layout.pitchDeg + 12,
      yawDeg: 7,
      fov16x9: layout.fov16x9,
      margin: portrait ? { x: 0.06, top: 0.24, bottom: 0.1 } : { x: 0.22, top: 0.2, bottom: 0.08 },
    },
    aspect,
  )
}

/** Where the lens focuses: the shut book's middle (Somi) on the way in, then the sleeper's place on the lower page. */
function focusPoint(layout: DeskLayout, k: number, out: THREE.Vector3) {
  const [x0, y0, z0] = bookToDesk(layout, 1.2, 1.6, PAGE.depth * 0.62)
  const [x1, y1, z1] = bookToDesk(layout, 0, 1.6, PAGE.depth * 0.6)
  return out.set(x0 + (x1 - x0) * k, y0 + (y1 - y0) * k, z0 + (z1 - z0) * k)
}

const smootherstep = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * t * (t * (t * 6 - 15) + 10)
}

/**
 * The papercraft night desk in three.js: the book, the turntable, the crate, the coil, the fan and the owl lamp, lit by
 * the moon and seen through the paper macro lens. It draws whatever WorldState it is given, reports where its
 * objects are on screen, and says what lies under a point.
 */
export const createDeskWorld: DeskWorldFactory = ({ container, initialState }): DeskWorld => {
  const stage = createStage(container)
  const { renderer } = stage
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(NIGHT.haze)

  const aspect0 = stage.size.width / stage.size.height
  let layout = layoutFor(aspect0)
  let views = { cover: coverView(layout, aspect0), desk: deskView(layout, aspect0) }
  let view = views.desk
  // 0: over the shut book; 1: the desk. The camera glides from one to the other while the cover opens.
  let glide = initialState.cover.phase === 'gone' ? 1 : 0
  const camera = new THREE.PerspectiveCamera(view.lens.fovY, aspect0, 5, 400)
  const eye = { position: new THREE.Vector3(), target: new THREE.Vector3() }
  // DEV: a close-up for art review, `__somiWorld.inspect('animal')`; null returns to the desk view
  let inspecting: { eye: THREE.Vector3; target: THREE.Vector3 } | null = null
  const placeCamera = () => {
    if (inspecting) {
      camera.fov = 30
      camera.aspect = stage.size.width / stage.size.height
      camera.updateProjectionMatrix()
      camera.position.copy(inspecting.eye)
      camera.lookAt(inspecting.target)
      camera.updateMatrixWorld()
      return
    }
    camera.fov = view.lens.fovY
    camera.aspect = stage.size.width / stage.size.height
    camera.updateProjectionMatrix()
    blendView(views.cover, views.desk, smootherstep(glide), eye)
    camera.position.copy(eye.position)
    camera.lookAt(eye.target)
    camera.updateMatrixWorld()
  }
  placeCamera()

  // Prints are tuned for ~35 px per world unit at the subject: a sharper screen prints finer (fixed once built)
  const pxPerUnit = (stage.size.height * renderer.getPixelRatio()) / (2 * view.position.distanceTo(view.target) * Math.tan(THREE.MathUtils.degToRad(view.lens.fovY / 2)))
  setPrintScale(THREE.MathUtils.clamp(pxPerUnit / 35.4, 1, 2.5))
  const paper = paperTextures(renderer, { color: STOCK, seed: 4, unitsPerTile: 5, fibres: 1.5, mottle: 0.08, normalStrength: 3 })
  const kit = { renderer, scene, paper, camera }

  const mood = createMood(scene)
  const post = new PaperPost(renderer, scene, camera, NIGHT_LENS)
  mood.attachPost(post)
  const applyLens = () => {
    post.setSize(stage.size.width, stage.size.height)
    post.bandScale = 1 / view.lens.tall
    post.magnify = view.lens.mag
  }
  applyLens()
  const bokeh = createBokeh(renderer, camera, post)
  bokeh.place(layout)

  const book = createBook(kit, mood.bookGlow)
  const parts: Part[] = [
    createDesk(kit),
    book,
    createTurntable(kit),
    createRecordCrate(kit),
    createMosquitoCoil(kit),
    createRetroFan(kit),
    createOwlLamp(kit, mood.lamp),
  ]
  for (const part of parts) {
    scene.add(part.root)
    part.place?.(layout)
  }

  let state = initialState
  for (const part of parts) part.apply?.(state, null)

  // ---- hotspots: projected after every frame, sent only when something moved ----
  const listeners = new Set<(rects: HotspotRects) => void>()
  let lastRects: HotspotRects | null = null
  const projectHotspots = () => {
    const canvasRect = stage.canvas.getBoundingClientRect()
    const rects = new Map<HotspotId, ScreenRect>()
    for (const part of parts) {
      if (!part.hulls) continue
      for (const [id, hull] of part.hulls(state)) {
        const rect = projectHull(hull, camera, canvasRect)
        if (rect) rects.set(id, rect)
      }
    }
    if (!rectsChanged(lastRects, rects)) return
    lastRects = rects
    for (const listener of listeners) listener(rects)
  }

  // ---- the loop ----
  const focus = new THREE.Vector3()
  let zen = state.status === 'zen' ? 1 : 0
  let lamp = state.lamp.on ? 1 : 0
  let time = 0
  let last = 0
  let running = false

  const frame = (dt: number) => {
    time += dt
    const zenGoal = state.status === 'zen' ? 1 : 0
    // Zen settles over 1.4 s; waking takes 0.6 s
    zen = state.reducedMotion ? zenGoal : THREE.MathUtils.clamp(zen + (zenGoal > zen ? dt / 1.4 : -dt / 0.6), Math.min(zen, zenGoal), Math.max(zen, zenGoal))
    const lampGoal = state.lamp.on ? 1 : 0
    lamp = state.reducedMotion ? lampGoal : THREE.MathUtils.clamp(lamp + Math.sign(lampGoal - lamp) * dt / 0.8, 0, 1)
    for (const part of parts) part.tick?.(dt, time)
    mood.set({ zen, lamp, book: book.glowLevel })
    const glideGoal = state.cover.phase === 'closed' ? 0 : 1
    if (glide !== glideGoal) {
      glide = state.reducedMotion ? glideGoal : THREE.MathUtils.clamp(glide + Math.sign(glideGoal - glide) * (dt / (COVER_OPEN_MS / 1000)), 0, 1)
      placeCamera()
    }
    if (inspecting) post.focus.copy(inspecting.target)
    else post.focus.copy(focusPoint(layout, smootherstep(glide), focus))
    post.render(time)
    bokeh.render(dt, { zen, reducedMotion: state.reducedMotion })
    projectHotspots()
  }

  const loop = (now: number) => {
    const dt = last ? Math.min(0.05, Math.max(0, (now - last) / 1000)) : 0
    last = now
    frame(dt)
  }
  const setRunning = (run: boolean) => {
    if (run === running) return
    running = run
    last = 0
    renderer.setAnimationLoop(run ? loop : null)
  }
  setRunning(state.motion === 'live')
  if (!running) frame(0)

  stage.onResize((width, height) => {
    const aspect = width / height
    const next = layoutFor(aspect)
    if (next !== layout) {
      layout = next
      for (const part of parts) part.place?.(layout)
      bokeh.place(layout)
    }
    views = { cover: coverView(layout, aspect), desk: deskView(layout, aspect) }
    view = views.desk
    placeCamera()
    applyLens()
    if (!running) frame(0)
  })
  stage.onContext((lost) => {
    setRunning(!lost && state.motion === 'live')
  })

  // ---- picking ----
  const raycaster = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  const pickRoots = parts.filter((part) => 'pickables' in part).map((part) => part.root)

  const world: DeskWorld = {
    setState(next) {
      if (next === state) return
      const prev = state
      state = next
      for (const part of parts) part.apply?.(state, prev)
      setRunning(state.motion === 'live')
      if (!running) frame(0)
    },
    pick(clientX, clientY): PickHit | null {
      const rect = stage.canvas.getBoundingClientRect()
      if (rect.width === 0 || rect.height === 0) return null
      ndc.set(((clientX - rect.left) / rect.width) * 2 - 1, -((clientY - rect.top) / rect.height) * 2 + 1)
      raycaster.setFromCamera(ndc, camera)
      // the nearest thing under the finger: a card standing in front of the sleeper hides it
      const hit = raycaster.intersectObjects(pickRoots, true)[0]
      for (let node: THREE.Object3D | null = hit?.object ?? null; node; node = node.parent) {
        const pick = node.userData.pick as PickHit | undefined
        if (pick) return pick
      }
      return null
    },
    onLayout(listener) {
      listeners.add(listener)
      if (lastRects) listener(lastRects)
      return () => listeners.delete(listener)
    },
    dispose() {
      setRunning(false)
      for (const part of parts) part.dispose?.()
      disposeTree(scene)
      bokeh.dispose()
      post.dispose()
      paper.map.dispose()
      paper.normalMap.dispose()
      stage.dispose()
      listeners.clear()
      const dev = window as { __somiWorld?: unknown }
      if (dev.__somiWorld === devHandle) delete dev.__somiWorld
    },
  }

  // A handle for development and the visual QA pass (screenshots, hotspot checks)
  const devHandle = {
    rects: () => (lastRects ? Object.fromEntries(lastRects) : {}),
    state: () => state,
    layout: () => layout,
    camera,
    scene,
    post,
    bokeh,
    /** What lies under a viewport point, as the book hotspot asks on a press. */
    pick: (clientX: number, clientY: number) => world.pick(clientX, clientY),
    /**
     * Shows the desk in a state the app is not in, for art review: `preview({ coil: { burnFraction: 0.4, lit: true } })`.
     * Each part's slice is merged over the current one; the app's next render puts its own state back.
     */
    preview(patch: { [K in keyof WorldState]?: Partial<WorldState[K]> }) {
      const next = { ...state } as Record<string, unknown>
      for (const [key, value] of Object.entries(patch)) {
        const current = next[key]
        next[key] = current && typeof current === 'object' && value && typeof value === 'object' ? { ...current, ...value } : value
      }
      world.setState(next as unknown as WorldState)
      return state
    },
    /** Frames a close-up: 'animal' (the sleeper), 'book' (the whole stage), 'somi' (on the cover), or null for the desk. */
    inspect(what: 'animal' | 'book' | 'somi' | null, { pitch = 24, distance = 0 } = {}) {
      if (!what) inspecting = null
      else if (what === 'somi') {
        const target = new THREE.Vector3(...bookToDesk(layout, COVER_FIGURE.x, 1.1 + COVER_FIGURE.height / 2, COVER_FIGURE.z))
        const a = THREE.MathUtils.degToRad(pitch)
        inspecting = { target, eye: target.clone().add(new THREE.Vector3(0, Math.sin(a), Math.cos(a)).multiplyScalar(distance || 16)) }
      } else {
        const animal = what === 'animal'
        const sceneId = state.book.sceneId
        const target = new THREE.Vector3(
          ...bookToDesk(layout, animal ? SCENE_LAYOUTS[sceneId].animal.x : 0, animal ? 2.7 : 3.6, animal ? SCENE_LAYOUTS[sceneId].animal.z : PAGE.depth * 0.45),
        )
        const d = distance || (animal ? 17 : 36)
        const a = THREE.MathUtils.degToRad(pitch)
        inspecting = { target, eye: target.clone().add(new THREE.Vector3(0, Math.sin(a) * d, Math.cos(a) * d)) }
      }
      placeCamera()
      return what
    },
  }
  if (import.meta.env.DEV) {
    Object.assign(window, { __somiWorld: devHandle })
    // the QA checks (silhouette, clipping cards, the dolphin's waterline) stay out of production builds
    void import('./devtools').then((tools) => Object.assign(devHandle, tools.devTools(renderer, scene, book)))
  }

  return world
}
