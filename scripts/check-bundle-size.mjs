import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const MAX_GZIP_BYTES = 300 * 1024
const distDir = path.resolve(process.cwd(), 'dist')
const indexHtmlPath = path.join(distDir, 'index.html')

if (!fs.existsSync(indexHtmlPath)) {
  console.error(`Missing build output at ${indexHtmlPath}. Run "npm run build" first.`)
  process.exit(1)
}

const html = fs.readFileSync(indexHtmlPath, 'utf8')
const assetPaths = new Set(['index.html'])

const refPattern = /(?:src|href)=["']([^"']+\.(?:js|css))["']/g
let match
while ((match = refPattern.exec(html)) !== null) {
  const rawRef = match[1]
  if (/^https?:\/\//i.test(rawRef)) continue
  const normalized = rawRef.replace(/^\.\//, '').replace(/^\//, '')
  assetPaths.add(normalized)
}

let totalGzipBytes = 0
for (const relPath of assetPaths) {
  const fullPath = path.join(distDir, relPath)
  if (!fs.existsSync(fullPath)) {
    console.error(`Referenced asset not found: ${fullPath}`)
    process.exit(1)
  }
  const content = fs.readFileSync(fullPath)
  const gzippedSize = zlib.gzipSync(content, { level: 9 }).length
  totalGzipBytes += gzippedSize
  console.log(`  ${relPath}: ${(gzippedSize / 1024).toFixed(2)} KB gzip`)
}

const totalKb = (totalGzipBytes / 1024).toFixed(2)
const maxKb = (MAX_GZIP_BYTES / 1024).toFixed(0)
console.log(`Total initial core bundle: ${totalKb} KB gzip (limit: ${maxKb} KB)`)

if (totalGzipBytes > MAX_GZIP_BYTES) {
  console.error(`Bundle size ${totalKb} KB exceeds ${maxKb} KB limit!`)
  process.exit(1)
}
