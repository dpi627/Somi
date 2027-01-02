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
  Vector3,
} from 'three'
import { pageEffects } from '../../island/effects'
import { binding, closedBook } from '../../island/book'
import { towards } from '../../island/easing'
import { makeFriend, poseAt } from '../../island/friends'
import { albumProps, habitat } from '../../island/habitat'
import { group, release, toys } from '../../island/toys'
import type { DeskWorldFactory, HotspotRects, WorldState } from '../contract'
import { COVER_REVEAL_MS, DOZE_MS, PAGE_FOLD_MS, WAKE_MS } from '../timings'
import { createStage } from './stage'

const smooth = (x: number) => x * x * (3 - 2 * x)
const fraction = (ms: number, length: number) => Math.min(1, Math.max(0, ms / length))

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
  main.root.position.set(0.43, 0.51, 0.58)
  main.root.scale.setScalar(1.38)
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

export const createDeskWorld: DeskWorldFactory = ({ container, initialState, onContext }) => {
  const stage = createStage(container)
  const { renderer, canvas } = stage
  let state = initialState
  const scene = new Scene()
  const camera = new OrthographicCamera(-6, 6, 4, -4, 0.1, 80)
  camera.position.set(0, 10.6, 20)
  camera.lookAt(0, 1, 0)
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
  const { book, turn } = binding()
  const effects = pageEffects()
  book.add(effects.root)
  book.rotation.y = -0.09
  let page = spread(state)
  book.add(page.root)
  const cover = closedBook()
  const hero = makeFriend('cloud-forest')
  hero.root.position.set(0.23, -1.03, 0.42)
  hero.root.scale.setScalar(1.39)
  cover.add(hero.root)
  cover.position.y = 1
  cover.rotation.order = 'YXZ'
  cover.rotation.set(-0.31, -0.28, 0.045)
  scene.add(book, cover)

  let elapsed = 0,
    phaseStart = -PAGE_FOLD_MS,
    coverStart = 0
  let dirty = true,
    shadow = true,
    accumulated = 0
  /** Where the friends, the album's props and the tired head are on their way, each from 0 to 1. */
  const goals = () => ({
    wake: state.awake ? 1 : 0,
    album: state.island.mode === 'focus' ? 1 : 0,
    rest: state.status === 'completed' ? 1 : 0,
  })
  const at = goals()
  let layoutListener: ((rects: HotspotRects) => void) | undefined
  const project = (target: Group, x: number, y: number, z: number) => {
    const ndc = target.localToWorld(new Vector3(x, y, z)).project(camera)
    const r = canvas.getBoundingClientRect()
    return { x: r.left + ((ndc.x + 1) * r.width) / 2, y: r.top + ((1 - ndc.y) * r.height) / 2 }
  }
  const scale = () => stage.size.width / (camera.right * 2)
  const layout = () => {
    if (!layoutListener) return
    const { left, top, width, height } = canvas.getBoundingClientRect()
    const px = scale()
    const ribbon = project(book, 2.85, -0.45, 3)
    const w = Math.min(width, px * 10.9)
    const h = Math.min(height, px * 6.95)
    layoutListener(
      new Map([
        ['book', { left: left + (width - w) / 2, top: top + (height - h) / 2, width: w, height: h }],
        [
          'cover',
          {
            left: left + (width - 4.6 * px) / 2,
            top: top + (height - 5.5 * px) / 2,
            width: 4.6 * px,
            height: 5.5 * px,
          },
        ],
        ['ribbon', { left: ribbon.x - 23, top: ribbon.y - 23, width: 46, height: 46 }],
      ]),
    )
  }
  const resize = (w: number, h: number) => {
    const unit = Math.min(w / (state.book.phase === 'closed' ? 6.4 : 10.95), h / 7.25)
    camera.right = w / (2 * unit)
    camera.top = h / (2 * unit)
    camera.left = -camera.right
    camera.bottom = -camera.top
    camera.updateProjectionMatrix()
    dirty = true
    layout()
  }
  resize(stage.size.width, stage.size.height)
  stage.onResize(resize)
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
    const settling = at.wake !== goal.wake || at.album !== goal.album || at.rest !== goal.rest
    // Changes of pose get every frame. The slow idle life around them makes do with 25, or 8 in the dark.
    const pace = settling ? 0 : state.status === 'zen' ? 0.12 : 1 / 25
    if (!dirty && (reduced || accumulated < pace)) return
    const step = reduced ? Infinity : accumulated
    elapsed += accumulated
    accumulated = 0
    at.wake = towards(at.wake, goal.wake, step, (goal.wake ? WAKE_MS : DOZE_MS) / 1000)
    at.album = towards(at.album, goal.album, step, WAKE_MS / 1000)
    at.rest = towards(at.rest, goal.rest, step, DOZE_MS / 1000)
    const now = performance.now()
    const t = reduced ? 0 : elapsed
    const opening = state.cover.phase === 'opening' && !reduced
    const closed = state.book.phase === 'closed'
    const turning = state.book.phase === 'folding' && !reduced
    const progress = reduced ? 1 : smooth(fraction(now - phaseStart, PAGE_FOLD_MS))
    cover.visible = closed
    book.visible = !closed
    if (closed) {
      const open = opening ? smooth(fraction(now - coverStart, COVER_REVEAL_MS)) : 0
      cover.position.y = 1 + 0.075 * Math.sin(1.75 * t)
      cover.rotation.y = -0.28 + open * 1.72 + (state.cover.pressed ? 0.17 : state.cover.stir ? 0.09 : 0)
      cover.scale.setScalar(1 - open * 0.8)
      hero.tick(t, poseAt(0), false)
    } else {
      const rise = turning ? 1 - progress : progress
      page.root.scale.y = Math.max(0.001, rise)
      page.root.visible = rise > 0.015
      turn.visible = turning || progress < 1
      turn.rotation.z =
        state.book.turn === 1
          ? ((turning ? progress : 1 + progress) * Math.PI) / 2
          : ((turning ? 2 - progress : 1 - progress) * Math.PI) / 2
      book.position.y = 0
      effects.root.visible = rise > 0.98
      effects.tick(state, t)
      page.main.tick(t, poseAt(at.wake, at.rest), state.turntable.spinning)
      page.buddy.tick(t, poseAt(at.wake), state.turntable.spinning)
      page.props.show(at.album)
    }
    // Only rebuild the shadow texture while the page geometry changes.
    renderer.shadowMap.needsUpdate = shadow || settling || turn.visible
    shadow = turn.visible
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
      next.cover.phase !== state.cover.phase ||
      next.cover.stir !== state.cover.stir ||
      next.cover.pressed !== state.cover.pressed
    if (rebuild) {
      release(page.root)
      page = spread(next)
      book.add(page.root)
      shadow = true
    }
    if (
      next.book.phase !== state.book.phase ||
      next.book.sceneId !== state.book.sceneId ||
      (next.book.phase === 'folding' && next.turntable.trackId !== state.turntable.trackId)
    )
      phaseStart = performance.now()
    if (next.cover.phase !== state.cover.phase) {
      coverStart = performance.now()
      shadow = true
    }
    const opening = (next.book.phase === 'closed') !== (state.book.phase === 'closed')
    state = next
    if (opening) resize(stage.size.width, stage.size.height)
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
      const pos = project(page.main.root, 0, 0.8 + 0.2 * at.wake, 0)
      const radius = Math.max(24, scale() * 1.09)
      return Math.hypot(x - pos.x, y - pos.y) <= radius ? { kind: 'animal', trackId: state.book.sceneId } : null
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
