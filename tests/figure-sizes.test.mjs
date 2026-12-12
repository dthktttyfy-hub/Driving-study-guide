import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import check from '../src/curriculum/knowledge-check.json' with { type: 'json' }
import figures from '../src/curriculum/manual-figures.json' with { type: 'json' }
import { manualPageImages, manualPageScan } from '../src/study/manual.ts'

/**
 * Screens reserve room for a manual picture from its recorded size, so the
 * answers below never move when it loads (#149). A wrong size would reserve the
 * wrong room, so every record is compared with the image file itself.
 */

const manualDirectory = new URL('../public/manual/', import.meta.url)

/** Width and height from a PNG header or a JPEG frame header. */
function imageSize (file) {
  const bytes = readFileSync(new URL(file, manualDirectory))
  if (bytes.readUInt32BE(0) === 0x89504e47) return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) }
  assert.equal(bytes.readUInt16BE(0), 0xffd8, file + ' is a PNG or a JPEG')
  for (let at = 2; at < bytes.length;) {
    const marker = bytes.readUInt16BE(at)
    const frame = marker >= 0xffc0 && marker <= 0xffcf && ![0xffc4, 0xffc8, 0xffcc].includes(marker)
    if (frame) return { width: bytes.readUInt16BE(at + 7), height: bytes.readUInt16BE(at + 5) }
    at += 2 + bytes.readUInt16BE(at + 2)
  }
  throw new Error(file + ' has no frame header')
}

test('every manual figure records the size of its image file', () => {
  for (const [id, figure] of Object.entries(figures)) {
    const file = (figure.file ?? id) + (figure.format === 'jpeg' ? '.jpg' : '.png')
    assert.deepEqual({ width: figure.width, height: figure.height }, imageSize(file), id)
  }
})

test('the knowledge check records the size of its pictures', () => {
  for (const question of check.questions) {
    if (question.figure) assert.deepEqual({ width: question.figure.width, height: question.figure.height }, imageSize(question.figure.file))
    for (const file of question.optionFigures ?? []) assert.deepEqual(question.optionFigureSize, imageSize(file), file)
  }
})

test('every page scan has the recorded scan size', () => {
  for (const page of Object.keys(manualPageImages)) assert.deepEqual(manualPageScan, imageSize('pages/page-' + page + '.jpg'))
})
