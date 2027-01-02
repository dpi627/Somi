import { readFileSync } from 'node:fs'
import { Resvg } from '@resvg/resvg-js'
import { expect, it } from 'vitest'

const page = new DOMParser().parseFromString(readFileSync('index.html', 'utf8'), 'text/html')

it('launches as Somi in a standalone window from the deployment directory', () => {
  const home = new URL('https://example.org/Somi/')
  const href = page.querySelector('link[rel="manifest"]').getAttribute('href')
  const url = new URL(href, home)
  const manifest = JSON.parse(readFileSync(`public/${href}`, 'utf8'))
  expect(page.querySelector('meta[name="apple-mobile-web-app-title"]').content).toBe('Somi')
  expect(page.querySelector('meta[name="apple-mobile-web-app-capable"]').content).toBe('yes')
  expect(manifest).toMatchObject({ name: 'Somi', short_name: 'Somi', display: 'standalone' })
  expect(new URL(manifest.start_url, url).href).toBe(home.href)
  expect(new URL(manifest.scope, url).href).toBe(home.href)
})

it.each([180, 120])('leaves mint around Hypnos on the %i px iPhone icon', (size) => {
  const link = page.querySelector(`link[rel="apple-touch-icon"][sizes="${size}x${size}"]`)
  expect(link).not.toBeNull()
  const png = readFileSync(`public/${link.getAttribute('href')}`)
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([size, size])

  // Inspect the PNG Safari receives. Only the mint background has green as its strongest channel.
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${size}" height="${size}">
    <image width="${size}" height="${size}" xlink:href="data:image/png;base64,${png.toString('base64')}"/>
  </svg>`
  const { pixels } = new Resvg(svg, { font: { loadSystemFonts: false } }).render()
  let margin = size
  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] !== 255) throw new Error('Home screen icon must be opaque')
    if (pixels[i + 1] > Math.max(pixels[i], pixels[i + 2])) continue
    const x = (i / 4) % size
    const y = Math.floor(i / 4 / size)
    margin = Math.min(margin, x, y, size - 1 - x, size - 1 - y)
  }
  expect(margin).toBeGreaterThanOrEqual(size * 0.12)
  expect(margin).toBeLessThan(size * 0.2)
})
