import { readFileSync } from 'node:fs'

const hypnos = readFileSync(new URL('./hypnos.png', import.meta.url)).toString('base64')

// Use an opaque, full-bleed tile for launchers and lock-screen artwork.
// The Windows icons and browser favicons keep their transparent silhouettes.
export function somiIcon(scale = 1) {
  const side = 512 * scale
  const inset = (512 - side) / 2
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 512 512">
    <defs>
      <radialGradient id="mint" cx=".36" cy=".16" r=".88">
        <stop stop-color="#8ee7bd"/><stop offset=".82" stop-color="#35b89a"/><stop offset="1" stop-color="#20a087"/>
      </radialGradient>
    </defs>
    <rect width="512" height="512" fill="url(#mint)"/>
    <image x="${inset}" y="${inset}" width="${side}" height="${side}" xlink:href="data:image/png;base64,${hypnos}"/>
  </svg>`
}
