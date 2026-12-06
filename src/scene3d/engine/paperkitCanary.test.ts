import * as THREE from 'three'
import { describe, expect, it } from 'vitest'
import { enableSoftShadows } from '../../vendor/papercraft/paperkit-3d.js'

// The papercraft paper look patches three's shader chunks by matching their source text. These anchors are what the
// patches look for; if a three upgrade changes them, the paper silently falls back to black shadows and hard PCF.
describe('papercraft shader patches on the pinned three', () => {
  it('pins three to the version the papercraft kit was tested with', () => {
    expect(THREE.REVISION).toBe('187')
  })

  it('finds the directional shadow factor the paper BRDF captures', () => {
    expect(THREE.ShaderChunk.lights_fragment_begin).toContain(
      'directLight.color *= ( directLight.visible && receiveShadow ) ? getShadow( directionalShadowMap[ i ]',
    )
    expect(THREE.ShaderLib.lambert.fragmentShader).toContain('#include <lights_lambert_pars_fragment>')
    expect(THREE.ShaderLib.lambert.fragmentShader).toContain('#include <lights_fragment_begin>')
  })

  it('patches the basic shadow lookup into contact-hardening soft shadows', () => {
    const patched = enableSoftShadows({ shadow: { camera: { left: -1, right: 1, near: 1, far: 10 } } })
    expect(patched).toBe(true)
    expect(THREE.ShaderChunk.shadowmap_pars_fragment).toContain('papercraftPCSS')
  })
})
