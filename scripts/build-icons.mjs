// Renders scripts/somi-icon.mjs into public/icons: the browser-tab favicon (SVG, rounded) and the PNGs for the iOS home
// screen (apple-touch-icon, full-bleed: iOS rounds its own corners and fills transparency with black) and the web app
// manifest. Run `npm run icons` after changing the art and commit the results; CI does not render icons.
import fs from 'node:fs'
import path from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import { somiIcon } from './somi-icon.mjs'

const outDir = path.resolve(process.cwd(), 'public', 'icons')

const PNG_TARGETS = [
  { file: 'apple-touch-icon.png', size: 180 },
  { file: 'icon-192.png', size: 192 },
  { file: 'icon-512.png', size: 512 },
  // Android crops maskable icons to its own shape; only the centre circle (radius 40 % of the size) is safe. The corner
  // blossoms and the gold rules reach ~580 of the 1024 box from the centre, so 0.7 keeps them inside it (580 x 0.7 < 410)
  { file: 'icon-maskable-512.png', size: 512, safeScale: 0.7 },
]

fs.mkdirSync(outDir, { recursive: true })

const favicon = somiIcon({ corner: 0.22 })
fs.writeFileSync(path.join(outDir, 'favicon.svg'), favicon)
console.log(`favicon.svg: ${(favicon.length / 1024).toFixed(1)} KB`)

for (const { file, size, safeScale } of PNG_TARGETS) {
  const png = new Resvg(somiIcon({ safeScale }), { fitTo: { mode: 'width', value: size } }).render().asPng()
  fs.writeFileSync(path.join(outDir, file), png)
  console.log(`${file}: ${size}x${size}, ${(png.length / 1024).toFixed(1)} KB`)
}
