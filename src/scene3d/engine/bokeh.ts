import * as THREE from 'three'
import type { PaperPost } from '../../vendor/papercraft/paperkit-3d.js'
import { rng, scatter } from '../../paper/rng'
import { advanceBokehClock, moteDrift, moteGlint, starTwinkle } from '../bokehMotion'
import { PAGE } from '../scenes/layouts'
import { WINDOW, type DeskLayout } from './deskLayout'
import { MOON_DIR } from './mood'
import { NIGHT } from './palette'

// The one place the desk world gives off light that is not paper (spec: the design rules' written exception): the
// stars and the moon out of the window, melted by the lens into round discs, and dust drifting in the moonlight. Drawn
// after PaperPost, added onto the finished frame, so nothing here is graded, hazed or shadowed.

const STARS = 26
const DUST = 56
const MOON = STARS
const HALO = STARS + 1
const FIRST_MOTE = STARS + 2
const COUNT = FIRST_MOTE + DUST

/** How each light is drawn: a point opened into a lens disc, the moon's own disc, its glow, a mote of dust. */
const KIND = { star: 0, moon: 1, halo: 2, mote: 3 } as const

/** Light added onto the display colour, at full strength (the frame under it is already graded). */
const LIGHT = {
  starWarm: NIGHT.moon,
  starCool: NIGHT.moonGlow,
  /** Faintest and brightest star: most are faint, a few stand out (strength grows with the fourth power of a draw). */
  star: [0.05, 0.75] as const,
  moon: 0.55,
  halo: 0.08,
  mote: '#e6eaff',
  moteGain: 1,
}

/** World sizes: the moon's disc and its glow, and the range of a mote of dust (~0.03 of a sleeper's height). */
const SIZE = { moon: 2.2, halo: 8, mote: [0.1, 0.18] as const }

const VERT = /* glsl */ `
#include <packing>
uniform sampler2D tDepth;
uniform vec2 uRes;
uniform float uNear;
uniform float uFar;
uniform vec4 uDof;
uniform vec4 uDof2;
uniform float uKD;
uniform float uMaxPoint;
attribute float aSize;
attribute float aKind;
attribute float aGain;
attribute vec3 aColor;
varying vec3 vColor;
varying float vRadius;
varying float vCore;
varying float vBlur;
varying float vKind;

// PaperPost's circle of confusion (paperkit-3d COMMON coc()), for a point at frame height y and view depth z
float lensCoc( float y, float z ) {
  float c = mix( y - uDof.x, ( z - uDof.y ) / uDof.y * uKD, uDof2.w );
  float a = clamp( ( abs( c ) - uDof.z * 0.5 ) / uDof.w, 0.0, 1.0 );
  a = a * a * ( 3.0 - 2.0 * a ) * 0.35 + a * 0.65;
  return min( a * ( c < 0.0 ? uDof2.y : uDof2.z ), 1.0 ) * uDof2.x;
}
float sceneDepth( vec2 uv ) { return -perspectiveDepthToViewZ( textureLod( tDepth, uv, 0.0 ).r, uNear, uFar ); }

void main() {
  vec4 view = modelViewMatrix * vec4( position, 1.0 );
  float z = max( -view.z, 1e-3 );
  gl_Position = projectionMatrix * view;
  vec2 uv = gl_Position.xy / gl_Position.w * 0.5 + 0.5;
  // the sharp image's radius in pixels, then opened by the lens
  float core = aSize * 0.25 * projectionMatrix[ 1 ][ 1 ] * uRes.y / z;
  float blur = lensCoc( uv.y, z );
  float radius = min( core + max( blur, 0.8 ), uMaxPoint * 0.5 - 1.0 );
  // whatever stands in front hides it: nine taps over the disc, so a light half behind a bar dims instead of popping
  vec2 reach = radius * 0.6 / uRes;
  float bias = 0.02 + z * 0.001;
  float seen = step( z, sceneDepth( uv ) + bias );
  for ( int i = 0; i < 8; i ++ ) {
    float a = float( i ) * 0.7853982;
    seen += step( z, sceneDepth( uv + vec2( cos( a ), sin( a ) ) * reach ) + bias );
  }
  seen /= 9.0;
  int kind = int( aKind + 0.5 );
  // a point's light spreads over its disc (the moon and its glow are surfaces: they keep their brightness)
  float energy = ( kind == 1 || kind == 2 ) ? 1.0 : clamp( pow( 2.5 / radius, 1.1 ), 0.16, 1.0 );
  vColor = aColor * aGain * seen * energy;
  vRadius = radius;
  vCore = core;
  vBlur = blur;
  vKind = aKind;
  gl_PointSize = seen > 0.0 && aGain > 0.0 ? 2.0 * ( radius + 1.0 ) : 0.0;
}
`

const FRAG = /* glsl */ `
varying vec3 vColor;
varying float vRadius;
varying float vCore;
varying float vBlur;
varying float vKind;

void main() {
  float d = length( gl_PointCoord - 0.5 ) * 2.0 * ( vRadius + 1.0 );
  int kind = int( vKind + 0.5 );
  float a;
  if ( kind == 2 ) {
    // the moon's glow: soft all the way out
    float x = 1.0 - clamp( d / vRadius, 0.0, 1.0 );
    a = x * x * x;
  } else if ( kind == 1 ) {
    // the moon: a disc whose edge the lens softens by its blur
    float b = max( vBlur, 0.8 );
    a = 1.0 - smoothstep( vCore - b, vCore + b, d );
  } else {
    // a point light opened into a lens disc, its rim a touch brighter than its middle
    a = 1.0 - smoothstep( vRadius - 0.8, vRadius + 0.8, d );
    float rim = mix( 0.8, 1.0, smoothstep( 0.4, 1.0, d / vRadius ) );
    a *= mix( 1.0, rim, smoothstep( 2.0, 5.0, vRadius ) );
  }
  if ( a <= 0.0 ) discard;
  gl_FragColor = vec4( vColor * a, 1.0 );
}
`

export interface Bokeh {
  /** Lays the stars and the moon over the window and the dust in the beam over the book, for this layout. */
  place(layout: DeskLayout): void
  /** Draws the lights onto the finished frame: call right after `post.render()`, whose focus it reuses. */
  render(dt: number, levels: { zen: number; reducedMotion: boolean }): void
  dispose(): void
}

export function createBokeh(renderer: THREE.WebGLRenderer, camera: THREE.Camera, post: PaperPost): Bokeh {
  const positions = new Float32Array(COUNT * 3)
  const sizes = new Float32Array(COUNT)
  const kinds = new Float32Array(COUNT)
  const gains = new Float32Array(COUNT)
  const colors = new Float32Array(COUNT * 3)
  const geometry = new THREE.BufferGeometry()
  const position = new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage)
  const gain = new THREE.BufferAttribute(gains, 1).setUsage(THREE.DynamicDrawUsage)
  const size = new THREE.BufferAttribute(sizes, 1)
  const color = new THREE.BufferAttribute(colors, 3)
  geometry.setAttribute('position', position)
  geometry.setAttribute('aSize', size)
  geometry.setAttribute('aKind', new THREE.BufferAttribute(kinds, 1))
  geometry.setAttribute('aGain', gain)
  geometry.setAttribute('aColor', color)

  const gl = renderer.getContext()
  const pointRange = gl.getParameter(gl.ALIASED_POINT_SIZE_RANGE) as Float32Array | null
  const lens = post.dof.uniforms
  const material = new THREE.ShaderMaterial({
    // the lens's own uniforms, shared: after post.render() they hold this frame's focus, band and blur
    uniforms: {
      tDepth: lens.tDepth,
      uRes: lens.uRes,
      uNear: lens.uNear,
      uFar: lens.uFar,
      uDof: lens.uDof,
      uDof2: lens.uDof2,
      uKD: lens.uKD,
      uMaxPoint: { value: Math.max(8, pointRange?.[1] ?? 64) },
    },
    vertexShader: VERT,
    fragmentShader: FRAG,
    blending: THREE.AdditiveBlending,
    transparent: true,
    depthTest: false,
    depthWrite: false,
  })
  const points = new THREE.Points(geometry, material)
  points.frustumCulled = false
  const scene = new THREE.Scene()
  scene.add(points)

  const tint = new THREE.Color()
  const setLight = (i: number, kind: number, worldSize: number, hex: string, strength: number) => {
    kinds[i] = kind
    sizes[i] = worldSize
    // the lights are added in display space (after the grade): the hex is the colour you see
    tint.set(hex).convertLinearToSRGB().multiplyScalar(strength)
    colors.set([tint.r, tint.g, tint.b], i * 3)
  }

  // the moonbeam the dust shows in: through the middle of the lower page, toward the moon
  const beam = { origin: new THREE.Vector3(), dir: new THREE.Vector3(...MOON_DIR).normalize(), radius: 5 }
  const along = new THREE.Vector3()
  const beamLight = (x: number, y: number, z: number) => {
    along.set(x, y, z).sub(beam.origin)
    const across = along.addScaledVector(beam.dir, -along.dot(beam.dir)).length() / beam.radius
    return 0.15 + 0.85 * Math.exp(-across * across)
  }
  const homes = new Float32Array(DUST * 3)

  let clock = 0
  const drift = { x: 0, y: 0, z: 0 }

  return {
    place(layout) {
      const { x: wx, sill } = layout.window
      const { width: W, height: H } = WINDOW
      // between the pane (0.05 in front of the wall) and the frame's bars (to 0.5): the bars hide what is behind them
      const outside = layout.wallZ + 0.17
      scatter(31, STARS, -W / 2 + 0.3, 0.3, W / 2 - 0.3, H - 0.3).forEach(([x, y, k], i) => {
        positions.set([wx + x, sill + y, outside], i * 3)
        const strength = LIGHT.star[0] + (LIGHT.star[1] - LIGHT.star[0]) * k ** 4
        setLight(i, KIND.star, 0, k > 0.7 ? LIGHT.starCool : LIGHT.starWarm, strength)
      })
      const moon = [wx + (layout.moon.u - 0.5) * W, sill + layout.moon.v * H, outside - 0.02]
      positions.set(moon, MOON * 3)
      positions.set(moon, HALO * 3)
      setLight(MOON, KIND.moon, SIZE.moon, NIGHT.moon, LIGHT.moon)
      setLight(HALO, KIND.halo, SIZE.halo, NIGHT.moonGlow, LIGHT.halo)

      // dust over the lower page and the air in front of it, thickest in the beam
      const { x: bx, z: bz } = layout.book
      beam.origin.set(bx - 2, 4.5, bz + PAGE.depth * 0.55)
      const r = rng(47)
      const box = { x0: bx - PAGE.width / 2 - 3, x1: bx + PAGE.width / 2 + 3, y0: 0.8, y1: 9, z0: bz + 0.5, z1: bz + PAGE.depth + 5 }
      for (let j = 0, tries = 0; j < DUST && tries < 5000; tries += 1) {
        const x = box.x0 + r() * (box.x1 - box.x0)
        const y = box.y0 + r() * (box.y1 - box.y0)
        const z = box.z0 + r() * (box.z1 - box.z0)
        if (r() > beamLight(x, y, z)) continue
        homes.set([x, y, z], j * 3)
        setLight(FIRST_MOTE + j, KIND.mote, SIZE.mote[0] + r() * (SIZE.mote[1] - SIZE.mote[0]), LIGHT.mote, LIGHT.moteGain)
        j += 1
      }
      size.needsUpdate = true
      color.needsUpdate = true
      geometry.getAttribute('aKind').needsUpdate = true
      position.needsUpdate = true
    },
    render(dt, { zen, reducedMotion }) {
      clock = advanceBokehClock(clock, dt, reducedMotion)
      // Zen dims the room: the sky outside only a little, the moonlit dust much more
      const sky = 1 - 0.3 * zen
      const room = 1 - 0.7 * zen
      for (let i = 0; i < STARS; i += 1) gains[i] = starTwinkle(i, clock) * sky
      gains[MOON] = sky
      gains[HALO] = sky
      for (let j = 0; j < DUST; j += 1) {
        moteDrift(100 + j, clock, drift)
        const x = homes[j * 3] + drift.x
        const y = Math.max(0.3, homes[j * 3 + 1] + drift.y)
        const z = homes[j * 3 + 2] + drift.z
        positions.set([x, y, z], (FIRST_MOTE + j) * 3)
        gains[FIRST_MOTE + j] = beamLight(x, y, z) * moteGlint(100 + j, clock) * room
      }
      position.needsUpdate = true
      gain.needsUpdate = true

      const autoClear = renderer.autoClear
      renderer.autoClear = false
      renderer.setRenderTarget(null)
      renderer.render(scene, camera)
      renderer.autoClear = autoClear
    },
    dispose() {
      geometry.dispose()
      material.dispose()
    },
  }
}
