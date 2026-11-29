import assert from 'node:assert/strict'
import test from 'node:test'
import { createHash } from 'node:crypto'
import { defaultSound, readSoundPreferences, shouldPlayMusic, synthesize } from '../src/audio/sound-design.ts'

test('sound starts disabled and preferences independently control music and effects', () => {
  assert.deepEqual(readSoundPreferences(null), defaultSound)
  assert.deepEqual(readSoundPreferences('bad json'), defaultSound)
  assert.deepEqual(readSoundPreferences('{"music":true,"effects":false}'), { music: true, effects: false })
  assert.deepEqual(readSoundPreferences('{"effects":true}'), { music: false, effects: true })
  assert.equal(shouldPlayMusic({ music: true, effects: false }, true, true), true)
  assert.equal(shouldPlayMusic({ music: true, effects: false }, false, true), false)
  assert.equal(shouldPlayMusic({ music: true, effects: false }, true, false), false)
  assert.equal(shouldPlayMusic({ music: false, effects: true }, true, true), false)
})

test('the original offline loop and four cues are distinct, audible and bounded', () => {
  const rate = 8000
  const ids = new Set()
  for (const track of ['menu', 'correct', 'incorrect', 'ignition', 'reward']) {
    const samples = synthesize(track, rate)
    assert.ok(samples.length > rate * .2)
    assert.ok(samples.every(sample => Number.isFinite(sample) && Math.abs(sample) <= 1))
    assert.ok(samples.some(sample => Math.abs(sample) > .1))
    assert.ok(Math.abs(samples[0]) < .01 && Math.abs(samples.at(-1)) < .01)
    ids.add(createHash('sha256').update(new Uint8Array(samples.buffer)).digest('hex'))
  }
  assert.equal(ids.size, 5)
})
