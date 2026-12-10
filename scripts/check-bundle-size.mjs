/**
 * Enforce the entry-chunk size budget (#128). Reads the built dist/, prints a
 * table of every JavaScript chunk, and fails when the entry chunk (the module
 * script referenced by index.html) exceeds 600 kB minified or 180 kB gzip.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const MIN_LIMIT = 600 * 1024
const GZIP_LIMIT = 180 * 1024
const kb = bytes => (bytes / 1024).toFixed(1) + ' kB'

const html = readFileSync('dist/index.html', 'utf8')
const entry = html.match(/<script[^>]*\bsrc="([^"]+\.js)"/)?.[1]?.replace(/^\//, '')
if (!entry) {
  console.error('dist/index.html does not reference a module script; run npm run build first.')
  process.exit(1)
}

const rows = readdirSync('dist/assets')
  .filter(name => name.endsWith('.js'))
  .map(name => {
    const path = 'dist/assets/' + name
    const buffer = readFileSync(path)
    return { path: 'assets/' + name, min: buffer.byteLength, gzip: gzipSync(buffer).byteLength, entry: 'assets/' + name === entry }
  })
  .sort((a, b) => b.min - a.min)

console.log('Chunk'.padEnd(44) + 'Minified'.padStart(12) + 'Gzip'.padStart(12))
for (const row of rows) {
  console.log((row.path + (row.entry ? ' (entry)' : '')).padEnd(44) + kb(row.min).padStart(12) + kb(row.gzip).padStart(12))
}

const entryRow = rows.find(row => row.entry)
let failed = false
if (entryRow.min > MIN_LIMIT) {
  console.error(`Entry chunk exceeds the 600 kB minified budget: ${kb(entryRow.min)}.`)
  failed = true
}
if (entryRow.gzip > GZIP_LIMIT) {
  console.error(`Entry chunk exceeds the 180 kB gzip budget: ${kb(entryRow.gzip)}.`)
  failed = true
}
console.log(`Entry budget: ${kb(MIN_LIMIT)} minified / ${kb(GZIP_LIMIT)} gzip · entry ${kb(entryRow.min)} / ${kb(entryRow.gzip)}`)
process.exit(failed ? 1 : 0)
