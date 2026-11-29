import assert from 'node:assert/strict'
import test from 'node:test'
import { blankProfile, normalizeProfile, validProfile, vehicleColors, vehicles } from '../src/profile/profile.ts'
import { decodeBackup, encodeBackup } from '../src/state/backup.ts'
import { emptyProgress } from '../src/state/model.ts'

test('the garage has distinct designs and supports every vehicle and named color pair', () => {
  assert.ok(vehicles.length >= 10)
  assert.equal(new Set(vehicles.map(vehicle => vehicle.shape)).size, vehicles.length)
  assert.equal(new Set(vehicles.map(vehicle => vehicle.id)).size, vehicles.length)
  for (const { id } of vehicles) for (const { id: color } of vehicleColors) {
    assert.equal(validProfile({ ...blankProfile, vehicle: { id, color } }), true)
  }
})

test('legacy backups omit the optional profile and named profiles round-trip through Files', () => {
  assert.equal(decodeBackup(encodeBackup(emptyProgress(), 2), 2).progress.profile, undefined)
  assert.equal(normalizeProfile(blankProfile), undefined)
  const profile = normalizeProfile({ firstName: ' Sue ', lastName: ' Test ', vehicle: { id: 'coupe', color: 'plum' } })
  assert.deepEqual(decodeBackup(encodeBackup({ ...emptyProgress(), profile }, 2), 2).progress.profile,
    { firstName: 'Sue', lastName: 'Test', vehicle: { id: 'coupe', color: 'plum' } })
  assert.throws(() => decodeBackup(encodeBackup({ ...emptyProgress(), profile: { ...profile, vehicle: { id: 'unknown', color: 'plum' } } }, 2), 2))
})
