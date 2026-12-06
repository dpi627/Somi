import * as THREE from 'three'
import { TRACKS, trackIndex } from '../../../data/tracks'
import type { TrackId } from '../../../types/somi'
import type { HotspotId, TurnDirection, WorldState } from '../../contract'
import { PAGE } from '../../scenes/layouts'
import { COVER_TURN_MS, PAGE_TURN_MS, STIR_MS } from '../../timings'
import { BOOK_BOARD, type DeskLayout } from '../deskLayout'
import { greyBox, greyMaterial } from '../greybox'
import { EDGE, LIGHT, PAGE as PAGE_COLOR } from '../palette'
import { boxCorners, type HotspotHull, type Kit, type Part } from '../types'
import { createRevealTag } from './revealTag'
import { buildScene } from './scenes'
import type { SceneCards } from './sceneCards'

const { overhang: OVERHANG, thickness: BOARD } = BOOK_BOARD
const COVER_CLOTH = '#2f4372'
/** The stage: the cover leans back 10° past upright. */
const COVER_OPEN = 100
/** A turning leaf stops just in front of the cover. */
const LEAF_OPEN = 98
const PEEK = 12
/** Heights above the desk: the lower page's top, the turning leaf's fold, the cover's fold. */
const PAGE_Y = BOARD
const LEAF_Y = BOARD + 0.16
const COVER_Y = BOARD + 0.24

const rad = THREE.MathUtils.degToRad
const smootherstep = (x: number) => {
  const t = Math.min(1, Math.max(0, x))
  return t * t * t * (t * (t * 6 - 15) + 10)
}

interface Turn {
  dir: TurnDirection
  from: SceneCards
  to: SceneCards
  elapsed: number
}

export interface BookPart extends Part {
  /** 0..1: how much warm light the book gives off (a crack of it while the cover stirs, the full page once open). */
  readonly glowLevel: number
  /** The spread on the page now (null until it is printed). */
  readonly scene: SceneCards | null
}

/**
 * The pop-up book on a 100° stage. The lower board lies flat with the scene's ground printed on its page; the cover
 * swings up on the spine and leans back 10°, the scene's sky printed inside it; the cards stand between them and
 * rise with the cover. Changing record turns a leaf: forward, the lower page lifts and swings up against the sky,
 * folding the old scene away as the new one rises under it; back, the sky page falls forward, carrying the new scene
 * up off the page as it comes down.
 */
export function createBook(kit: Kit, glow: THREE.PointLight): BookPart {
  const root = new THREE.Group()
  root.name = 'book'
  const W = PAGE.width
  const D = PAGE.depth

  // ---- boards ----
  const cloth = greyMaterial(kit, COVER_CLOTH)
  const edge = greyMaterial(kit, EDGE)
  const base = greyBox(kit, W + OVERHANG * 2, BOARD, D + OVERHANG, cloth.color)
  base.position.z = (D + OVERHANG) / 2 - OVERHANG / 2
  root.add(base)
  const block = greyBox(kit, W, 0.12, D, PAGE_COLOR)
  // the block's top stays under the printed sheet (PAGE_Y + 0.004), or it hides the ground print
  block.position.set(0, BOARD - 0.125, D / 2)
  root.add(block)
  const spine = greyBox(kit, W + OVERHANG * 2, COVER_Y + BOARD, 0.3, cloth.color)
  spine.position.z = -0.32
  root.add(spine)

  const lowerSurface = new THREE.Group()
  lowerSurface.position.y = PAGE_Y
  root.add(lowerSurface)
  const lowerSheet = new THREE.Mesh<THREE.PlaneGeometry, THREE.Material>(new THREE.PlaneGeometry(W, D), edge)
  lowerSheet.rotation.x = -Math.PI / 2
  lowerSheet.position.set(0, 0.004, D / 2)
  lowerSheet.receiveShadow = true
  lowerSurface.add(lowerSheet)

  const coverPivot = new THREE.Group()
  coverPivot.position.y = COVER_Y
  root.add(coverPivot)
  const coverBoard = greyBox(kit, W + OVERHANG * 2, BOARD, PAGE.backHeight + OVERHANG, cloth.color)
  coverBoard.position.z = (PAGE.backHeight + OVERHANG) / 2
  coverPivot.add(coverBoard)
  const skySheet = new THREE.Mesh<THREE.PlaneGeometry, THREE.Material>(new THREE.PlaneGeometry(W, PAGE.backHeight), edge)
  skySheet.rotation.x = Math.PI / 2
  skySheet.position.set(0, -0.004, PAGE.backHeight / 2)
  skySheet.receiveShadow = true
  coverPivot.add(skySheet)

  // ---- the turning leaf: ground on top, sky underneath ----
  const leafPivot = new THREE.Group()
  leafPivot.position.y = LEAF_Y
  leafPivot.visible = false
  root.add(leafPivot)
  const leafGeometry = new THREE.BoxGeometry(W, 0.04, D)
  leafGeometry.translate(0, 0, D / 2)
  const leafMaterials: THREE.Material[] = [edge, edge, edge, edge, edge, edge]
  const leaf = new THREE.Mesh(leafGeometry, leafMaterials)
  leaf.castShadow = true
  leaf.receiveShadow = true
  leafPivot.add(leaf)
  const leafSurface = new THREE.Group()
  leafSurface.position.y = 0.02
  leafPivot.add(leafSurface)

  root.add(glow)

  // the paper tag that names a pressed sleeper, standing on the lower page
  const tag = createRevealTag(kit)
  lowerSurface.add(tag.root)

  // the firefly that slips out of the stirring book
  const fireflyMaterial = greyMaterial(kit, LIGHT, LIGHT, 2.2)
  const firefly = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 8), fireflyMaterial)
  firefly.visible = false
  root.add(firefly)

  // ---- scenes: the current spread, kept with its neighbours so a page turn never waits on printing ----
  const cache = new Map<TrackId, SceneCards>()
  const sceneFor = (id: TrackId) => {
    let scene = cache.get(id)
    if (!scene) {
      scene = buildScene(kit, id)
      cache.set(id, scene)
    }
    return scene
  }
  const neighbours = (id: TrackId) => {
    const n = TRACKS.length
    const i = trackIndex(id)
    return new Set([id, TRACKS[(i + 1) % n].id, TRACKS[(i + n - 1) % n].id])
  }
  const prune = (keep: Set<TrackId>) => {
    for (const [id, scene] of cache) {
      if (keep.has(id)) continue
      scene.group.removeFromParent()
      scene.dispose()
      cache.delete(id)
    }
  }

  let current: SceneCards | null = null
  let turn: Turn | null = null
  let latest: WorldState | null = null

  // Printing a spread takes a second or more. The first frame (a shut book) never waits for it: the current spread is
  // printed just after, then its neighbours one by one while nothing else happens, so a page turn finds them ready.
  let printTimer = 0
  let disposed = false
  const printSoon = () => {
    window.clearTimeout(printTimer)
    printTimer = window.setTimeout(() => {
      if (disposed || !latest) return
      // never in the middle of a turn or a cover swing: printing would freeze it
      if (turn || coverAngle !== coverGoal) return printSoon()
      const id = latest.book.sceneId
      const missing = [id, ...neighbours(id)].find((want) => !cache.has(want))
      if (!missing) {
        tag.prepare(id)
        return
      }
      sceneFor(missing)
      printSoon()
    }, 150)
  }

  const show = (scene: SceneCards) => {
    if (current && current !== scene) current.group.removeFromParent()
    current = scene
    lowerSurface.add(scene.group)
    scene.group.position.set(0, 0, 0)
    lowerSheet.material = scene.ground
    skySheet.material = scene.sky
    scene.setFold(coverAngle / COVER_OPEN)
  }

  const finishTurn = () => {
    if (!turn) return
    const { from, to } = turn
    from.group.removeFromParent()
    leafPivot.visible = false
    turn = null
    show(to)
    to.setFold(1)
  }

  const startTurn = (dir: TurnDirection, to: SceneCards) => {
    finishTurn()
    const from = current
    if (!from || from === to) {
      show(to)
      return
    }
    turn = { dir, from, to, elapsed: 0 }
    leafPivot.visible = true
    if (dir === 1) {
      // the lower page lifts away with the old scene on it; the new ground and its cards wait underneath
      leafMaterials[2] = from.ground
      leafMaterials[3] = to.sky
      leafSurface.add(from.group)
      lowerSurface.add(to.group)
      lowerSheet.material = to.ground
    } else {
      // the sky page falls forward carrying the new scene; the new sky is behind it, the old scene stays on the page
      leafMaterials[2] = to.ground
      leafMaterials[3] = from.sky
      leafSurface.add(to.group)
      skySheet.material = to.sky
    }
    from.group.position.set(0, 0, 0)
    to.group.position.set(0, 0, 0)
    placeTurn()
  }

  /** Leaf angle and both spreads' folds for the turn's progress. */
  const placeTurn = () => {
    if (!turn) return
    const k = smootherstep(turn.elapsed / (PAGE_TURN_MS / 1000))
    const angle = turn.dir === 1 ? LEAF_OPEN * k : LEAF_OPEN * (1 - k)
    leafPivot.rotation.x = -rad(angle)
    // a spread stands as far as its two pages are apart
    if (turn.dir === 1) {
      turn.from.setFold(1 - angle / LEAF_OPEN)
      turn.to.setFold(angle / LEAF_OPEN)
    } else {
      turn.from.setFold(angle / LEAF_OPEN)
      turn.to.setFold(1 - angle / LEAF_OPEN)
    }
  }

  // ---- the cover ----
  let coverAngle = 0
  let coverGoal = 0
  let reduced = false
  let stirring: WorldState['cover']['stir'] = null
  let stirTime = 0
  let glowLevel = 0

  const bookHull: HotspotHull = {
    object: root,
    points: boxCorners(-W / 2, 0, -Math.sin(rad(10)) * PAGE.backHeight, W / 2, Math.cos(rad(10)) * PAGE.backHeight, D, THREE.Vector3),
  }
  const coverHull: HotspotHull = {
    object: root,
    points: boxCorners(-W / 2 - OVERHANG, 0, -0.4, W / 2 + OVERHANG, COVER_Y + BOARD, D + OVERHANG, THREE.Vector3),
  }

  const part: BookPart = {
    root,
    get pickables() {
      return turn ? [...turn.from.pickables, ...turn.to.pickables] : current?.pickables ?? []
    },
    get glowLevel() {
      return glowLevel
    },
    get scene() {
      return current
    },
    place(layout: DeskLayout) {
      root.position.set(layout.book.x, 0, layout.book.z)
    },
    apply(state: WorldState, prev: WorldState | null) {
      latest = state
      reduced = state.reducedMotion
      tag.apply(state.reveal, reduced)
      const open = state.cover.phase !== 'closed'
      coverGoal = open ? COVER_OPEN : state.cover.stir ? PEEK : 0
      if (state.cover.stir !== stirring) {
        stirring = state.cover.stir
        stirTime = 0
      }
      // the first state is the starting picture: a book that starts open is open, not opening
      if (reduced || !prev) coverAngle = coverGoal

      const { book } = state
      const destination = book.phase === 'folding' ? state.turntable.trackId : book.sceneId
      const turningTo = turn?.to.id
      if (!current) {
        // a shut book hides its spread: print it after the first frame (opening prints it at once)
        if (open || coverAngle > 0 || cache.has(book.sceneId)) show(sceneFor(book.sceneId))
      } else if (book.phase === 'folding' && destination !== (turningTo ?? current.id) && !reduced && open) {
        startTurn(book.turn, sceneFor(destination))
      } else if (!turn && destination !== current.id) {
        // reduced motion, a shut book or a missed turn: the spread simply changes
        show(sceneFor(destination))
        current.setFold(coverAngle / COVER_OPEN)
      } else if (reduced && turn) {
        finishTurn()
      }
      if (!prev || prev.book.sceneId !== book.sceneId) prune(new Set([...neighbours(book.sceneId), ...(turn ? [turn.from.id, turn.to.id] : [])]))
      printSoon()
    },
    tick(dt: number, t: number) {
      // the cover turns at a paper pace, easing into both ends
      const speed = (COVER_OPEN / (COVER_TURN_MS / 1000)) * 1.2
      const gap = coverGoal - coverAngle
      if (gap !== 0) {
        const step = speed * dt * Math.min(1, 0.2 + Math.abs(gap) / 25)
        coverAngle += Math.sign(gap) * Math.min(Math.abs(gap), step)
      }
      coverPivot.rotation.x = -rad(coverAngle)

      if (!current && latest && (coverGoal > 0 || cache.has(latest.book.sceneId))) show(sceneFor(latest.book.sceneId))
      if (turn) {
        turn.elapsed += dt
        placeTurn()
        if (turn.elapsed >= PAGE_TURN_MS / 1000) finishTurn()
      } else if (current) {
        current.setFold(coverAngle / COVER_OPEN)
        // a spread that lost its turn (or a turn that ended on another record) catches up with the state
        if (latest && latest.book.phase !== 'folding' && latest.book.sceneId !== current.id) show(sceneFor(latest.book.sceneId))
      }
      if (turn) {
        turn.from.tick(dt, t, latest!)
        turn.to.tick(dt, t, latest!)
      } else current?.tick(dt, t, latest!)
      tag.tick(dt, { sceneId: current?.id ?? null, open: coverAngle / COVER_OPEN, turning: turn !== null })

      // warm light from inside: a crack of it while the cover stirs, the open page's glow once it stands
      const open = coverAngle / COVER_OPEN
      glowLevel = Math.max(Math.min(1, coverAngle / PEEK) * 0.55, open)
      if (open < 0.2) glow.position.set(0, PAGE_Y + 0.5, D - 1.2)
      // in front of the stage and above it, like a reading lamp: it lights the cards' faces, not just their tops
      else glow.position.set(0, 5.6, D + 3.2)

      stirTime += dt
      const flying = stirring === 'firefly' && !reduced && stirTime < STIR_MS / 1000
      firefly.visible = flying
      if (flying) {
        const k = stirTime / (STIR_MS / 1000)
        const rise = smootherstep((k - 0.25) / 0.75)
        firefly.position.set(Math.sin(k * 9) * 1.4 * rise + 2, PAGE_Y + 0.6 + rise * 5.5, D - 0.6 + rise * 3)
        fireflyMaterial.emissiveIntensity = 2.2 * (0.6 + 0.4 * Math.sin(t * 7)) * (1 - smootherstep((k - 0.8) / 0.2))
      }
    },
    *hulls(state: WorldState): Iterable<readonly [HotspotId, HotspotHull]> {
      if (state.cover.phase !== 'gone') yield ['cover', coverHull]
      yield ['book', bookHull]
    },
    dispose() {
      disposed = true
      window.clearTimeout(printTimer)
      tag.dispose()
      for (const scene of cache.values()) scene.dispose()
      cache.clear()
      leafGeometry.dispose()
      cloth.dispose()
      edge.dispose()
      fireflyMaterial.dispose()
    },
  }
  return part
}
