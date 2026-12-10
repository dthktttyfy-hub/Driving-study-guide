import assert from 'node:assert/strict'
import test from 'node:test'
import { backupDue, requestPersistence } from '../src/state/durability.ts'

const day = 24 * 60 * 60 * 1000
const now = new Date(2026, 11, 9, 12).getTime()

test('requestPersistence reports the protection level and never throws', async () => {
  assert.equal(await requestPersistence({ persisted: async () => true }), 'persisted')
  assert.equal(await requestPersistence({ persisted: async () => false, persist: async () => true }), 'persisted')
  assert.equal(await requestPersistence({ persisted: async () => false, persist: async () => false }), 'best-effort')
  assert.equal(await requestPersistence({ persisted: async () => false }), 'best-effort')
  assert.equal(await requestPersistence({}), 'unsupported')
  assert.equal(await requestPersistence(undefined), 'unsupported')
  assert.equal(await requestPersistence({ persisted: async () => { throw new Error('denied') } }), 'unsupported')
  assert.equal(await requestPersistence({ persisted: async () => false, persist: async () => { throw new Error('denied') } }), 'unsupported')
})

test('backupDue asks for a backup only for progress without a fresh one', () => {
  assert.equal(backupDue(undefined, false, now), false)
  assert.equal(backupDue(now - 30 * day, false, now), false)
  assert.equal(backupDue(undefined, true, now), true)
  assert.equal(backupDue(now - 13 * day, true, now), false)
  assert.equal(backupDue(now - 14 * day, true, now), true)
  assert.equal(backupDue(now - 30 * day, true, now), true)
})
