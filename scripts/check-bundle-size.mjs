// Two budgets for the built app, read from Vite's manifest (build.manifest):
//   A. the first page: index.html, its entry chunk, every chunk it imports statically, and their CSS.
//   B. the three.js desk world: the dynamic entry engine/createDeskWorld.ts and what it imports, minus what A loaded.
//   C. every JS or CSS file in dist/assets belongs to A or B: a new lazy chunk cannot slip past both budgets.
import fs from 'node:fs'
import path from 'node:path'
import zlib from 'node:zlib'

const KB = 1024
const BUDGETS = {
  initial: 300 * KB,
  // the greybox desk world measured 148 KB (three.js r187 + the papercraft kit). Never above 300 KB: raise it
  // deliberately, with a reason. 2026-12-06: the five printed scenes, the five animals, the pocket cutter and the
  // paper tag brought it to 181 KB; bokeh and the printed desk objects still to come, so 220 KB until the final
  // calibration (ticket 14)
  deskWorld: 220 * KB,
}
const DESK_WORLD_ENTRY = 'src/scene3d/engine/createDeskWorld.ts'

const distDir = path.resolve(process.cwd(), 'dist')
const manifestPath = path.join(distDir, '.vite', 'manifest.json')
const fail = (message) => {
  console.error(message)
  process.exit(1)
}

if (!fs.existsSync(path.join(distDir, 'index.html'))) fail(`Missing build output in ${distDir}. Run "npm run build" first.`)
if (!fs.existsSync(manifestPath)) fail(`Missing ${manifestPath}: vite.config.ts must set build.manifest: true.`)
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))

const gzipSize = (relPath) => {
  const full = path.join(distDir, relPath)
  if (!fs.existsSync(full)) fail(`Asset in the manifest not found: ${full}`)
  return zlib.gzipSync(fs.readFileSync(full), { level: 9 }).length
}

/** The files a manifest chunk loads with it: its own file, its CSS, and every chunk it imports statically. */
function closure(key, seen = new Set(), files = new Set()) {
  if (seen.has(key)) return files
  seen.add(key)
  const chunk = manifest[key]
  if (!chunk) fail(`Manifest has no chunk "${key}".`)
  files.add(chunk.file)
  for (const css of chunk.css ?? []) files.add(css)
  for (const imported of chunk.imports ?? []) closure(imported, seen, files)
  return files
}

function report(title, files, limit) {
  let total = 0
  console.log(title)
  for (const file of [...files].sort()) {
    const size = gzipSize(file)
    total += size
    console.log(`  ${file}: ${(size / KB).toFixed(2)} KB gzip`)
  }
  console.log(`  total: ${(total / KB).toFixed(2)} KB gzip (limit: ${(limit / KB).toFixed(0)} KB)`)
  return total
}

const entryKey = Object.keys(manifest).find((key) => manifest[key].isEntry)
if (!entryKey) fail('Manifest has no entry chunk.')
const initial = closure(entryKey)
initial.add('index.html')
const initialTotal = report('A. First page', initial, BUDGETS.initial)

const deskChunk = manifest[DESK_WORLD_ENTRY]
if (!deskChunk?.isDynamicEntry) fail(`Manifest has no dynamic entry "${DESK_WORLD_ENTRY}": the desk world must load through import().`)
const desk = new Set([...closure(DESK_WORLD_ENTRY)].filter((file) => !initial.has(file)))
const deskTotal = report('B. Desk world (loaded after the first page)', desk, BUDGETS.deskWorld)

const counted = new Set([...initial, ...desk])
const stray = fs
  .readdirSync(path.join(distDir, 'assets'))
  .map((name) => `assets/${name}`)
  .filter((file) => /\.(js|css)$/.test(file) && !counted.has(file))

let failed = false
if (initialTotal > BUDGETS.initial) {
  console.error(`First page ${(initialTotal / KB).toFixed(2)} KB exceeds ${BUDGETS.initial / KB} KB.`)
  failed = true
}
if (deskTotal > BUDGETS.deskWorld) {
  console.error(`Desk world ${(deskTotal / KB).toFixed(2)} KB exceeds ${BUDGETS.deskWorld / KB} KB.`)
  failed = true
}
if (stray.length > 0) {
  console.error(`C. Chunks outside both budgets (give them a budget or fold them into one): ${stray.join(', ')}`)
  failed = true
}
if (failed) process.exit(1)
console.log('C. Every chunk is counted.')
