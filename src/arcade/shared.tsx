import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { conceptsById } from '../curriculum'
import { StoryArt } from '../features/StoryArt'
import { AnswerCorrection, AnswerOutcome } from '../study/AnswerFeedback'
import { answerHighlight } from '../study/answer-feedback'
import { ManualFigure } from '../study/ManualFigure'
import { ManualSource } from '../study/ManualSource'
import { shuffled } from '../study/shuffle'
import { TurnScene } from '../study/TurnScene'
import type { ArcadeScene } from './scenes'

export type GameProps = { seed: string; exit: () => void; replay: () => void; leave: () => void }

type ScreenProps = {
  game: string
  title: string
  /** Focus moves to the heading whenever this changes. */
  screen: string
  status?: string
  exit: () => void
  leave: () => void
  children: ReactNode
}

export function GameScreen({ game, title, screen, status, exit, leave, children }: ScreenProps) {
  const heading = useRef<HTMLHeadingElement>(null)
  useLayoutEffect(() => { heading.current?.focus() }, [screen])
  return <section className="session stack arcade">
    <header className="arcade-actions">
      <button className="action secondary" onClick={exit}>All arcade games</button>
      <button className="action secondary" onClick={leave}>Back to Practice</button>
    </header>
    <article className="panel lesson-card stack">
      <div>
        <p className="eyebrow">{status ? game + ' · ' + status : game}</p>
        <h1 ref={heading} tabIndex={-1}>{title}</h1>
      </div>
      {children}
    </article>
  </section>
}

/** Feedback that takes focus when it appears, so keyboard and screen reader users land on it. */
export function Feedback({ good, children }: { good: boolean; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => { box.current?.focus() }, [])
  return <div ref={box} tabIndex={-1} className={'feedback stack ' + (good ? 'positive' : 'negative')} aria-live="polite">{children}</div>
}

/** The manual's own sign crop, unaltered. */
export function SignPicture({ id }: { id: string }) {
  return <ManualFigure id={id} className="sign-art" teaching />
}

export function SceneArt({ scene, answer }: { scene: ArcadeScene; answer: number | null }) {
  if (scene.story) return <StoryArt scene={scene.story} answer={answer} choose={() => undefined} disabled plain />
  if (scene.figure) return <div className="scene-figure"><ManualFigure id={scene.figure} teaching /></div>
  return <TurnScene answered={answer !== null} />
}

type AnswersProps = { scene: ArcadeScene; seed: string; answer: number | null; disabled?: boolean; choose: (choice: number) => void }

export function SceneAnswers({ scene, seed, answer, disabled = false, choose }: AnswersProps) {
  return <div className="answers">
    {shuffled([0, 1, 2], seed + ':' + scene.id).map(index =>
      <button key={index} className={'answer ' + answerHighlight(answer, index)} disabled={disabled || answer !== null} onClick={() => choose(index)}>{scene.choices[index]}</button>)}
  </div>
}

/** What helps with a scene: the story's clue with its page, or the concept lesson. */
export const sceneClue = (scene: ArcadeScene) => scene.story?.clue ?? conceptsById.get(scene.conceptId)!.lesson

export function SceneReview({ scene, answer }: { scene: ArcadeScene; answer: number }) {
  return <>
    <AnswerOutcome correct={answer === 0} />
    {answer !== 0 && <AnswerCorrection selected={scene.choices[answer]} correct={scene.choices[0]} />}
    {scene.story && <p>{scene.story.outcomes[answer]}</p>}
    <p>{sceneClue(scene)}</p>
    <ManualSource concept={conceptsById.get(scene.conceptId)!} />
  </>
}
