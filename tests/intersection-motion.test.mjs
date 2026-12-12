import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { carCorners, crossroads, demoFor, GEOMETRY, ringPose, roundabout, RING } from '../src/features/intersection-motion.ts'

/**
 * The supplemental walkthroughs must show a correct driving path: who moves
 * when, which way traffic circulates, where the exits are, that the two cars
 * neither overlap nor leave the drawn asphalt (including poses between
 * frames), and that frame-to-frame motion stays smooth. These checks read the
 * same motion data the app renders, so DOM presence alone is not the evidence
 * for the order of movement (#150, #151, #152).
 */

const VISIBLE = { minX: -18, maxX: 578, minY: -18, maxY: 418 }
const visible = pose => pose.x >= VISIBLE.minX && pose.x <= VISIBLE.maxX && pose.y >= VISIBLE.minY && pose.y <= VISIBLE.maxY

/** Violation depth of one pose: > 0 outside the asphalt union, <= 0 inside. */
function footprintDepth (pose) {
  return Math.max(...carCorners(pose).map(corner => {
    const dr = Math.hypot(corner.x - RING.cx, corner.y - RING.cy)
    const ringDepth = Math.max(GEOMETRY.ringInner - dr, dr - GEOMETRY.ringOuter)
    const verticalDepth = Math.max(GEOMETRY.roadWest - corner.x, corner.x - GEOMETRY.roadEast)
    const horizontalDepth = Math.max(GEOMETRY.roadNorth - corner.y, corner.y - GEOMETRY.roadSouth)
    return Math.min(ringDepth, verticalDepth, horizontalDepth)
  }))
}

const blended = (a, b) => ({ x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, rot: (a.rot + b.rot) / 2 })
const turn = (from, to) => {
  let delta = to - from
  while (delta > 180) delta -= 360
  while (delta < -180) delta += 360
  return delta
}

/** The frame-quality verdicts the app data must always satisfy. */
function motionReport (demo) {
  const report = { worstDepth: -Infinity, worstDepthAt: null, speedChange: 0, rotChange: 0, rotJerk: 0 }
  for (const role of ['learner', 'other']) {
    const frames = demo.frames.map(frame => frame[role])
    let previousStep = null
    let previousDelta = null
    let previousIndex = -1
    for (let index = 0; index < frames.length; index++) {
      const pose = frames[index]
      const next = frames[index + 1]
      for (const sample of next ? [pose, blended(pose, next)] : [pose]) {
        if (!visible(sample)) continue
        const depth = footprintDepth(sample)
        if (depth > report.worstDepth) {
          report.worstDepth = depth
          report.worstDepthAt = { role, index, x: sample.x, y: sample.y }
        }
      }
      if (!next || !visible(pose) || !visible(next)) continue
      const step = Math.hypot(next.x - pose.x, next.y - pose.y)
      const delta = turn(pose.rot, next.rot)
      if (index === previousIndex + 1) {
        if (previousStep !== null) report.speedChange = Math.max(report.speedChange, Math.abs(step - previousStep))
        if (previousDelta !== null) report.rotJerk = Math.max(report.rotJerk, Math.abs(delta - previousDelta))
      }
      report.rotChange = Math.max(report.rotChange, Math.abs(delta))
      previousStep = step
      previousDelta = delta
      previousIndex = index
    }
  }
  return report
}

/** The minimum gap between the two car centers across the whole timeline. */
function minGap (demo) {
  return Math.min(...demo.frames.map(frame => Math.hypot(frame.learner.x - frame.other.x, frame.learner.y - frame.other.y)))
}

/** The smallest corner radius of a pose around the ring center. */
const cornerRadius = pose => Math.min(...carCorners(pose).map(corner => Math.hypot(corner.x - RING.cx, corner.y - RING.cy)))

test('every pose (and the blends between frames) keeps the whole footprint on the asphalt', () => {
  for (const demo of [roundabout, crossroads]) {
    const report = motionReport(demo)
    assert.ok(report.worstDepth <= -1.5, demo.kind + ' footprints stay 1.5 units inside the asphalt; worst was ' + report.worstDepth.toFixed(2) + ' at ' + JSON.stringify(report.worstDepthAt))
  }
})

test('frame-to-frame motion is smooth: bounded speed and rotation change', () => {
  for (const demo of [roundabout, crossroads]) {
    const report = motionReport(demo)
    assert.ok(report.speedChange <= 2.2, demo.kind + ' changes speed by at most 2.2 units per frame; saw ' + report.speedChange.toFixed(2))
    assert.ok(report.rotChange <= 12, demo.kind + ' turns at most 12 degrees per frame; saw ' + report.rotChange.toFixed(2))
    assert.ok(report.rotJerk <= 6.5, demo.kind + ' rotation eases smoothly; jerk saw ' + report.rotJerk.toFixed(2))
  }
})

test('the motion limits catch the pre-review v1 data', () => {
  // The snapshot recorded from the first submitted revision of this branch
  // (88 + 46 frames). It violated the footprint, speed and rotation limits
  // the review flagged; if this fixture ever passes, the checks have been
  // weakened.
  const snapshot = JSON.parse(readFileSync(new URL('./fixtures/intersection-motion-v1.frames.json', import.meta.url), 'utf8'))
  const v1Roundabout = { kind: 'roundabout', frames: snapshot.roundabout }
  const v1Crossroads = { kind: 'crossroads', frames: snapshot.crossroads }
  const roundaboutReport = motionReport(v1Roundabout)
  const crossroadsReport = motionReport(v1Crossroads)
  assert.ok(roundaboutReport.worstDepth > 0, 'v1 left the asphalt by ' + roundaboutReport.worstDepth.toFixed(2))
  assert.ok(roundaboutReport.speedChange > 5, 'v1 speed jumps by ' + roundaboutReport.speedChange.toFixed(2))
  assert.ok(roundaboutReport.rotChange > 12, 'v1 rotates ' + roundaboutReport.rotChange.toFixed(2) + ' degrees in one frame')
  assert.ok(crossroadsReport.speedChange > 5, 'v1 four-way speed jumps by ' + crossroadsReport.speedChange.toFixed(2))
})

test('the roundabout follows the art guide: wait, circulate, gap, enter, exit', () => {
  const first = roundabout.frames[0]
  assert.deepEqual({ x: first.learner.x, y: first.learner.y }, { x: 296, y: 331 })
  assert.equal(first.learner.rot, -90)
  assert.ok(Math.abs(Math.hypot(first.other.x - RING.cx, first.other.y - RING.cy) - 84) < 0.5, 'the pickup begins on the ring centerline')
  assert.ok(minGap(roundabout) >= 30, 'the cars never come closer than 30 units')

  // The learner waits until the whole pickup is clear of the ring.
  const clearFrame = roundabout.frames.findIndex((frame, index) => index > 8 && cornerRadius(frame.other) > GEOMETRY.ringOuter)
  const learnerStart = roundabout.frames.findIndex(frame => frame.learner.y !== 331 || frame.learner.x !== 296)
  assert.ok(clearFrame > 30 && learnerStart > clearFrame, 'the learner waits until the pickup is fully clear, then a gap')
  for (let index = 0; index < learnerStart; index++) {
    const frame = roundabout.frames[index]
    assert.equal(frame.learner.x, 296, 'learner holds x at frame ' + index)
    assert.equal(frame.learner.y, 331, 'learner holds y at frame ' + index)
  }
  for (let index = 0; index < clearFrame; index++) {
    const pickup = roundabout.frames[index].other
    assert.ok(cornerRadius(pickup) <= GEOMETRY.ringOuter, 'the pickup is still in the ring while the learner waits (frame ' + index + ')')
  }

  // The pickup circulates counterclockwise: on the centerline, angle decreasing.
  const moving = roundabout.frames.slice(8, 60).map(frame => frame.other).filter(pose => Math.abs(Math.hypot(pose.x - RING.cx, pose.y - RING.cy) - 84) < 0.5)
  assert.ok(moving.length > 20, 'the pickup circulates through the ring')
  const angles = moving.map(pose => (Math.atan2(pose.y - RING.cy, pose.x - RING.cx) * 180) / Math.PI)
  for (let index = 1; index < angles.length; index++) assert.ok(angles[index] < angles[index - 1], 'pickup angle decreases (counterclockwise)')

  // The pickup exits right into the eastbound lane, signaling near the exit.
  const exit = roundabout.frames.at(-1).other
  assert.equal(exit.y, 216)
  assert.equal(exit.rot, 0)
  const signaled = roundabout.frames.map((frame, index) => ({ signal: frame.other.signal, index })).filter(entry => entry.signal)
  assert.ok(signaled.length > 5, 'the pickup signals its exit')
  assert.ok(signaled.every(entry => roundabout.frames[entry.index].other.x > 350), 'the pickup signals only near its exit')

  // The learner circulates counterclockwise up the east side, then exits north.
  const learnerRing = roundabout.frames
    .map((frame, index) => ({ pose: frame.learner, index }))
    .filter(({ pose, index }) => index >= learnerStart && Math.abs(Math.hypot(pose.x - RING.cx, pose.y - RING.cy) - 84) < 0.5)
  assert.ok(learnerRing.length > 20, 'the learner circulates through the ring')
  for (let index = 1; index < learnerRing.length; index++) {
    const before = (Math.atan2(learnerRing[index - 1].pose.y - RING.cy, learnerRing[index - 1].pose.x - RING.cx) * 180) / Math.PI
    const after = (Math.atan2(learnerRing[index].pose.y - RING.cy, learnerRing[index].pose.x - RING.cx) * 180) / Math.PI
    assert.ok(after < before, 'learner angle decreases (counterclockwise)')
  }
  const last = roundabout.frames.at(-1).learner
  assert.equal(last.x, 296)
  assert.ok(last.y <= -17.9, 'the learner leaves north; ended at y ' + last.y)
  assert.equal(last.rot, -90)

  // The learner signals right only as it approaches its exit.
  const signalStart = roundabout.frames.findIndex(frame => frame.learner.signal)
  assert.ok(signalStart > learnerStart + 25, 'the learner signals late, near the exit')
  assert.ok(roundabout.frames.slice(learnerStart, signalStart).every(frame => !frame.learner.signal), 'no signal while entering or circulating')
})

test('every roundabout caption matches the frame it stands on', () => {
  const steps = roundabout.steps
  for (const step of steps) assert.ok(step.frame >= 0 && step.frame < roundabout.frames.length, 'step frames are inside the sequence')
  for (let index = 1; index < steps.length; index++) assert.ok(steps[index].frame > steps[index - 1].frame, 'step frames increase')

  const waiting = roundabout.frames[steps[0].frame]
  assert.deepEqual({ x: waiting.learner.x, y: waiting.learner.y }, { x: 296, y: 331 })
  const priority = roundabout.frames[steps[1].frame]
  const priorityStart = { x: 201.07, y: 228.73 }
  assert.ok(Math.hypot(priority.other.x - priorityStart.x, priority.other.y - priorityStart.y) < 16, 'the priority caption stands as the pickup starts moving')
  const passing = roundabout.frames[steps[2].frame]
  assert.ok(passing.other.y >= 280 && passing.other.x > 240 && passing.other.x < 320, 'the pickup stands in front of the entry')
  assert.equal(passing.learner.y, 331, 'the learner still waits while the pickup passes')
  const gap = roundabout.frames[steps[3].frame]
  assert.ok(cornerRadius(gap.other) > GEOMETRY.ringOuter, 'the pickup has cleared the ring at the safe-gap caption')
  assert.ok(gap.learner.y < 328, 'the learner has visibly started to enter at the safe-gap caption')
  const circulating = roundabout.frames[steps[4].frame]
  assert.ok(circulating.learner.x > 355 && circulating.learner.y < 210, 'the learner stands on the east side of the ring')
  const signal = roundabout.frames[steps[5].frame]
  assert.equal(signal.learner.signal, true, 'the signal caption shows the right signal')
  assert.ok(signal.learner.y > GEOMETRY.northCrosswalk[1], 'the signal caption stands before the crosswalk')
  const cleared = roundabout.frames[steps[6].frame]
  assert.ok(cleared.learner.y + GEOMETRY.carLength / 2 < GEOMETRY.northCrosswalk[0], 'the whole car is past the north crosswalk: rear at ' + (cleared.learner.y + 18).toFixed(1))
})

test('the four-way stop gives the right-hand pickup the first move', () => {
  const stopped = crossroads.frames[crossroads.steps[1].frame]
  assert.deepEqual({ x: stopped.learner.x, y: stopped.learner.y }, { x: 296, y: 277 })
  assert.deepEqual({ x: stopped.other.x, y: stopped.other.y }, { x: 357, y: 184 })
  assert.equal(stopped.learner.rot, -90)
  assert.equal(stopped.other.rot, 180)
  assert.ok(minGap(crossroads) >= 30, 'the cars never come closer than 30 units')

  // Both approaches stop together: same distance, same easing, same frame.
  const stopFrame = crossroads.steps[1].frame
  const pickupStart = crossroads.frames.findIndex((frame, index) => index > stopFrame && frame.other.x !== 357)
  const learnerStart = crossroads.frames.findIndex((frame, index) => index > stopFrame && frame.learner.y !== 277)
  for (let index = stopFrame; index < pickupStart; index++) {
    assert.equal(crossroads.frames[index].learner.y, 277, 'the learner waits at its bar')
    assert.equal(crossroads.frames[index].other.x, 357, 'the pickup waits at its bar')
  }

  // The pickup on the right crosses first, while the learner stays still.
  assert.ok(pickupStart < learnerStart, 'the pickup moves before the learner')
  for (let index = pickupStart; index < learnerStart; index++) {
    assert.equal(crossroads.frames[index].learner.y, 277, 'the learner waits during the crossing')
  }
  // The learner only moves once the entire pickup has cleared the intersection.
  for (let index = pickupStart; index < learnerStart; index++) {
    const rear = crossroads.frames[index].other.x + GEOMETRY.carLength / 2
    if (index >= learnerStart - 3) assert.ok(rear < GEOMETRY.roadWest, 'the pickup is fully clear before the learner moves at frame ' + index)
  }
  // The captions stand where the movement is visible.
  assert.ok(crossroads.steps[2].frame > pickupStart && crossroads.frames[crossroads.steps[2].frame].other.x < 357 - 4, 'the moves-first caption shows visible movement')
  assert.equal(crossroads.frames[crossroads.steps[3].frame].learner.y, 277, 'the wait caption stands while the learner is still')
  assert.ok(crossroads.steps[4].frame > learnerStart && crossroads.frames[crossroads.steps[4].frame].learner.y < 277 - 4, 'the goes-next caption shows visible movement')

  // Both keep their lanes and leave the board.
  for (const frame of crossroads.frames) {
    assert.equal(frame.learner.x, 296, 'the learner travels straight north')
    assert.equal(frame.other.y, 184, 'the pickup travels straight west')
  }
  const exit = crossroads.frames.at(-1)
  assert.ok(exit.other.x <= -17.9, 'the pickup leaves to the west; ended at x ' + exit.other.x)
  assert.ok(exit.learner.y <= -17.9, 'the learner leaves to the north; ended at y ' + exit.learner.y)
  assert.ok(crossroads.steps.some(step => /on your right, so it moves first/.test(step.caption)), 'the captions state the rule')
  assert.ok(crossroads.steps.some(step => /entire pickup has cleared/.test(step.caption)), 'the captions state the full-clear duty')
})

test('the walkthrough lookup covers the matching learn concepts only', () => {
  assert.equal(demoFor('roundabout'), roundabout)
  assert.equal(demoFor('roundabout-exit'), roundabout)
  assert.equal(demoFor('equal-arrival'), crossroads)
  assert.equal(demoFor('turn-left'), null)
  assert.equal(demoFor('crosswalk'), null)
})

test('ring poses stay on the centerline and face the counterclockwise tangent', () => {
  for (let theta = 180; theta >= -180; theta -= 15) {
    const pose = ringPose(theta)
    assert.ok(Math.abs(Math.hypot(pose.x - RING.cx, pose.y - RING.cy) - 84) < 0.05, 'radius at ' + theta)
    const t = (theta * Math.PI) / 180
    const radius = [Math.cos(t), Math.sin(t)]
    const direction = [Math.sin(t), -Math.cos(t)]
    assert.ok(Math.abs(radius[0] * direction[0] + radius[1] * direction[1]) < 1e-9, 'tangent is perpendicular at ' + theta)
    assert.ok(radius[0] * direction[1] - radius[1] * direction[0] < 0, 'tangent turns counterclockwise at ' + theta)
    const expected = (Math.atan2(direction[1], direction[0]) * 180) / Math.PI
    const delta = Math.abs(pose.rot - expected)
    assert.ok(Math.min(delta, Math.abs(delta - 360)) < 0.6, 'heading matches the tangent at ' + theta)
  }
})
