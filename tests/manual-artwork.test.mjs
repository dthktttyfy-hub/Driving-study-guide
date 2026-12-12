import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import test from 'node:test'

/**
 * The owner's rule: the manual's own images are used exactly, because the
 * scored questions test against them (#150, #152). This check compares every
 * bundled manual asset against the blob hashes recorded from main 4291ce3
 * before the milestone-15 work: the PDF, the printed figures, the page scans
 * and everything else under public/manual. Supplemental illustrations live
 * under src/assets and never replace these files.
 *
 * If a manual asset ever needs to change, that must be a deliberate release
 * decision: update the manifest in the same commit and say so in the PR.
 */

const manifestUrl = new URL('./fixtures/manual-assets.sha256.txt', import.meta.url)
const manualDirectory = new URL('../public/manual/', import.meta.url)

const manifest = new Map(
  readFileSync(manifestUrl, 'utf8').trim().split(/\r?\n/)
    .map(line => line.split(' *'))
    .map(([hash, file]) => [file, hash]),
)

test('the recorded manual asset list matches the bundled files', () => {
  const files = readdirSync(manualDirectory, { recursive: true, withFileTypes: true })
    .filter(entry => entry.isFile())
    .map(entry => (entry.parentPath.replace(/[\\/]+$/, '') + '/' + entry.name).split('\\').join('/'))
    .map(path => path.slice(path.indexOf('/manual/') + '/manual/'.length))
    .sort()
  assert.deepEqual(files, [...manifest.keys()].sort(), 'public/manual must contain exactly the recorded files')
  assert.ok(files.length >= 149, 'the pinned manual still ships its full asset set')
})

test('every manual asset is byte-identical to the version recorded at the PR base', () => {
  for (const [file, expected] of manifest) {
    const bytes = readFileSync(new URL(file, manualDirectory))
    const digest = createHash('sha256').update(bytes).digest('hex')
    assert.equal(digest, expected, file + ' changed since the milestone-15 base')
  }
})

test('the two intersection figures used by the scored questions are unchanged', () => {
  // The equal-arrival diagram on p. 31 and the roundabout entry diagram (pp.
  // 39-40, roundabout-entry.jpg) are the figures the scored questions show.
  for (const file of ['equal-arrival.png', 'roundabout-entry.jpg', 'roundabout.png']) {
    const digest = createHash('sha256').update(readFileSync(new URL(file, manualDirectory))).digest('hex')
    assert.equal(digest, manifest.get(file), file + ' must stay byte-identical')
  }
})
