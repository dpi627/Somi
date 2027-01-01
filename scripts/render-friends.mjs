// From the repository root, with optional tooling installed locally:
// npm install --no-save --package-lock=false playwright sharp
// npx playwright install chromium
// node scripts/render-friends.mjs
import { mkdir, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { build } from 'vite'

const require = createRequire(import.meta.url)
const { chromium } = require('playwright')
const sharp = require('sharp')
const names = [
  'cloud-forest', 'firefly-creek', 'moon-tide', 'bamboo-rain', 'starry-paddies',
  'bunny', 'cat', 'pup',
]

// Bundle the actual models in memory. No dev server or app state needed.
const bundle = await build({
  configFile: false,
  logLevel: 'error',
  plugins: [{
    name: 'portrait-studio',
    resolveId: id => id.endsWith('portrait-studio.js') ? '\0studio' : null,
    load: id => id === '\0studio'
      ? 'export * as THREE from "three"; export { makeFriend } from "/src/island/friends.ts"'
      : null,
  }],
  build: {
    write: false,
    lib: { entry: 'portrait-studio.js', formats: ['iife'], name: 'Studio' },
  },
})
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] })
try {
  const page = await browser.newPage()
  await page.addScriptTag({ content: bundle[0].output[0].code })
  const portraits = await page.evaluate((names) => {
    const { THREE: T, makeFriend } = window.Studio
    const renderer = new T.WebGLRenderer({ alpha: true, antialias: true })
    renderer.setSize(1024, 1024)
    renderer.shadowMap.enabled = true
    const camera = new T.OrthographicCamera(-1.2, 1.2, 1.2, -1.2, 0.1, 32)
    camera.position.set(-3.4, 4.5, 18)
    camera.lookAt(0, 0.8, 0)
    const scene = new T.Scene()
    scene.add(new T.HemisphereLight(0xfffaff, 0xffbf94, 1.19))
    function light(x, y, z, intensity, color) {
      const lamp = new T.DirectionalLight(color, intensity)
      lamp.position.set(x, y, z)
      lamp.castShadow = true
      Object.assign(lamp.shadow.camera, { left: -2, right: 2, top: 2, bottom: -2, far: 16 })
      lamp.shadow.camera.updateProjectionMatrix()
      lamp.shadow.mapSize.set(256, 256)
      lamp.shadow.normalBias = 0.01
      lamp.shadow.radius = 10
      scene.add(lamp)
    }
    light(-4, 6, 5, 2.35, 0xffefd9)
    light(4, 2, 3, 0.86, 0xfff1ee)
    light(2, 4, -6, 2.43, 0xffe4af)
    return names.map(name => {
      const { root } = makeFriend(name, false)
      root.traverse(node => { node.castShadow = node.receiveShadow = node.isMesh === true })
      scene.add(root)
      renderer.render(scene, camera)
      scene.remove(root)
      return renderer.domElement.toDataURL().split(',')[1]
    })
  }, names)
  await mkdir('public/friends', { recursive: true })
  for (const [i, data] of portraits.entries()) {
    const png = await sharp(Buffer.from(data, 'base64'))
      .trim({ threshold: 1 })
      .resize(300, 300, { fit: 'contain', background: 'transparent' })
      .extend({ top: 10, right: 10, bottom: 10, left: 10, background: 'transparent' })
      .png({ palette: true, compressionLevel: 9, dither: 0.28 })
      .toBuffer()
    await writeFile(`public/friends/${names[i]}.png`, png)
  }
} finally {
  await browser.close()
}
