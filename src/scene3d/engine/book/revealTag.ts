import * as THREE from 'three'
import { TRACK_BY_ID } from '../../../data/tracks'
import type { TrackId } from '../../../types/somi'
import { FlapSpring } from '../../../vendor/papercraft/paper-motion.js'
import type { Outline } from '../../../vendor/papercraft/paperkit-2d.js'
import type { RevealState } from '../../contract'
import { revealOpacity } from '../../revealFade'
import { SCENE_LAYOUTS, TAG } from '../../scenes/layouts'
import { ACCENT, CORE, INK } from '../palette'
import { disposeTree, type Kit } from '../types'
import { CARD_FLAT } from './sceneCards'
import { cardOf } from './scenes/kit'

const W = TAG.width
const H = TAG.height
/** Text is set at this many canvas pixels per unit, then printed onto the card. */
const TEXT_PX = 180

export interface RevealTag {
  readonly root: THREE.Object3D
  apply(reveal: RevealState | null, reducedMotion: boolean): void
  /** `open`: how far the spread stands (0..1); the tag only stands on a spread that is fully up and not turning. */
  tick(dt: number, spread: { sceneId: TrackId | null; open: number; turning: boolean }): void
  /** Prints the tag for a record ahead of time (idle work), so the first press does not wait on it. */
  prepare(id: TrackId): void
  dispose(): void
}

/** A card with rounded top corners standing on its fold line (y = 0). */
function tagOutline(): Outline {
  const r = 0.2
  const pts: Array<[number, number]> = [
    [-W / 2, 0],
    [W / 2, 0],
  ]
  for (let i = 0; i <= 6; i += 1) {
    const a = (i / 6) * (Math.PI / 2)
    pts.push([W / 2 - r + Math.cos(a) * r, H - r + Math.sin(a) * r])
  }
  for (let i = 0; i <= 6; i += 1) {
    const a = Math.PI / 2 + (i / 6) * (Math.PI / 2)
    pts.push([-W / 2 + r + Math.cos(a) * r, H - r + Math.sin(a) * r])
  }
  return pts
}

/** The record's name set in the page's serif: title, English subtitle, a vermilion rule, animal · habitat. */
function typeset(id: TrackId): HTMLCanvasElement {
  const track = TRACK_BY_ID[id]
  const serif = getComputedStyle(document.documentElement).getPropertyValue('--serif').trim() || 'serif'
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(W * TEXT_PX)
  canvas.height = Math.round(H * TEXT_PX)
  const g = canvas.getContext('2d')!
  const u = (v: number) => v * TEXT_PX
  const cx = canvas.width / 2
  g.textAlign = 'center'
  g.textBaseline = 'alphabetic'
  g.fillStyle = INK
  g.font = `600 ${u(0.8)}px ${serif}`
  g.fillText(track.title, cx, u(1.04))
  g.globalAlpha = 0.75
  g.font = `italic ${u(0.38)}px ${serif}`
  g.fillText(track.subtitle, cx, u(1.56))
  g.globalAlpha = 1
  g.fillStyle = ACCENT
  g.fillRect(cx - u(0.9), u(1.78), u(1.8), u(0.045))
  g.fillStyle = INK
  g.globalAlpha = 0.88
  g.font = `${u(0.38)}px ${serif}`
  g.fillText(`${track.animal} · ${track.habitat}`, cx, u(2.3))
  return canvas
}

function buildTag(kit: Kit, id: TrackId): THREE.Object3D {
  const text = typeset(id)
  const card = cardOf(
    kit,
    [
      tagOutline(),
      (P) => {
        P.fill(CORE)
        // the print is y up; the type was set y down
        P.draw((g) => {
          g.translate(-W / 2, H)
          g.scale(1, -1)
          g.imageSmoothingQuality = 'high'
          g.drawImage(text, 0, 0, W, H)
        })
      },
    ],
    { res: 3.5 },
  )
  card.traverse((node) => {
    const mesh = node as THREE.Mesh
    if (!mesh.isMesh) return
    for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) material.transparent = true
  })
  return card
}

/**
 * The paper tag that names the sleeper while it is pressed. It springs up beside the animal on a FlapSpring, stays
 * while the finger is down, and after release fades as `revealOpacity` says (the one fade in this paper world, asked
 * for by name). Each record's tag is printed once and kept.
 */
export function createRevealTag(kit: Kit): RevealTag {
  const root = new THREE.Group()
  root.name = 'reveal-tag'
  root.visible = false
  const pivot = new THREE.Group()
  root.add(pivot)
  const spring = new FlapSpring({ size: 0.3 })
  const tags = new Map<TrackId, THREE.Object3D>()
  const tagFor = (id: TrackId) => {
    let tag = tags.get(id)
    if (!tag) {
      tag = buildTag(kit, id)
      tags.set(id, tag)
    }
    return tag
  }

  let reveal: RevealState | null = null
  let reduced = false
  let shown: TrackId | null = null
  let sinceRelease = 0

  const setOpacity = (object: THREE.Object3D, opacity: number) => {
    object.traverse((node) => {
      const mesh = node as THREE.Mesh
      if (!mesh.isMesh) return
      // a shadow map cannot be half there: the tag stops casting once it is mostly gone
      mesh.castShadow = opacity > 0.5
      for (const material of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) material.opacity = opacity
    })
  }

  const hide = () => {
    if (shown) tags.get(shown)?.removeFromParent()
    shown = null
    root.visible = false
    spring.reset(0)
  }

  return {
    root,
    apply(next, reducedMotion) {
      reduced = reducedMotion
      if (next?.phase === 'fading' && reveal?.phase !== 'fading') sinceRelease = 0
      reveal = next
    },
    tick(dt, spread) {
      const want = reveal && spread.sceneId === reveal.trackId && !spread.turning && spread.open >= 0.97 ? reveal.trackId : null
      if (want !== shown) {
        hide()
        if (!want) return
        const tag = tagFor(want)
        pivot.add(tag)
        shown = want
        const anchor = SCENE_LAYOUTS[want].tag
        root.position.set(anchor.x, 0.09, anchor.z)
        root.visible = true
        if (reduced) spring.reset(1)
        else spring.set(1)
      }
      if (!shown || !reveal) return
      if (reveal.phase === 'fading') sinceRelease += dt
      setOpacity(tags.get(shown)!, reveal.phase === 'fading' ? revealOpacity(sinceRelease * 1000) : 1)
      if (reduced) spring.reset(1)
      else spring.step(dt)
      // folded toward the reader like every card on the page; past 1 it leans back a little as it quivers
      pivot.rotation.x = CARD_FLAT * (1 - spring.p)
    },
    prepare(id) {
      tagFor(id)
    },
    dispose() {
      hide()
      for (const tag of tags.values()) disposeTree(tag)
      tags.clear()
    },
  }
}
