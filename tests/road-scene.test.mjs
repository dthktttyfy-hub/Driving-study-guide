import assert from 'node:assert/strict'
import test from 'node:test'
import { frameIndexAt, positionAt, roadScenes, sceneDuration, sceneForConcept } from '../src/study/road-scene.ts'

test('both road scenes have four concise, named frames and a decisive clue', () => {
  for (const id of ['junction', 'hazard']) {
    const spec = roadScenes[id]
    assert.equal(spec.id, id)
    assert.equal(spec.frames.length, 4)
    assert(spec.stepMs > 0)
    assert.equal(spec.stepMs, 800)
    assert(spec.label.trim().length > 0)
    assert(spec.decision.trim().length > 0)
    assert(spec.clue.trim().length > 0)
    for (const frame of spec.frames) {
      assert(frame.caption.trim().length > 0)
      assert(frame.caption.length <= 70, id + ' caption is concise: ' + frame.caption)
      assert(Number.isFinite(frame.x) && Number.isFinite(frame.y) && Number.isFinite(frame.angle))
    }
  }
})

test('scene duration spans the four ordered frames', () => {
  for (const spec of Object.values(roadScenes)) {
    assert.equal(sceneDuration(spec), 3 * spec.stepMs)
    assert.equal(sceneDuration(spec), 2400)
  }
})

test('frameIndexAt clamps to the frame timeline', () => {
  const spec = roadScenes.junction
  assert.equal(frameIndexAt(spec, -100), 0)
  assert.equal(frameIndexAt(spec, 0), 0)
  assert.equal(frameIndexAt(spec, spec.stepMs - 1), 0)
  assert.equal(frameIndexAt(spec, spec.stepMs), 1)
  assert.equal(frameIndexAt(spec, spec.stepMs * 2), 2)
  assert.equal(frameIndexAt(spec, sceneDuration(spec)), 3)
  assert.equal(frameIndexAt(spec, sceneDuration(spec) + 5000), 3)
})

test('positionAt interpolates between frames and clamps at both ends', () => {
  const spec = roadScenes.junction
  const first = spec.frames[0]
  const second = spec.frames[1]
  const last = spec.frames[spec.frames.length - 1]
  const middle = positionAt(spec, spec.stepMs / 2)
  assert.equal(middle.frame, 0)
  assert.equal(middle.done, false)
  assert.equal(middle.x, (first.x + second.x) / 2)
  assert.equal(middle.y, (first.y + second.y) / 2)
  assert.equal(middle.angle, (first.angle + second.angle) / 2)

  const before = positionAt(spec, -250)
  assert.deepEqual(before, { frame: 0, x: first.x, y: first.y, angle: first.angle, done: false })

  const after = positionAt(spec, sceneDuration(spec) + 1000)
  assert.deepEqual(after, { frame: 3, x: last.x, y: last.y, angle: last.angle, done: true })
  assert.deepEqual(positionAt(spec, sceneDuration(spec)), after)
})

test('sceneForConcept maps only the junction and crosswalk checks', () => {
  assert.equal(sceneForConcept('equal-arrival'), 'junction')
  assert.equal(sceneForConcept('crosswalk'), 'hazard')
  assert.equal(sceneForConcept('stop-sign'), undefined)
  assert.equal(sceneForConcept(''), undefined)
})
