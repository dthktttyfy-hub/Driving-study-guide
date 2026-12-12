/**
 * Motion data for the two supplemental intersection demonstrations (#150, #151).
 *
 * This module is pure geometry with no imports beyond the tiny concept map, so
 * the unit tests can check the order of movement, the lane positions, the
 * timing and the car footprints without a browser. The board coordinates
 * follow the architect's art guide for the sd-intersection-art-v013 pack:
 * boards are 560 x 400, the roundabout ring centerline is radius 84 around
 * (280, 200), and the sprites are 44 x 26 with the nose to the right, shown at
 * 36 x 21 board units.
 *
 * Poses are spaced by arc length with eased starts and stops, so playback runs
 * at a steady speed instead of jumping between hand-placed samples. Both
 * demonstrations are supplements: the manual's own figures stay in place and
 * are never baked into, cropped or animated inside these scenes. The learner's
 * car is the lime hatchback; the other vehicle is the purple pickup.
 */

import { demoKindFor, type IntersectionDemoKind } from './intersection-links.ts'

export type { IntersectionDemoKind } from './intersection-links.ts'

export type CarPose = {
  x: number
  y: number
  rot: number
  /** True while that car shows a right turn signal. */
  signal: boolean
}

export type DemoFrame = { learner: CarPose; other: CarPose }

export type DemoStep = { frame: number; caption: string }

export type IntersectionDemoData = {
  kind: IntersectionDemoKind
  title: string
  /** Static alternative text for the whole board. */
  stageLabel: string
  legend: string
  /** Playback interval per frame, in milliseconds. */
  frameMs: number
  frames: DemoFrame[]
  steps: DemoStep[]
}

export const BOARD = { width: 560, height: 400 }
export const RING = { cx: 280, cy: 200, radius: 84 }

/** The drawn asphalt and markings of the prairie boards, for footprint checks. */
export const GEOMETRY = {
  ringInner: 65,
  ringOuter: 102,
  roadWest: 247,
  roadEast: 313,
  roadNorth: 167,
  roadSouth: 233,
  /** The north crosswalk of the roundabout board, y 38 to 50. */
  northCrosswalk: [38, 50] as const,
  /** The car footprint: 36 long by 21 wide, in board units. */
  carLength: 36,
  carWidth: 21,
}

type Point = { x: number; y: number }

const round2 = (value: number) => Math.round(value * 100) / 100
const toDegrees = (radians: number) => round2((radians * 180) / Math.PI)
const distance = (a: Point, b: Point) => Math.hypot(b.x - a.x, b.y - a.y)

/** A pose on the roundabout's circulating-lane centerline (screen angles). */
export function ringPose (theta: number, radius = RING.radius): CarPose {
  const t = (theta * Math.PI) / 180
  return {
    x: round2(RING.cx + radius * Math.cos(t)),
    y: round2(RING.cy + radius * Math.sin(t)),
    // Counterclockwise travel: the tangent for a decreasing screen angle.
    rot: toDegrees(Math.atan2(-Math.cos(t), Math.sin(t))),
    signal: false,
  }
}

/** The direction of travel on the ring at `theta`, in degrees. */
const ringTangent = (theta: number) => toDegrees(Math.atan2(-Math.cos((theta * Math.PI) / 180), Math.sin((theta * Math.PI) / 180)))

/** A point `length` units from `point` along the heading `degrees`. */
const along = (point: Point, degrees: number, length: number): Point => ({
  x: round2(point.x + length * Math.cos((degrees * Math.PI) / 180)),
  y: round2(point.y + length * Math.sin((degrees * Math.PI) / 180)),
})

/** Samples a quadratic Bezier as `steps + 1` points including both ends. */
function quad (p0: Point, p1: Point, p2: Point, steps: number): Point[] {
  return Array.from({ length: steps + 1 }, (_, index) => {
    const t = index / steps
    const a = (1 - t) * (1 - t)
    const b = 2 * t * (1 - t)
    const c = t * t
    return { x: round2(a * p0.x + b * p1.x + c * p2.x), y: round2(a * p0.y + b * p1.y + c * p2.y) }
  })
}

/** Samples a cubic Bezier as `steps + 1` points including both ends. */
function cubic (p0: Point, p1: Point, p2: Point, p3: Point, steps: number): Point[] {
  return Array.from({ length: steps + 1 }, (_, index) => {
    const t = index / steps
    const a = (1 - t) ** 3
    const b = 3 * (1 - t) ** 2 * t
    const c = 3 * (1 - t) * t * t
    const d = t ** 3
    return { x: round2(a * p0.x + b * p1.x + c * p2.x + d * p3.x), y: round2(a * p0.y + b * p1.y + c * p2.y + d * p3.y) }
  })
}

/** Ring points from `from` down to `to`, every 2 degrees. */
function arc (from: number, to: number, radius = RING.radius): Point[] {
  const points: Point[] = []
  for (let theta = from; theta > to; theta -= 2) points.push(ringPose(theta, radius))
  points.push(ringPose(to, radius))
  return points
}

/** Removes consecutive duplicate or near-duplicate waypoints. */
function dedupe (points: Point[]): Point[] {
  return points.filter((point, index) => index === 0 || distance(point, points[index - 1]) > 0.01)
}

/**
 * Walks a polyline at a steady speed, one pose per frame interval, with a
 * smooth ramp-up when `easeIn` and a ramp-down to a full stop when `easeOut`.
 * The heading at each pose comes from a local tangent window, so rotation is
 * continuous even where hand-placed waypoints are sparse.
 */
function walkPath (points: Point[], { frameMs, speed, easeMs = 450, easeIn = false, easeOut = false, signal = () => false }: {
  frameMs: number
  /** Steady speed in board units per millisecond. */
  speed: number
  easeMs?: number
  easeIn?: boolean
  easeOut?: boolean
  signal?: (pose: Point) => boolean
}): CarPose[] {
  const path = dedupe(points)
  const lengths: number[] = []
  let total = 0
  for (let index = 0; index < path.length - 1; index++) {
    const length = distance(path[index], path[index + 1])
    lengths.push(length)
    total += length
  }
  const at = (s: number): Point => {
    let remaining = Math.max(0, Math.min(total, s))
    for (let index = 0; index < lengths.length; index++) {
      if (remaining <= lengths[index]) {
        const t = lengths[index] === 0 ? 0 : remaining / lengths[index]
        return { x: path[index].x + (path[index + 1].x - path[index].x) * t, y: path[index].y + (path[index + 1].y - path[index].y) * t }
      }
      remaining -= lengths[index]
    }
    return path.at(-1)!
  }
  const tangent = (s: number): number => {
    const window = 2.5
    const back = at(s - window)
    const ahead = at(s + window)
    if (distance(back, ahead) < 0.01) return 0
    return toDegrees(Math.atan2(ahead.y - back.y, ahead.x - back.x))
  }
  const acceleration = speed / easeMs
  const frames: CarPose[] = []
  let s = 0
  let v = easeIn ? 0 : speed
  while (s < total - 0.001 && frames.length < 800) {
    const remaining = total - s
    let target = speed
    if (easeOut) target = Math.min(target, Math.sqrt(Math.max(0, 2 * acceleration * remaining)))
    v = v < target ? Math.min(target, v + acceleration * frameMs) : Math.max(target, v - acceleration * frameMs)
    s += Math.min(v * frameMs, remaining)
    const point = at(s)
    frames.push({ x: round2(point.x), y: round2(point.y), rot: tangent(s), signal: signal(point) })
    if (total - s < 0.001) break
  }
  return frames
}

/**
 * Drops frames after the car is fully off the board, so the walk's final
 * clamped step never shows up as a speed change in the data.
 */
function trimOffBoard (frames: CarPose[], off: (pose: CarPose) => boolean): CarPose[] {
  const end = frames.findIndex(off)
  return end < 0 ? frames : frames.slice(0, end + 1)
}

const hold = (count: number, pose: Omit<CarPose, 'signal'>): CarPose[] =>
  Array.from({ length: count }, () => ({ ...pose, signal: false }))

/** Corners of the 36 x 21 car footprint around a pose. */
export function carCorners (pose: CarPose): Point[] {
  const phi = (pose.rot * Math.PI) / 180
  const cos = Math.cos(phi)
  const sin = Math.sin(phi)
  return [[18, 10.5], [18, -10.5], [-18, 10.5], [-18, -10.5]]
    .map(([along, across]) => ({ x: pose.x + along * cos - across * sin, y: pose.y + along * sin + across * cos }))
}

const cornerRadius = (pose: CarPose) => Math.min(...carCorners(pose).map(corner => Math.hypot(corner.x - RING.cx, corner.y - RING.cy)))

function zip (learner: CarPose[], other: CarPose[]): DemoFrame[] {
  const length = Math.max(learner.length, other.length)
  return Array.from({ length }, (_, index) => ({
    learner: learner[Math.min(index, learner.length - 1)],
    other: other[Math.min(index, other.length - 1)],
  }))
}

/* ------------------------------------------------------------------ */
/* Roundabout: single-lane example. The learner faces north, waiting    */
/* south of the ring at (296, 331); the pickup is already circulating   */
/* (from 201, 229). The pickup passes the entry, exits right into the   */
/* eastbound lane at y=216, then the learner enters to the right of     */
/* the island, circulates counterclockwise up the east side, signals    */
/* right, and leaves northbound on x=296, fully past the crosswalk.     */
/* ------------------------------------------------------------------ */

const ROUNDABOUT_FRAME_MS = 80
const ROUNDABOUT_SPEED = 0.062
const PICKUP_HOLD = 8
/** The merge and exit joins, fitted against the drawn asphalt so no corner
 * of either car ever leaves it and the frame-to-frame motion stays smooth. */
const LEARNER_MERGE_START = 316
const LEARNER_MERGE_JOIN = 60
const LEARNER_EXIT_JOIN = -40
const LEARNER_EXIT_A = 25
const LEARNER_EXIT_B = 36
const LEARNER_EXIT_END = 90
const PICKUP_EXIT_JOIN = 30
const PICKUP_EXIT_A = 35
const PICKUP_EXIT_B = 45

function buildRoundabout (): IntersectionDemoData {
  // The pickup: already in the ring, counterclockwise through the southwest,
  // south and southeast quadrants, then the tangent exit into the eastbound
  // lane and east off the board, signaling as it leaves the ring.
  const pickupExit = cubic(
    ringPose(PICKUP_EXIT_JOIN),
    along(ringPose(PICKUP_EXIT_JOIN), ringTangent(PICKUP_EXIT_JOIN), PICKUP_EXIT_A),
    { x: 430 - PICKUP_EXIT_B, y: 216 },
    { x: 430, y: 216 },
    200)
  const pickupRun = trimOffBoard(walkPath(
    [...arc(160, PICKUP_EXIT_JOIN), ...pickupExit.slice(1), { x: 600, y: 216 }],
    { frameMs: ROUNDABOUT_FRAME_MS, speed: ROUNDABOUT_SPEED, easeIn: true, signal: point => point.x > 360 }),
  pose => pose.x - 18 > 560)
  const pickup = [...hold(PICKUP_HOLD, ringPose(160)), ...pickupRun]

  // The learner waits until the whole pickup is clear of the ring, then runs
  // the entry, the merger, the ring and the exit as one steady path.
  const clearFrame = pickup.findIndex((pose, index) => index > PICKUP_HOLD && cornerRadius(pose) > GEOMETRY.ringOuter)
  const learnerStart = (clearFrame < 0 ? PICKUP_HOLD + 30 : clearFrame) + 5
  const mergeJoin = ringPose(LEARNER_MERGE_JOIN)
  const mergeControl = { x: 296, y: round2(mergeJoin.y - (mergeJoin.x - 296) * Math.tan((ringTangent(LEARNER_MERGE_JOIN) * Math.PI) / 180)) }
  const learnerExit = cubic(
    ringPose(LEARNER_EXIT_JOIN),
    along(ringPose(LEARNER_EXIT_JOIN), ringTangent(LEARNER_EXIT_JOIN), LEARNER_EXIT_A),
    { x: 296, y: LEARNER_EXIT_END + LEARNER_EXIT_B },
    { x: 296, y: LEARNER_EXIT_END },
    200)
  const learnerRun = trimOffBoard(walkPath([
    { x: 296, y: 331 }, { x: 296, y: LEARNER_MERGE_START },
    ...quad({ x: 296, y: LEARNER_MERGE_START }, mergeControl, mergeJoin, 120).slice(1),
    ...arc(LEARNER_MERGE_JOIN, LEARNER_EXIT_JOIN).slice(1),
    ...learnerExit.slice(1),
    { x: 296, y: -60 },
  ], { frameMs: ROUNDABOUT_FRAME_MS, speed: ROUNDABOUT_SPEED, easeIn: true, signal: point => point.y < 145 }),
  pose => pose.y + 18 < 0)
  const learner = [...hold(learnerStart, { x: 296, y: 331, rot: -90 }), ...learnerRun]

  const frames = zip(learner, pickup)
  const passingFrame = frames.findIndex((frame, index) => index > PICKUP_HOLD && frame.other.y >= 283)
  const circulatingFrame = frames.findIndex((frame, index) => index > learnerStart + 5 && frame.learner.x > 355 && frame.learner.y < 210)
  const signalFrame = frames.findIndex((frame, index) => index > learnerStart && frame.learner.signal)
  const clearedFrame = frames.findIndex((frame, index) => index > learnerStart && frame.learner.y <= GEOMETRY.northCrosswalk[0] - 20)
  return {
    kind: 'roundabout',
    title: 'Roundabout walkthrough',
    stageLabel: 'Overhead practice board of a single-lane roundabout. Your lime hatchback waits at the southern entry with the island on its left. A purple pickup is already circulating counterclockwise.',
    legend: 'Lime hatchback: your car. Purple pickup: the other vehicle. Travel in the ring is counterclockwise.',
    frameMs: ROUNDABOUT_FRAME_MS,
    frames,
    steps: [
      { frame: 0, caption: 'Your car waits at the entry while a pickup is already circulating through the roundabout.' },
      { frame: PICKUP_HOLD + 4, caption: 'Traffic already in the roundabout has priority. The pickup keeps moving as your car waits at the yield line.' },
      { frame: passingFrame, caption: 'The pickup passes in front of your entry, counterclockwise. Your car still waits for a safe gap.' },
      { frame: learnerStart + 4, caption: 'The pickup has cleared the ring and exits right, signaling. A safe gap has opened, so your car enters to the right of the island.' },
      { frame: circulatingFrame, caption: 'Your car circulates counterclockwise up the east side, keeping the island on the left.' },
      { frame: signalFrame, caption: 'Approaching its exit, your car signals right and checks for pedestrians and cyclists at the crossings.' },
      { frame: clearedFrame, caption: 'The whole car is past the crossing, clear of pedestrians and cyclists, and leaves the walkthrough northbound.' },
    ],
  }
}

/* ------------------------------------------------------------------ */
/* Four-way stop: the hatchback heads north on x=296 from (296, 400),   */
/* the pickup heads west on y=184 from the learner's right (480, 184).  */
/* Both ease to a full stop at the same moment behind their bars:       */
/* (296, 277) and (357, 184). The pickup on the right crosses first;   */
/* the learner stays still until the entire pickup has cleared, then    */
/* proceeds straight north.                                             */
/* ------------------------------------------------------------------ */

const CROSS_FRAME_MS = 100
const CROSS_SPEED = 0.105
const CROSS_EASE_MS = 3000
const CROSS_HOLD = 5
const CROSS_APPROACH = 123

function buildCrossroads (): IntersectionDemoData {
  const approachOptions = { frameMs: CROSS_FRAME_MS, speed: CROSS_SPEED, easeMs: CROSS_EASE_MS, easeIn: true, easeOut: true }
  const approach = walkPath([{ x: 296, y: 400 }, { x: 296, y: 400 - CROSS_APPROACH }], approachOptions)
  const pickupApproach = walkPath([{ x: 480, y: 184 }, { x: 480 - CROSS_APPROACH, y: 184 }], approachOptions)
  const pickupStopped = { x: 357, y: 184, rot: 180 }
  const pickupCross = trimOffBoard(walkPath([{ x: 357, y: 184 }, { x: -60, y: 184 }], { frameMs: CROSS_FRAME_MS, speed: CROSS_SPEED, easeMs: CROSS_EASE_MS, easeIn: true }), pose => pose.x + 18 < 0)
  const pickup = [...pickupApproach, ...hold(CROSS_HOLD, pickupStopped), ...pickupCross]
  // The learner waits until the whole pickup is clear of the intersection
  // mouth (its rear corner well west of the vertical road) plus a small gap.
  const clearedFrame = pickup.findIndex((pose, index) => index > approach.length + CROSS_HOLD && pose.x + 18 < GEOMETRY.roadWest - 10)
  const learnerStart = Math.max(approach.length + CROSS_HOLD + 2, clearedFrame + 2)
  const learnerCross = trimOffBoard(walkPath([{ x: 296, y: 277 }, { x: 296, y: -60 }], { frameMs: CROSS_FRAME_MS, speed: CROSS_SPEED, easeMs: CROSS_EASE_MS, easeIn: true }), pose => pose.y + 18 < 0)
  const learner = [...approach, ...hold(learnerStart - approach.length, { x: 296, y: 277, rot: -90 }), ...learnerCross]
  const frames = zip(learner, pickup)
  const stopFrame = approach.length - 1
  const pickupStart = approach.length + CROSS_HOLD
  return {
    kind: 'crossroads',
    title: 'Four-way stop walkthrough',
    stageLabel: 'Overhead practice board of an equal four-way stop. Your lime hatchback faces north at its stop line. A purple pickup faces west at the stop line on your right.',
    legend: 'Lime hatchback: your car, headed north. Purple pickup: the other vehicle, coming from your right and headed west.',
    frameMs: CROSS_FRAME_MS,
    frames,
    steps: [
      { frame: 0, caption: 'Your car and the pickup arrive at the four-way stop at the same time.' },
      { frame: stopFrame, caption: 'Both vehicles ease to a full stop together, behind their stop lines.' },
      { frame: pickupStart + 6, caption: 'The pickup is on your right, so it moves first.' },
      { frame: learnerStart - 1, caption: 'Your car stays stopped until the entire pickup has cleared the intersection.' },
      { frame: learnerStart + 6, caption: 'The way is clear. Your car goes next, straight north.' },
      { frame: frames.length - 3, caption: 'Both cars have passed through in the right order.' },
    ],
  }
}

export const roundabout: IntersectionDemoData = buildRoundabout()
export const crossroads: IntersectionDemoData = buildCrossroads()

export const intersectionDemos = { roundabout, crossroads } as const

/** The demonstration that supplements a concept, where the app has one. */
export function demoFor (conceptId: string): IntersectionDemoData | null {
  const kind = demoKindFor(conceptId)
  return kind ? intersectionDemos[kind] : null
}
