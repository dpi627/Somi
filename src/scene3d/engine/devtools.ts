// Development checks for the visual QA pass, loaded only by the dev server (createDeskWorld imports it behind
// import.meta.env.DEV, so a production build leaves it out). Reached through window.__somiWorld.
import * as THREE from 'three'
import { dolphinAboveWater } from './book/animals/dolphin'
import type { BookPart } from './book/book'
import { INK, PAGE } from './palette'

type Pt = readonly [number, number]

interface Card {
  readonly mesh: THREE.Mesh
  readonly outline: readonly Pt[]
  readonly thickness: number
  readonly label: string
}

function cardsIn(root: THREE.Object3D, tag: string): Card[] {
  root.updateMatrixWorld(true)
  const out: Card[] = []
  root.traverse((node) => {
    const card = node.userData.card as { outline: Pt[]; thickness: number } | undefined
    if (!card || !(node as THREE.Mesh).isMesh || !node.visible) return
    let named: THREE.Object3D | null = node
    while (named && !named.name) named = named.parent
    out.push({ mesh: node as THREE.Mesh, outline: card.outline, thickness: card.thickness, label: `${tag}:${named?.name || 'card'}#${out.length}` })
  })
  return out
}

function insidePolygon(pts: readonly Pt[], x: number, y: number) {
  let inside = false
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i, i += 1) {
    const [xi, yi] = pts[i]
    const [xj, yj] = pts[j]
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside
  }
  return inside
}

/** The two planes of one slotted (T) card meet at their hinge by design: not a clip. */
const slotted = (a: THREE.Object3D, b: THREE.Object3D) => a.parent === b.parent?.parent || b.parent === a.parent?.parent

/**
 * Where the sleeper's cards pass through another card (its own props included): points of one card's face that lie
 * inside another's outline, within the two cards' thickness. An empty list is the spec's bar.
 */
export function cardClips(book: BookPart, step = 0.08): string[] {
  const scene = book.scene
  if (!scene?.animal) return []
  const animal = cardsIn(scene.animal, 'animal')
  const mine = new Set(animal.map((card) => card.mesh))
  const others = cardsIn(scene.group, 'scene').filter((card) => !mine.has(card.mesh))
  const found: string[] = []
  const boxA = new THREE.Box3()
  const boxB = new THREE.Box3()
  const p = new THREE.Vector3()
  const check = (a: Card, b: Card) => {
    if (a.mesh === b.mesh || slotted(a.mesh, b.mesh)) return
    if (!boxA.setFromObject(a.mesh).intersectsBox(boxB.setFromObject(b.mesh))) return
    const xs = a.outline.map(([x]) => x)
    const ys = a.outline.map(([, y]) => y)
    const reach = (a.thickness + b.thickness) / 2
    for (let x = Math.min(...xs); x <= Math.max(...xs); x += step) {
      for (let y = Math.min(...ys); y <= Math.max(...ys); y += step) {
        if (!insidePolygon(a.outline, x, y)) continue
        b.mesh.worldToLocal(a.mesh.localToWorld(p.set(x, y, 0)))
        if (Math.abs(p.z) <= reach && insidePolygon(b.outline, p.x, p.y)) {
          found.push(`${a.label} × ${b.label}`)
          return
        }
      }
    }
  }
  for (const a of animal) {
    for (const b of others) check(a, b)
    for (const b of animal) if (a.label < b.label) check(a, b)
  }
  return found
}

/**
 * The sleeper alone, ink on paper, seen straight on: the shape a glance has to read. Returns a PNG data URL and lays
 * it over the page until clicked (for screenshots).
 */
export function silhouette(renderer: THREE.WebGLRenderer, scene: THREE.Scene, book: BookPart): string | null {
  const animal = book.scene?.animal
  if (!animal) return null
  const SOLO = 7
  const marked: THREE.Object3D[] = []
  animal.traverse((node) => {
    node.layers.enable(SOLO)
    marked.push(node)
  })
  const box = new THREE.Box3().setFromObject(animal)
  const size = box.getSize(new THREE.Vector3())
  const centre = box.getCenter(new THREE.Vector3())
  const aspect = renderer.domElement.width / renderer.domElement.height
  const half = Math.max(size.y, size.x / aspect) * 0.6
  const camera = new THREE.OrthographicCamera(-half * aspect, half * aspect, half, -half, 0.1, 200)
  camera.position.set(centre.x, centre.y, centre.z + 50)
  camera.lookAt(centre)
  camera.layers.set(SOLO)
  const ink = new THREE.MeshBasicMaterial({ color: INK, side: THREE.DoubleSide })
  const saved = { override: scene.overrideMaterial, background: scene.background, target: renderer.getRenderTarget() }
  scene.overrideMaterial = ink
  scene.background = new THREE.Color(PAGE)
  renderer.setRenderTarget(null)
  renderer.render(scene, camera)
  const url = renderer.domElement.toDataURL('image/png')
  scene.overrideMaterial = saved.override
  scene.background = saved.background
  renderer.setRenderTarget(saved.target)
  for (const node of marked) node.layers.disable(SOLO)
  ink.dispose()

  document.getElementById('somi-silhouette')?.remove()
  const img = document.createElement('img')
  img.id = 'somi-silhouette'
  img.src = url
  img.alt = ''
  Object.assign(img.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', objectFit: 'contain', zIndex: '99', background: PAGE })
  img.addEventListener('click', () => img.remove())
  document.body.append(img)
  return url
}

export function devTools(renderer: THREE.WebGLRenderer, scene: THREE.Scene, book: BookPart) {
  return {
    /** Lays the current sleeper's silhouette over the page (click it away). */
    silhouette: () => silhouette(renderer, scene, book),
    /** Pairs of cards that pass through each other in the current spread; [] when clean. */
    clips: () => cardClips(book),
    /** Share of the dolphin above the water, measured on its drawing (spec: ≥ 0.8). */
    waterline: () => dolphinAboveWater(),
  }
}
