import { curriculum } from '../curriculum'
import { learningRewards } from '../study/rewards'
import { ReadinessPanel } from '../study/ReadinessPanel'
import { studied } from '../study/session'
import { useStudyClock } from '../study/useStudyClock'
import type { StudyFeature, Tools } from '../study/types'
import { FieldKit } from './FieldKit'
import './progress.css'

function ProgressView(tools: Tools) {
  const { progress } = tools
  const now = useStudyClock(progress)
  const rewards = learningRewards(progress, now)
  return <section className="stack">
    <header><p className="eyebrow">YOUR DRIVING JOURNEY</p><h1>Progress</h1><p className="muted">See what you’ve practiced and what’s still ahead.</p></header>
    <div className="stats-grid">
      <article className="panel stat"><p>Experience</p><strong>{rewards.xp} XP</strong></article>
      <article className="panel stat"><p>Level</p><strong>{rewards.level}</strong></article>
      <article className="panel stat"><p>Study streak</p><strong>{rewards.streak.current} {rewards.streak.current === 1 ? 'day' : 'days'}</strong></article>
    </div>
    <ReadinessPanel {...tools} />
    <section className="panel"><h2>Study route</h2><p className="muted">Concepts answered correctly by section</p><ul className="study-stats">
      {curriculum.sections.map(section => {
        const concepts = curriculum.concepts.filter(c => c.section === section.id)
        const done = concepts.filter(c => studied(progress, c)).length
        return <li key={section.id}><span>{section.title}</span><progress aria-label={section.title} value={done} max={concepts.length} /><strong>{done} / {concepts.length}</strong></li>
      })}
    </ul><a className="action secondary" href="#learn">Continue learning</a></section>
    <FieldKit progress={progress} />
    <section className="panel"><h2>Milestone badges</h2>
      <ul className="badge-grid">{rewards.badges.map(badge => <li key={badge.title} className="badge" data-earned={badge.earned}>
        <div className="badge-icon" aria-hidden="true">{badge.symbol}</div><div><strong>{badge.title}</strong><p>{badge.description}</p><span>{badge.earned ? 'Earned' : 'Locked'}</span></div>
      </li>)}</ul>
    </section>
  </section>
}

export default { id: 'progress', section: 'progress', title: 'Progress', View: ProgressView } satisfies StudyFeature
