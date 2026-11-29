import assert from 'node:assert/strict'
import test from 'node:test'
import { buildInfo } from '../scripts/build-info.mjs'

test('build metadata labels the artifact with the package version and a UTC timestamp', () => {
  const info = buildInfo('0.1.0', new Date('2026-11-28T15:43:00-06:00'), 'candidate-a')
  assert.equal(info.version, '0.1.0')
  assert.equal(info.buildDate, '2026-11-28T21:43:00.000Z')
  assert.match(info.buildId, /^[a-f0-9]{12}$/)
})

test('builds of the same version at the same time still have distinct identifiers', () => {
  const now = new Date('2026-11-28T21:43:00Z')
  assert.notEqual(buildInfo('0.1.0', now, 'candidate-a').buildId, buildInfo('0.1.0', now, 'candidate-b').buildId)
})
