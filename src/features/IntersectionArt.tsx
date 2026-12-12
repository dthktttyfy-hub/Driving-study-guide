import { useEffect, useState } from 'react'
import type { CarPose, IntersectionDemoData } from './intersection-motion'
import { BOARD, crossroads, roundabout } from './intersection-motion'
import './intersections.css'
import circleBoard from '../assets/intersection/prairie-circle.svg'
import crossroadsBoard from '../assets/intersection/prairie-crossroads.svg'
import hatchSprite from '../assets/intersection/learner-hatch.svg'
import pickupSprite from '../assets/intersection/other-pickup.svg'

/**
 * The supplemental intersection walkthroughs (#150, #151). The manual's own
 * figures stay in place; this board is an original practice illustration with
 * user-run controls: play or pause, replay, and discrete still steps with a
 * caption each. The learner's scored question stays the prediction, so this
 * component never reads or writes progress and never affects grading.
 *
 * The component loads on demand (its own chunk), and the service worker
 * precaches that chunk and the artwork, so the walkthroughs work offline.
 */

function useReducedMotion (): boolean {
  const [reduced, setReduced] = useState(() => window.matchMedia('(prefers-reduced-motion: reduce)').matches)
  useEffect(() => {
    const query = window.matchMedia('(prefers-reduced-motion: reduce)')
    const change = () => setReduced(query.matches)
    query.addEventListener('change', change)
    return () => query.removeEventListener('change', change)
  }, [])
  return reduced
}

const lerp = (a: number, b: number, t: number) => a + (b - a) * t

function blendPose (a: CarPose, b: CarPose, t: number): CarPose {
  return { x: lerp(a.x, b.x, t), y: lerp(a.y, b.y, t), rot: lerp(a.rot, b.rot, t), signal: t < 0.5 ? a.signal : b.signal }
}

/**
 * A car sprite positioned in the board's own coordinate system. The pivot is
 * the sprite center (22, 13) shown at 36 x 21 board units, so the wrapper is
 * offset by half the display footprint from the pose point.
 */
function Car ({ pose, role, sprite }: { pose: CarPose; role: 'learner' | 'other'; sprite: string }) {
  return <div
    className="demo-car"
    data-role={role}
    data-x={pose.x.toFixed(1)}
    data-y={pose.y.toFixed(1)}
    data-rot={pose.rot.toFixed(1)}
    data-signal={pose.signal ? 'right' : 'off'}
    style={{ left: ((pose.x - 18) / BOARD.width) * 100 + '%', top: ((pose.y - 10.5) / BOARD.height) * 100 + '%', transform: 'rotate(' + pose.rot.toFixed(2) + 'deg)' }}
  >
    <img src={sprite} alt="" draggable={false} />
    {pose.signal && <span className="demo-signal" aria-hidden="true" />}
  </div>
}

/** The most time a single frame may add: a backgrounded tab must not jump. */
const MAX_FRAME_GAP_MS = 250

export default function IntersectionDemo ({ kind }: { kind: 'roundabout' | 'crossroads' }) {
  const demo: IntersectionDemoData = kind === 'roundabout' ? roundabout : crossroads
  const board = kind === 'roundabout' ? circleBoard : crossroadsBoard
  const reduced = useReducedMotion()
  const [cursor, setCursor] = useState(0)
  const [motion, setMotion] = useState({ playing: false, from: 0 })
  const lastFrame = demo.frames.length - 1
  const index = Math.min(Math.floor(cursor), lastFrame)
  const fraction = cursor - index
  const frame = fraction > 0
    ? { learner: blendPose(demo.frames[index].learner, demo.frames[Math.min(index + 1, lastFrame)].learner, fraction), other: blendPose(demo.frames[index].other, demo.frames[Math.min(index + 1, lastFrame)].other, fraction) }
    : demo.frames[index]
  const step = demo.steps.reduce((current, entry, at) => (entry.frame <= index ? at : current), 0)
  const playing = motion.playing
  const stepStart = demo.steps[step].frame
  const canPrevious = index > 0
  const canNext = step < demo.steps.length - 1

  useEffect(() => {
    if (!motion.playing || reduced) return
    let raf = 0
    let progress = motion.from
    // The clock starts at the first frame's own timestamp. That timestamp is
    // the frame's start and can predate this effect, so measuring from
    // performance.now() here could step back to a frame before the first one.
    let previous: number | null = null
    const tick = (now: number) => {
      const elapsed = previous === null ? 0 : Math.max(0, now - previous)
      progress += Math.min(elapsed, MAX_FRAME_GAP_MS) / demo.frameMs
      previous = now
      if (progress >= lastFrame) {
        setCursor(lastFrame)
        setMotion({ playing: false, from: lastFrame })
        return
      }
      setCursor(progress)
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    // Stopping on unmount or navigation is this cleanup: no frame may run on.
    return () => cancelAnimationFrame(raf)
  }, [motion, demo, reduced, lastFrame])

  // Reduced motion switched on mid-playback stops the motion right away.
  useEffect(() => {
    if (reduced) setMotion(value => (value.playing ? { playing: false, from: value.from } : value))
  }, [reduced])

  function start (from: number) {
    setCursor(from)
    setMotion({ playing: true, from })
  }

  function play () {
    if (reduced) return
    start(cursor >= lastFrame ? 0 : cursor)
  }

  function replay () {
    setMotion({ playing: !reduced, from: 0 })
    setCursor(0)
  }

  function pause () {
    setMotion({ playing: false, from: cursor })
  }

  function goToStep (target: number) {
    const at = Math.max(0, Math.min(demo.steps.length - 1, target))
    setMotion({ playing: false, from: demo.steps[at].frame })
    setCursor(demo.steps[at].frame)
  }

  // The feedback around this section is a live region. Only the caption may
  // announce, and only while still: the counter and buttons stay quiet.
  return <section className="demo" data-demo={demo.kind} aria-live="off">
    <p className="eyebrow">PRACTICE ILLUSTRATION</p>
    <h2 className="demo-title">{demo.title}</h2>
    <p className="demo-legend source">{demo.legend}</p>
    <div className="demo-stage" role="img" aria-label={demo.stageLabel} data-frame={index} data-step={step} data-playing={playing ? 'true' : 'false'}>
      <img className="demo-board" src={board} alt="" width={BOARD.width} height={BOARD.height} draggable={false} />
      <Car pose={frame.learner} role="learner" sprite={hatchSprite} />
      <Car pose={frame.other} role="other" sprite={pickupSprite} />
    </div>
    <p className="demo-caption" aria-live={playing ? 'off' : 'polite'}>{demo.steps[step].caption}</p>
    <p className="demo-stepcount source">Step {step + 1} of {demo.steps.length}</p>
    <div className="demo-controls">
      <button type="button" className="action secondary" aria-label="Previous step" aria-disabled={canPrevious ? undefined : 'true'}
        onClick={() => { if (canPrevious) goToStep(index === stepStart ? step - 1 : step) }}>Previous step</button>
      {!reduced && (playing
        ? <button type="button" className="action" aria-label="Pause the demonstration" onClick={pause}>Pause</button>
        : <button type="button" className="action" aria-label="Play the demonstration" onClick={play}>Play</button>)}
      <button type="button" className="action secondary" aria-label="Next step" aria-disabled={canNext ? undefined : 'true'}
        onClick={() => { if (canNext) goToStep(step + 1) }}>Next step</button>
      {reduced
        ? <button type="button" className="action secondary" aria-label="Back to the first step" onClick={replay}>Back to step 1</button>
        : <button type="button" className="action secondary" aria-label="Replay the demonstration" onClick={replay}>Replay</button>}
    </div>
    {reduced && <p className="source">Reduced motion is on, so the walkthrough stays still. Use Previous step and Next step to follow each stage.</p>}
  </section>
}
