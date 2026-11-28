import { quickQuiz, reviewRun } from '../study/session'
import { useStudyClock } from '../study/useStudyClock'
import type { StudyFeature, Tools } from '../study/types'

function Quiz(tools: Tools) {
  const now = useStudyClock(tools.progress)
  const review = reviewRun(tools.progress, now)
  return <section className="session stack">
    <button className="action secondary" onClick={tools.leave}>Back to Practice</button>
    <div><p className="eyebrow">ADAPTIVE PRACTICE</p><h1>Quick quiz</h1><p className="muted">Get feedback as you go. If you miss a question, try the same rule from a different angle.</p></div>
    <button className="action" onClick={() => tools.start(quickQuiz(tools.progress))}>Start quick quiz</button>
    {review && <button className="action secondary" onClick={() => tools.start(review)}>Review due concepts</button>}
  </section>
}

export default { id: 'quiz', section: 'practice', title: 'Quick quiz', description: 'Answer four questions and revisit what needs practice.', symbol: '✦', View: Quiz } satisfies StudyFeature
