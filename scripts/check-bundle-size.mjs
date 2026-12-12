/**
 * Enforce the entry-chunk size budget (#128). Reads the built dist/, prints a
 * table of every JavaScript chunk, and fails when the entry chunk (the module
 * script referenced by index.html) exceeds 620 kB minified or 185 kB gzip.
 *
 * The limit rose from 600/180 in v0.12.0: `main` already measured 600.0 kB
 * minified / 176.4 kB gzip before this milestone, and the curriculum-audit
 * fixes (#135–#142) grew the eagerly bundled bank (content.json + recall.json)
 * from 267 to 273 objectives with corrected wording: measured after this
 * milestone at 613.9 kB / 180.3 kB gzip. The typed manual evidence stays in
 * its lazy chunk, so only the curriculum bank affects the entry budget.
 *
 * Measured before v0.13.0: 615.1 kB / 180.7 kB gzip. The intersection
 * walkthroughs (#150–#152) ship as a lazy chunk plus artwork files, so the
 * v0.12.0 limit still holds with the walkthroughs included.
 */
import { readFileSync, readdirSync } from 'node:fs'
import { gzipSync } from 'node:zlib'

const MIN_LIMIT = 620_000
const GZIP_LIMIT = 185_000
const kb = bytes => (bytes / 1000).toFixed(1) + ' kB'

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
  console.error(`Entry chunk exceeds the ${kb(MIN_LIMIT)} minified budget: ${kb(entryRow.min)}.`)
  failed = true
}
if (entryRow.gzip > GZIP_LIMIT) {
  console.error(`Entry chunk exceeds the ${kb(GZIP_LIMIT)} gzip budget: ${kb(entryRow.gzip)}.`)
  failed = true
}
console.log(`Entry budget: ${kb(MIN_LIMIT)} minified / ${kb(GZIP_LIMIT)} gzip · entry ${kb(entryRow.min)} / ${kb(entryRow.gzip)}`)
process.exit(failed ? 1 : 0)
