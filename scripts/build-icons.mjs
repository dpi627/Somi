// npm run icons regenerates the web tiles only. Keep the original Windows exports intact.
import fs from 'node:fs'
import path from 'node:path'
import { Resvg } from '@resvg/resvg-js'
import { somiIcon } from './somi-icon.mjs'

const outDir = path.resolve(process.cwd(), 'public', 'icons')
const tiles = [
  { file: 'hypnos-apple-touch-180.png', size: 180 },
  { file: 'hypnos-apple-touch-120.png', size: 120 },
  { file: 'hypnos-192.png', size: 192 },
  { file: 'hypnos-512.png', size: 512 },
  // Keep both wing tips inside the central 40%-radius maskable safe circle.
  { file: 'hypnos-maskable-512.png', size: 512, scale: 0.72 },
]

fs.mkdirSync(outDir, { recursive: true })
for (const { file, size, scale } of tiles) {
  const png = new Resvg(somiIcon(scale), {
    fitTo: { mode: 'width', value: size },
    font: { loadSystemFonts: false },
  }).render().asPng()
  fs.writeFileSync(path.join(outDir, file), png)
  console.log(`${file}: ${size}x${size}, ${(png.length / 1024).toFixed(1)} KB`)
}
