import { useEffect, useRef, useState } from 'react'
import { frameIndexAt, positionAt, roadScenes, sceneDuration } from './road-scene'
import type { RoadSceneId, RoadSceneSpec } from './road-scene'
import './road-scene.css'

type Motion = 'static' | 'instant' | 'full' | 'idle'

type ArtProps = {
  spec: RoadSceneSpec
  x: number
  y: number
  angle: number
  progress: number
  clue?: string
  sequence?: boolean
  decorative?: boolean
}

function LimeCar({ x, y, angle = 0 }: { x: number; y: number; angle?: number }) {
  return <g className="road-scene-lime" transform={'translate(' + x + ' ' + y + ') rotate(' + angle + ')'}>
    <rect x="-9" y="-16" width="18" height="32" rx="5" fill="#e5ff71" />
    <path d="M-6-7h12v7H-6zM-5-13h10" fill="#283024" stroke="#283024" strokeWidth="2" />
  </g>
}

function JunctionArt({ spec, x, y, angle, clue, sequence }: ArtProps) {
  const subject = sequence ? 'road-scene-subject' : 'road-scene-vehicle'
  return <>
    <rect width="400" height="222" fill="#31454a" />
    <path d="M0 111h400M200 0v222" stroke="#252a3c" strokeWidth="75" />
    <path d="M322 95h-206" stroke="#c69dff" strokeWidth="2" strokeDasharray="5 6" opacity=".45" />
    <path d="M0 111h160m80 0h160M200 0v72m0 78v72" stroke="#ebc271" strokeWidth="2" strokeDasharray="8 5" />
    <path d="M203 153h34m4-40v32" stroke="#eee9ff" strokeWidth="3" />
    <g fill="#d24758" stroke="#ffddd9">
      <path d="M245 171h9l6 6v9l-6 6h-9l-6-6v-9z" />
      <path d="M260 79h9l6 6v9l-6 6h-9l-6-6v-9z" />
      <path d="M139 171h9l6 6v9l-6 6h-9l-6-6v-9z" />
      <path d="M124 79h9l6 6v9l-6 6h-9l-6-6v-9z" />
    </g>
    <LimeCar x={200} y={176} />
    <g className={subject} transform={'translate(' + x + ' ' + y + ') rotate(' + angle + ')'} data-x={sequence ? undefined : x} data-y={sequence ? undefined : y}>
      <rect x="-16" y="-9" width="32" height="18" rx="5" fill="#c69dff" />
      <path d="M4-6h7V6H4z" fill="#403467" />
      {clue && <g className="road-scene-clue" data-clue={clue}>
        <circle r="23" fill="none" stroke="#e5ff71" strokeWidth="3" />
        <circle r="30" fill="none" stroke="#e5ff71" strokeWidth="1.5" opacity=".55" />
      </g>}
    </g>
  </>
}

function HazardArt({ spec, x, y, angle, progress, clue, sequence }: ArtProps) {
  const subject = sequence ? 'road-scene-subject' : 'road-scene-vehicle'
  const carY = 196 + (178 - 196) * progress
  return <>
    <rect width="400" height="222" fill="#54775f" />
    <path d="M120 0h160v222H120z" fill="#2b2c40" />
    <path d="M120 0v222M280 0v222" stroke="#cfd6c8" strokeWidth="3" />
    <path d="M200 0v222" stroke="#ebc271" strokeWidth="2" strokeDasharray="10 8" />
    <g fill="#fff4dc" opacity=".9">
      <rect x="126" y="90" width="148" height="6" />
      <rect x="126" y="100" width="148" height="6" />
      <rect x="126" y="110" width="148" height="6" />
      <rect x="126" y="120" width="148" height="6" />
    </g>
    <path d="M190 210v-25" stroke="#e5ff71" strokeWidth="2" strokeDasharray="4 4" />
    <path d="M185 190h10l-5-9z" fill="#e5ff71" />
    <path d="M268 118 246 148" stroke="#ffe2a7" strokeWidth="2" strokeDasharray="3 4" opacity=".8" />
    <LimeCar x={190} y={carY} />
    <g className={subject} transform={'translate(' + x + ' ' + y + ') rotate(' + angle + ')'} data-x={sequence ? undefined : x} data-y={sequence ? undefined : y}>
      <g stroke="#ffe2a7" strokeWidth="4" strokeLinecap="round">
        <circle cy="-10" r="4" fill="#ffe2a7" />
        <path d="M0-3v12m-6-5 6-5 6 5M0 9l-5 9m5-9 5 9" />
      </g>
      {clue && <g className="road-scene-clue" data-clue={clue}>
        <circle r="19" fill="none" stroke="#e5ff71" strokeWidth="3" />
        <circle r="26" fill="none" stroke="#e5ff71" strokeWidth="1.5" opacity=".55" />
      </g>}
    </g>
  </>
}

function SceneArt({ spec, sequence, decorative, ...position }: ArtProps) {
  return <svg className="road-scene-art" role={decorative ? undefined : 'img'} aria-label={decorative ? undefined : spec.label} aria-hidden={decorative ? 'true' : undefined} viewBox="0 0 400 222">
    {spec.id === 'junction' ? <JunctionArt spec={spec} sequence={sequence} {...position} /> : <HazardArt spec={spec} sequence={sequence} {...position} />}
  </svg>
}

function reducedMotionQuery() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function RoadScene({ id, answered, className }: { id: RoadSceneId; answered: boolean; className?: string }) {
  const spec = roadScenes[id]
  const frames = spec.frames
  const last = frames.length - 1
  const duration = sceneDuration(spec)
  const [answeredAtMount] = useState(answered)
  const [reducedMotion, setReducedMotion] = useState(reducedMotionQuery)
  const [elapsed, setElapsed] = useState(() => answered ? duration : 0)
  const [playing, setPlaying] = useState(false)
  const [playRun, setPlayRun] = useState(0)
  const raf = useRef<number | null>(null)
  const running = useRef(false)

  function cancelPlayback() {
    running.current = false
    if (raf.current !== null) cancelAnimationFrame(raf.current)
    raf.current = null
  }

  function beginPlayback() {
    cancelPlayback()
    setElapsed(0)
    setPlayRun(value => value + 1)
    setPlaying(true)
  }

  useEffect(() => {
    const query = matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => setReducedMotion(query.matches)
    query.addEventListener?.('change', update)
    return () => query.removeEventListener?.('change', update)
  }, [])

  useEffect(() => {
    if (!answered) {
      cancelPlayback()
      setPlaying(false)
      setElapsed(0)
      return
    }
    if (reducedMotion || answeredAtMount) {
      cancelPlayback()
      setPlaying(false)
      setElapsed(duration)
      return
    }
    beginPlayback()
  }, [answered, reducedMotion])

  useEffect(() => {
    if (!playing || reducedMotion || !answered || duration <= 0) return
    running.current = true
    const start = performance.now()
    function step(now: number) {
      if (!running.current) return
      const next = Math.min(now - start, duration)
      setElapsed(next)
      if (next >= duration) {
        running.current = false
        raf.current = null
        setPlaying(false)
        return
      }
      raf.current = requestAnimationFrame(step)
    }
    raf.current = requestAnimationFrame(step)
    return cancelPlayback
  }, [playing, playRun, answered, reducedMotion, duration])

  const motion: Motion = !answered ? 'idle' : reducedMotion ? 'static' : answeredAtMount ? 'instant' : 'full'
  const position = positionAt(spec, answered && reducedMotion ? duration : elapsed)
  const progress = duration > 0 ? Math.min(1, Math.max(0, (answered && reducedMotion ? duration : elapsed) / duration)) : 1
  const caption = answered ? frames[position.frame].caption : spec.decision

  function stepBy(direction: number) {
    if (!answered || reducedMotion) return
    cancelPlayback()
    setPlaying(false)
    setElapsed(current => {
      const next = Math.min(last, Math.max(0, frameIndexAt(spec, current) + direction))
      return next * spec.stepMs
    })
  }

  return <figure className={'road-scene' + (className ? ' ' + className : '')} data-scene={id} data-play={String(answered)} data-motion={motion} data-frame={position.frame}>
    <SceneArt spec={spec} x={position.x} y={position.y} angle={position.angle} progress={progress} clue={answered ? spec.clue : undefined} />
    <p className="road-scene-caption" aria-live="polite">{caption}</p>
    {answered && <p className="road-scene-clue-text">Decisive clue: {spec.clue}</p>}
    {answered && !reducedMotion && <div className="road-scene-controls">
      <button type="button" className="action secondary" onClick={beginPlayback}>Replay scene</button>
      <button type="button" className="action secondary" disabled={position.frame === 0} onClick={() => stepBy(-1)}>Step back</button>
      <button type="button" className="action secondary" disabled={position.frame === last} onClick={() => stepBy(1)}>Step forward</button>
      <p className="road-scene-step-count">Frame {position.frame + 1} of {frames.length}</p>
    </div>}
    {answered && reducedMotion && <ol className="road-scene-sequence">
      {frames.map((frame, index) => <li key={index} data-frame={index}>
        <SceneArt spec={spec} x={frame.x} y={frame.y} angle={frame.angle} progress={last > 0 ? index / last : 1} sequence decorative />
        <p>{frame.caption}</p>
      </li>)}
    </ol>}
  </figure>
}
