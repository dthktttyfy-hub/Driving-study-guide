// Counts the image placements the pinned manual actually prints, straight from
// the PDF bytes, and compares them with the versioned placement inventory.
// Run with: node scripts/verify-manual-placements.mjs [pdf] [inventory]
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import zlib from 'node:zlib'

const defaultPdf = fileURLToPath(new URL('../public/manual/driver-license-manual-2025-english.pdf', import.meta.url))
const defaultInventory = fileURLToPath(new URL('../src/curriculum/manual-placements.json', import.meta.url))

/** Every image the PDF draws, one entry per draw, in page order. */
export function countPlacements (pdfPath = defaultPdf) {
  const buf = readFileSync(pdfPath)
  const text = buf.toString('latin1')

  const objects = new Map()
  const re = /(\d+) 0 obj\b/g
  let match
  while ((match = re.exec(text))) {
    const num = Number(match[1])
    const bodyStart = re.lastIndex
    const end = text.indexOf('endobj', bodyStart)
    objects.set(num, { num, bodyStart, text: text.slice(bodyStart, end) })
  }

  for (const object of objects.values()) {
    const at = object.text.indexOf('stream')
    if (at === -1 || !/^stream\b/.test(object.text.slice(at).trimStart())) continue
    const head = object.text.slice(0, at)
    const length = /\/Length\s+(\d+)/.exec(head)?.[1]
    let start = object.text.indexOf('stream', at) + 'stream'.length
    if (object.text[start] === '\r') start++
    if (object.text[start] === '\n') start++
    const absolute = object.bodyStart + start
    if (length !== undefined && /^\s*endstream/.test(text.slice(absolute + Number(length), absolute + Number(length) + 12))) {
      object.stream = buf.subarray(absolute, absolute + Number(length))
    } else {
      object.stream = buf.subarray(absolute, text.indexOf('endstream', absolute))
    }
    object.flate = /\/Filter\s*\/FlateDecode/.test(head)
  }

  const inflate = object => {
    if (!object?.stream) return ''
    if (object.flate) {
      try { return zlib.inflateSync(object.stream).toString('latin1') } catch { return '' }
    }
    return object.stream.toString('latin1')
  }

  const images = new Set()
  const forms = new Set()
  for (const [num, object] of objects) {
    if (/\/Subtype\s*\/Image\b/.test(object.text) && /\/Type\s*\/XObject\b/.test(object.text)) images.add(num)
    if (/\/Subtype\s*\/Form\b/.test(object.text)) forms.add(num)
  }

  const namesOf = object => {
    if (!object) return {}
    let resources = object.text
    const ref = /\/Resources\s+(\d+)\s+0\s+R/.exec(object.text)
    if (ref) resources = objects.get(Number(ref[1]))?.text ?? ''
    const xObject = resources.indexOf('/XObject')
    const names = {}
    if (xObject === -1) return names
    for (const entry of resources.slice(xObject).matchAll(/\/([A-Za-z0-9_.-]+)\s+(\d+)\s+0\s+R/g)) names[entry[1]] = Number(entry[2])
    return names
  }

  const draws = (content, names, depth) => {
    let count = 0
    for (const op of content.matchAll(/\/([A-Za-z0-9_.-]+)\s+Do\b/g)) {
      const ref = names[op[1]]
      if (ref === undefined) continue
      if (images.has(ref)) count++
      else if (forms.has(ref) && depth < 8) {
        const form = objects.get(ref)
        count += draws(inflate(form), namesOf(form), depth + 1)
      }
    }
    return count
  }

  const perPage = []
  for (const object of objects.values()) {
    if (!/\/Type\s*\/Page\b/.test(object.text) || /\/Type\s*\/Pages\b/.test(object.text)) continue
    const content = /\/Contents\s*(\[[^\]]*\]|\d+\s+0\s+R)/.exec(object.text)
    let count = 0
    if (content) {
      for (const ref of content[1].matchAll(/(\d+)\s+0\s+R/g)) {
        count += draws(inflate(objects.get(Number(ref[1]))), namesOf(object), 0)
      }
    }
    perPage.push(count)
  }
  return perPage
}

/** Compares the independent count with the inventory's per-page placement ids. */
export function comparePlacements (perPage, inventory) {
  const found = []
  perPage.forEach((count, index) => {
    const page = index + 1
    const ids = inventory.placements.filter(entry => entry.page === page).map(entry => entry.id)
    if (ids.length !== count) found.push(`page ${page}: PDF prints ${count} image placements, inventory records ${ids.length}${ids.length ? ' (' + ids.join(', ') + ')' : ''}`)
    for (const id of ids) {
      if (!id.startsWith(page + '.')) found.push(`${id} is filed under page ${page}`)
    }
  })
  const total = perPage.reduce((sum, count) => sum + count, 0)
  const recorded = inventory.placements.length
  if (total !== recorded) found.push(`the PDF draws ${total} placements, the inventory records ${recorded}`)
  return { total, recorded, problems: found }
}

function main () {
  const perPage = countPlacements(process.argv[2] ?? defaultPdf)
  const inventory = JSON.parse(readFileSync(process.argv[3] ?? defaultInventory, 'utf8'))
  const { total, recorded, problems } = comparePlacements(perPage, inventory)
  if (problems.length) {
    for (const problem of problems) console.error('MISMATCH: ' + problem)
    process.exitCode = 1
    return
  }
  console.log(`Independent count: the pinned PDF draws ${total} image placements across ${perPage.filter(Boolean).length} pages, matching the ${recorded} recorded in the inventory.`)
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) main()
