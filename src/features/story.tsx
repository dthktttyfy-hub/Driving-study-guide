import { useEffect, useRef, useState } from 'react'
import { citation, conceptsById, displayOptions } from '../curriculum'
import { beginChapter, campaignStatus, chapters, continueStory, saveStoryChoice } from '../story/campaign'
import type { Progress } from '../state/model'
import type { StudyFeature, Tools } from '../study/types'

function Story({ progress, update, leave }: Tools) {
  const [saving, setSaving] = useState(false)
  const heading = useRef<HTMLHeadingElement>(null)
  const feedback = useRef<HTMLDivElement>(null)
  const checkpoint = progress.campaign?.checkpoint
  const next = chapters.find(chapter => chapter.id === checkpoint?.chapterId)
  const decisionIndex = next?.decisions.findIndex(decision => decision.id === checkpoint?.decisionId) ?? -1
  const decision = next?.decisions[decisionIndex]
  const concept = decision && conceptsById.get(decision.conceptId)
  const { unlocked, rewards } = campaignStatus(progress.campaign)

  useEffect(() => {
    if (checkpoint?.lastChoice != null) feedback.current?.focus()
    else heading.current?.focus()
  }, [checkpoint?.chapterId, checkpoint?.lastChoice, decision?.id])

  async function save(apply: (current: Progress) => Progress) {
    setSaving(true)
    try { await update(apply) } catch { /* Storage shows the retry message. */ }
    finally { setSaving(false) }
  }

  if (checkpoint && next && decision && concept) {
    const options = displayOptions(concept, 'practice', decision.id)
    const choice = checkpoint.lastChoice
    return <section className="panel stack">
      <p className="eyebrow">{next.title} · Decision {decisionIndex + 1} of {next.decisions.length}</p>
      <h1 ref={heading} tabIndex={-1}>{concept.practice.prompt}</h1>
      <div className="answers">{options.map(option =>
        <button key={option.index} className="answer" aria-pressed={choice === option.index} disabled={saving || choice !== null}
          onClick={() => void save(current => saveStoryChoice(current, checkpoint.token, option.index, crypto.randomUUID()))}>{option.text}</button>
      )}</div>
      {choice !== null && <div className="feedback stack" ref={feedback} tabIndex={-1}>
        <div>
          <h2>{choice === 0 ? 'Correct!' : 'Look at the driving clue again'}</h2>
          <p>{concept.lesson}</p><p className="source">{citation(concept)}</p>
        </div>
        <button className="action" disabled={saving} onClick={() => void save(current => continueStory(current, checkpoint.token, crypto.randomUUID()))}>
          {choice !== 0 ? 'Try again' : decisionIndex + 1 === next.decisions.length ? 'Finish trip' : 'Next decision'}
        </button>
      </div>}
      <button className="action secondary" onClick={leave}>Back to Practice</button>
    </section>
  }

  return <section className="stack">
    <header><h1 ref={heading} tabIndex={-1}>Story Mode</h1><p>Make driving decisions on short trips across South Dakota.</p></header>
    {chapters.map(chapter => {
      const available = unlocked.some(entry => entry.id === chapter.id)
      const complete = progress.campaign?.completed.includes(chapter.id)
      return <section className="panel stack" key={chapter.id}>
        <h2>{chapter.title}</h2>
        {available && chapter.decisions.length > 0
          ? <button className="action" disabled={saving} onClick={() => void save(current => beginChapter(current, chapter.id, crypto.randomUUID()))}>{complete ? 'Replay trip' : 'Start trip'}</button>
          : <p>{available ? 'Route unlocked. The trip is coming in a later chapter.' : 'Complete the library trip to unlock this route.'}</p>}
      </section>
    })}
    {rewards.length > 0 && <section className="panel"><h2>Earned rewards</h2><ul>{rewards.map(reward => <li key={reward.id}>{reward.title}</li>)}</ul></section>}
  </section>
}

export default { id: 'story', section: 'practice', title: 'Story Mode', description: 'Start a trip or pick up where you left off.', symbol: '◇', View: Story } satisfies StudyFeature
