import {
  BufferAttribute,
  CircleGeometry,
  Color,
  DirectionalLight,
  Group,
  HemisphereLight,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  Scene,
} from 'three'
import { HOVER, onOpenBook, storybook } from '../../island/book'
import { CLASP_CORNERS, CLASP_TIP } from '../../island/clasp'
import { mix, smooth, stretch, towards } from '../../island/easing'
import { pageEffects } from '../../island/effects'
import { makeFriend, poseAt } from '../../island/friends'
import { albumProps, habitat } from '../../island/habitat'
import { DUST_MS, goldDust, pageLight, stirAt } from '../../island/stir'
import { group, release, toys } from '../../island/toys'
import type { DeskWorldFactory, HotspotRects, ScreenRect, WorldState } from '../contract'
import { COVER_CLOSE_MS, COVER_OPEN_MS, DOZE_MS, PAGE_FOLD_MS, WAKE_MS } from '../timings'
import { createStage } from './stage'

/** World units the open book needs: its turned left corner, across to the end of the clasp. */
const OPEN = { left: 5.48, right: CLASP_TIP + 0.1, height: 7.25 }
/** And the shut one, standing up. */
const SHUT = { width: 5.3, height: 6.15 }
/** Where the main friend sits on the page. */
const SEAT = { x: 0.43, y: 0.51, z: 0.58, size: 1.38 }

function contactShadow(x: number, z: number, width: number, y: number) {
  const shape = new CircleGeometry(1, 32)
  const colors = new Float32Array(shape.attributes.position.count * 4)
  const color = new Color('#603619')
  for (let i = 0; i < shape.attributes.position.count; i++) {
    colors.set([color.r, color.g, color.b, i === 0 ? 0.45 : 0], i * 4)
  }
  shape.setAttribute('color', new BufferAttribute(colors, 4))
  const shadow = new Mesh(shape, new MeshBasicMaterial({ transparent: true, vertexColors: true, depthWrite: false }))
  shadow.rotation.x = -Math.PI / 2
  shadow.scale.set(width, width * 0.7, 1)
  shadow.position.set(x, y, z)
  return shadow
}

function spread(state: WorldState) {
  const { island, book } = state
  const root = new Group()
  const main = makeFriend(book.sceneId)
  const buddy = makeFriend(island.friend)
  const props = albumProps(book.sceneId)
  root.add(habitat(book.sceneId, island), props.root, main.root, buddy.root)
  main.root.position.set(SEAT.x, SEAT.y, SEAT.z)
  main.root.scale.setScalar(SEAT.size)
  main.root.rotation.y = -0.17
  buddy.root.position.set(-1.28, 0.5, 1.12)
  buddy.root.rotation.y = 0.38
  buddy.root.scale.setScalar(0.95)
  if (island.crowned) {
    const crown = group(buddy.head, 0, 0.483, 0.46)
    crown.rotation.x = 0.226
    const t = toys()
    t.tube(crown, '#ffa819', 0, 0, 0, 0.235, 0.125)
    for (let i = 0; i < 5; i++)
      t.orb(crown, '#ffcd16', 0.19 * Math.cos(i * 1.257), 0.07, 0.19 * Math.sin(i * 1.257), 0.075, 0.133, 0.075)
    t.bake(crown)
  }
  root.traverse((o) => {
    if (o instanceof Mesh) o.castShadow = o.receiveShadow = true
  })
  const water = book.sceneId === 'moon-tide' || book.sceneId === 'firefly-creek'
  root.add(contactShadow(0.43, 0.62, 1.23, water ? 0.61 : 0.52), contactShadow(-1.28, 1.15, 0.84, 0.47))
  return { root, main, buddy, props }
}

function changed(a: WorldState, b: WorldState) {
  return (
    a.book.sceneId !== b.book.sceneId ||
    a.island.friend !== b.island.friend ||
    a.island.season !== b.island.season ||
    a.island.crowned !== b.island.crowned
  )
}

export const createDeskWorld: DeskWorldFactory = ({ container, area, initialState, onContext }) => {
  const stage = createStage(container, area)
  const { renderer, canvas } = stage
  let state = initialState
  const scene = new Scene()
  const camera = new OrthographicCamera(-6, 6, 4, -4, 0.1, 80)
  camera.position.set(0, 10.6, 20)
  camera.lookAt(HOVER)
  camera.updateMatrixWorld()
  const sky = new HemisphereLight('#fffaff', '#ffd6c1', 2)
  const sun = new DirectionalLight('#fff3d6', 2.45)
  sun.position.set(-5, 9, 5)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -6, right: 6, bottom: -6, top: 6, near: 1, far: 25 })
  sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.normalBias = 0.035
  sun.shadow.bias = -0.00025
  sun.shadow.radius = 7
  renderer.shadowMap.autoUpdate = false
  const rim = new DirectionalLight('#ffe6b9', 1.42)
  rim.position.set(2, 4, -5)
  scene.add(sky, sun, rim)
  const book = storybook()
  const effects = pageEffects()
  let page = spread(state)
  book.root.add(effects.root, page.root)
  const hero = makeFriend('cloud-forest')
  hero.root.position.set(0, -1.17, 0.08)
  hero.root.scale.setScalar(1.56)
  hero.root.traverse((o) => {
    if (o instanceof Mesh) o.castShadow = true
  })
  book.face.add(hero.root)
  const light = pageLight()
  book.root.add(light.mesh)
  const dust = goldDust(camera.quaternion)
  scene.add(book.root, dust.root)

  let elapsed = 0,
    phaseStart = -PAGE_FOLD_MS
  let dirty = true,
    shadow = true,
    accumulated = 0
  /** How far the last stir of the shut book has run, in ms. The dust is still falling after the book has settled. */
  let stirred = DUST_MS
  /** What is on its way from 0 to 1 or back. */
  const at = { wake: 0, album: 0, rest: 0, shut: 0, lift: 0, press: 0 }
  type Motion = keyof typeof at
  /** Where each is heading, and how long the whole way takes there and back, in ms. */
  const goals = (): Record<Motion, readonly [goal: number, there: number, back: number]> => ({
    wake: [state.awake ? 1 : 0, WAKE_MS, DOZE_MS],
    album: [state.island.mode === 'focus' ? 1 : 0, WAKE_MS, WAKE_MS],
    rest: [state.status === 'completed' ? 1 : 0, DOZE_MS, DOZE_MS],
    shut: [state.book.phase === 'closed' && state.cover.phase !== 'opening' ? 1 : 0, COVER_CLOSE_MS, COVER_OPEN_MS],
    lift: [state.clasp.lifted ? 1 : 0, 200, 300],
    // Under the reader's finger the shut book lights up, and it stays lit while the cover opens.
    press: [state.cover.pressed || (state.cover.phase === 'opening' && at.shut > 0.3) ? 1 : 0, 220, 500],
  })
  const motions = Object.keys(at) as Motion[]
  for (const key of motions) at[key] = goals()[key][0]

  let layoutListener: ((rects: HotspotRects) => void) | undefined
  /** How the camera frames the open and the shut book: pixels per unit, and where HOVER falls on the screen. */
  let lying = { unit: 1, x: 0, y: 0 },
    standing = lying,
    view = canvas.getBoundingClientRect()
  /** Where a point of the open book falls on the screen, whatever the book is doing right now. */
  const onPage = (x: number, y: number, z: number) => {
    const p = onOpenBook(x, y, z).applyMatrix4(camera.matrixWorldInverse)
    return { x: lying.x + p.x * lying.unit, y: lying.y - p.y * lying.unit }
  }
  const centred = ({ unit, x, y }: typeof lying, width: number, height: number): ScreenRect => ({
    left: x - (width * unit) / 2,
    top: y - (height * unit) / 2,
    width: width * unit,
    height: height * unit,
  })
  const layout = () => {
    if (!layoutListener) return
    const strap = CLASP_CORNERS.map((corner) => onPage(...corner))
    const left = Math.min(...strap.map((p) => p.x))
    // Tall enough to hold the end of the strap when it lifts under the pointer.
    const top = Math.min(...strap.map((p) => p.y)) - lying.unit * 0.55
    layoutListener(
      new Map([
        ['book', centred(lying, 10.9, 6.95)],
        ['cover', centred(standing, SHUT.width, SHUT.height)],
        [
          'clasp',
          {
            left,
            top,
            width: Math.max(...strap.map((p) => p.x)) - left,
            height: Math.max(...strap.map((p) => p.y)) + 8 - top,
          },
        ],
      ]),
    )
  }
  const measure = () => {
    view = canvas.getBoundingClientRect()
    const page = area.getBoundingClientRect()
    // Never zero, even in a window too small to leave the book any room.
    const fit = (...sizes: number[]) => Math.max(1, Math.min(...sizes))
    const unit = fit(page.width / (OPEN.left + OPEN.right), page.height / OPEN.height)
    // The clasp reaches out on the right. On a narrow screen the book moves over to make room for it.
    const over = Math.max(0, OPEN.right * unit - page.width / 2)
    lying = { unit, x: page.left + page.width / 2 - over, y: page.top + page.height / 2 }
    standing = {
      unit: fit((view.width * 0.9) / SHUT.width, (view.height * 0.8) / SHUT.height),
      x: view.left + view.width / 2,
      y: view.top + view.height / 2,
    }
    dirty = true
    layout()
  }
  const aim = (near: number) => {
    const unit = mix(lying.unit, standing.unit, near)
    const x = mix(lying.x, standing.x, near)
    const y = mix(lying.y, standing.y, near)
    camera.left = (view.left - x) / unit
    camera.right = (view.right - x) / unit
    camera.top = (y - view.top) / unit
    camera.bottom = (y - view.bottom) / unit
    camera.updateProjectionMatrix()
  }
  measure()
  stage.onResize(measure)
  let retired = false
  const retireScene = () => {
    if (retired) return
    retired = true
    release(scene)
    sun.shadow.dispose()
  }
  stage.onContext((lost) => {
    // Drop GPU references while they still belong to the lost context. On restore the
    // owner creates a new renderer, to which these buffers must never be submitted.
    if (lost) retireScene()
    onContext?.(lost)
  })

  function frame(dt: number) {
    accumulated += dt
    const reduced = state.reducedMotion
    const goal = goals()
    const turned = reduced ? 1 : stretch(performance.now() - phaseStart, 0, PAGE_FOLD_MS)
    const turning = state.book.phase === 'folding' && !reduced
    if (reduced) stirred = DUST_MS
    const moving = turning || turned < 1 || stirred < DUST_MS || motions.some((key) => at[key] !== goal[key][0])
    // Whatever changes place gets every frame. The slow idle life makes do with 25 a second, or 8 in the dark.
    const pace = moving ? 0 : state.status === 'zen' ? 0.12 : 1 / 25
    if (!dirty && (reduced || accumulated < pace)) return
    for (const key of motions) {
      const [end, there, back] = goal[key]
      at[key] = towards(at[key], end, reduced ? Infinity : accumulated, (end ? there : back) / 1000)
    }
    elapsed += accumulated
    if (stirred < DUST_MS) stirred += accumulated * 1000
    accumulated = 0
    const t = reduced ? 0 : elapsed
    const stir = stirAt(stirred)
    const glow = Math.max(stir.glow, smooth(at.press))
    const { rise, near } = book.pose(at.shut, { lift: at.lift, glow: at.shut && glow, rock: stir.rock * at.shut })
    aim(near)
    const progress = smooth(turned)
    const up = rise * (turning ? 1 - progress : progress)
    page.root.visible = up > 0.015
    page.root.scale.y = Math.max(0.001, up)
    effects.root.visible = up > 0.98
    book.turn.visible = rise === 1 && (turning || progress < 1)
    book.turn.rotation.z =
      state.book.turn === 1
        ? ((turning ? progress : 1 + progress) * Math.PI) / 2
        : ((turning ? 2 - progress : 1 - progress) * Math.PI) / 2
    if (page.root.visible) {
      effects.tick(state, t)
      page.main.tick(t, poseAt(at.wake, at.rest), state.turntable.spinning)
      page.buddy.tick(t, poseAt(at.wake), state.turntable.spinning)
      page.props.show(at.album)
    }
    if (near > 0) {
      hero.tick(t, { ...poseAt(0), eyes: Math.max(stir.eyes, smooth(at.press)) }, false)
      book.root.position.y += (0.075 * Math.sin(1.75 * t) + stir.hop) * near
    }
    light.tick(t, glow * near)
    dust.tick(stirred)
    // Only rebuild the shadow texture while the geometry changes.
    renderer.shadowMap.needsUpdate = shadow || moving
    shadow = moving
    renderer.render(scene, camera)
    dirty = false
  }
  function apply(next: WorldState) {
    // A DOM-only change (dial, countdown or record drag) must not wake the GPU.
    const rebuild = changed(next, state)
    const lighting = next.island.light !== state.island.light
    dirty ||=
      rebuild ||
      lighting ||
      next.status !== state.status ||
      next.island.mode !== state.island.mode ||
      next.reducedMotion !== state.reducedMotion ||
      next.motion !== state.motion ||
      next.book !== state.book ||
      next.clasp.lifted !== state.clasp.lifted ||
      next.cover.phase !== state.cover.phase ||
      next.cover.stirring !== state.cover.stirring ||
      next.cover.pressed !== state.cover.pressed
    if (rebuild) {
      release(page.root)
      page = spread(next)
      book.root.add(page.root)
      shadow = true
    }
    if (next.cover.stirring && !state.cover.stirring) stirred = 0
    const folding = next.book.phase === 'folding'
    if (
      next.book.sceneId !== state.book.sceneId ||
      folding !== (state.book.phase === 'folding') ||
      (folding && next.turntable.trackId !== state.turntable.trackId)
    )
      phaseStart = performance.now()
    state = next
    const night = state.island.light === 'night',
      dusk = state.island.light === 'dusk'
    sun.color.set(night ? '#b2ccff' : dusk ? '#ffc394' : '#fff3dc')
    sun.intensity = night ? 1.56 : 2.19
    sky.color.set(night ? '#b3b6fe' : '#fffaff')
    sky.intensity = night ? 1.32 : 1.71
    stage.setFrame(state.motion === 'still' ? null : frame)
  }
  apply(initialState)
  return {
    setState: apply,
    pick(x, y) {
      const friend = onPage(SEAT.x, SEAT.y + SEAT.size * (0.8 + 0.2 * at.wake), SEAT.z)
      const radius = Math.max(24, lying.unit * 1.09)
      return Math.hypot(x - friend.x, y - friend.y) <= radius ? { kind: 'animal', trackId: state.book.sceneId } : null
    },
    onLayout(fn) {
      layoutListener = fn
      layout()
      return () => {
        layoutListener = undefined
      }
    },
    dispose() {
      stage.setFrame(null)
      retireScene()
      stage.dispose()
    },
  }
}
