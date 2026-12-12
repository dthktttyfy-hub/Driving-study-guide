import { FigureGate, ManualFigure } from './ManualFigure'
import { ManualSource } from './ManualSource'
import { useLayoutEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { conceptsById } from '../curriculum'
import type { Tools } from './types'
import { playCue } from '../audio/player'
import { AnswerCorrection, AnswerOutcome } from './AnswerFeedback'
import { answerHighlight } from './answer-feedback'
import { shuffled } from './shuffle'
import { completeActivity, saveActivity } from '../state/activity'
import { ActivityStatus, OpeningActivity, useActivity } from './useActivity'

export type Scene = {
  conceptId: string
  prompt: string
  choices: readonly [string, string, string]
  /** The manual figure for the scene, shown before answering and in the review. */
  figure?: string
  visual?: (choose: (index: number) => void, answer: number | null) => ReactNode
  /**
   * A supplemental practice demonstration revealed after the answer (#150,
   * #151). It never replaces the manual figure and never affects grading.
   */
  demo?: ReactNode
}

type ChallengeProps = { title: string; scenes: Scene[]; tools: Tools }

export function Challenge(props: ChallengeProps) {
  return <FigureGate><ChallengeRounds {...props} /></FigureGate>
}

function ChallengeRounds({ title, scenes, tools }: ChallengeProps) {
  const key = 'challenge:' + title
  const items = scenes.map(scene => ({ conceptId: scene.conceptId, revision: conceptsById.get(scene.conceptId)!.revision, kind: 'practice' as const }))
  const { activity, saving, error, commit, restart } = useActivity(tools, key, 'challenge', items, scenes.length)
  const heading = useRef<HTMLHeadingElement>(null)
  const feedback = useRef<HTMLDivElement>(null)
  const activityId = activity?.id
  const activityAnswer = activity?.answer
  useLayoutEffect(() => { heading.current?.focus() }, [activity?.id, activity?.index])
  useLayoutEffect(() => { if (activityId !== undefined && activityAnswer != null) feedback.current?.focus() }, [activityId, activityAnswer])
  if (!activity) return <OpeningActivity error={error} back={tools.leave} />
  const { id, index: round, answer, score } = activity
  const scene = scenes[round]
  const concept = scene ? conceptsById.get(scene.conceptId)! : null

  function choose(selected: number) {
    if (answer !== null || saving || !concept) return
    void commit((current, progress) => {
      const attempt = { sessionId: id, mode: 'game' as const, conceptId: concept.id, revision: concept.revision, kind: 'practice' as const, selected, correct: selected === 0, at: Date.now() }
      const attempts = progress.attempts.some(row => row.sessionId === id && row.conceptId === concept.id) ? progress.attempts : [...progress.attempts, attempt]
      return saveActivity({ ...progress, attempts }, key, { ...current, answer: selected, score: score + Number(selected === 0) })
    }).then(saved => { if (saved) playCue(selected === 0 ? 'correct' : 'incorrect') })
  }

  function next() {
    if (answer === null) return
    void commit((current, progress) => {
      const advanced = { ...current, answer: null, index: round + 1 }
      return round === scenes.length - 1 ? completeActivity(progress, key, advanced) : saveActivity(progress, key, advanced)
    }).then(saved => { if (saved && round === scenes.length - 1) playCue('reward') })
  }

  if (!scene || !concept) return <section className="hero"><p className="eyebrow">CHALLENGE COMPLETE</p><h1 ref={heading} tabIndex={-1}>Nice work!</h1><p>{score} / {scenes.length} correct on the first try.</p><button className="action" onClick={tools.leave}>Back to Practice</button><ActivityStatus error={error} restart={() => void restart()} saving={saving} /></section>

  const order = shuffled([0, 1, 2], id + ':choices:' + round)
  return <section className="session stack">
    <header className="session-top"><button className="action secondary" onClick={tools.leave}>Back to Practice</button><ActivityStatus error={error} restart={() => void restart()} saving={saving} /><span>{round + 1} / {scenes.length}</span></header>
    <progress aria-label="Challenge progress" value={round + 1} max={scenes.length} />
    <article className="panel lesson-card stack">
      <div><p className="eyebrow">{title}</p><h1 ref={heading} tabIndex={-1}>{scene.prompt}</h1></div>
      {scene.figure ? <div className="scene-figure"><ManualFigure id={scene.figure} teaching /></div> : scene.visual?.(choose, answer)}
      <div className="answers">{order.map(index => <button className={'answer ' + answerHighlight(answer, index)} key={index} disabled={answer !== null || saving} onClick={() => choose(index)}>{scene.choices[index]}</button>)}</div>
      {answer !== null && <div ref={feedback} tabIndex={-1} className={'feedback ' + (answer === 0 ? 'positive' : 'negative')} aria-live="polite">
        <AnswerOutcome correct={answer === 0} />
        {answer !== 0 && <AnswerCorrection selected={scene.choices[answer]} correct={scene.choices[0]} />}
        <p>{concept.lesson}</p>
        <button className="action" disabled={saving} onClick={next}>{round === scenes.length - 1 ? 'Finish challenge' : 'Next challenge'}</button>
        {scene.demo}
        <ManualSource concept={concept} />
      </div>}
    </article>
  </section>
}
