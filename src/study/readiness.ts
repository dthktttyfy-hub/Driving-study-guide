import { levelPolicy } from '../state/model.ts'
import type { Completion, Progress } from '../state/model.ts'
import { fullExamLength, readinessExamScore } from './exam-core.ts'
import { day, localStudyDay } from './review.ts'

type Topic = { id: string; section: string; revision: number }
type Section = { id: string; title: string }

export function examEvidence(completed: Completion[], now: number) {
  const latestByForm = new Map<string, number>()
  const qualified: Completion[] = []
  for (const exam of completed.filter(row => row.mode === 'exam' && row.at <= now).sort((a, b) => a.at - b.at)) {
    if (exam.form !== undefined) {
      // A legacy fixed form keeps the original rules: threshold, 14-day window and a 7-day gap between repeats.
      const previous = latestByForm.get(exam.form)
      latestByForm.set(exam.form, exam.at)
      if (exam.total === 25 && exam.score >= readinessExamScore && exam.at >= now - 14 * day && (previous === undefined || exam.at - previous >= 7 * day)) {
        qualified.push(exam)
      }
    } else if (exam.scope === 'full' && exam.total === fullExamLength && exam.levelPolicy === levelPolicy &&
      exam.score >= readinessExamScore && exam.at >= now - 14 * day) {
      // A generated full exam draws a fresh question set every time, so no repeat gap applies.
      qualified.push(exam)
    }
  }
  const pair = qualified.some((exam, index) => qualified.slice(index + 1).some(other =>
    (exam.form === undefined || other.form === undefined || exam.form !== other.form) &&
    localStudyDay(exam.at) !== localStudyDay(other.at)))
  return pair ? 2 : qualified.length ? 1 : 0
}

export function evaluateReadiness(progress: Progress, concepts: Topic[], sections: Section[], now = Date.now()) {
  const byId = new Map(concepts.map(concept => [concept.id, concept]))
  const current = progress.attempts.filter(attempt => !attempt.retry && attempt.at <= now && byId.get(attempt.conceptId)?.revision === attempt.revision)
    .sort((a, b) => b.at - a.at)
  const chapterScores = sections.map(section => {
    const selected = new Set<string>()
    let correct = 0
    for (const attempt of current) {
      if (attempt.mode === 'diagnostic' || byId.get(attempt.conceptId)?.section !== section.id || selected.has(attempt.conceptId)) continue
      selected.add(attempt.conceptId)
      correct += Number(attempt.correct)
      if (selected.size === 5) break
    }
    return { ...section, attempted: selected.size, correct, passing: selected.size === 5 && correct >= 4 }
  })
  const completed = progress.completed.filter(row => row.at <= now).sort((a, b) => b.at - a.at)
  const spansCurriculum = (id: string) => {
    const items = current.filter(attempt => attempt.sessionId === id)
    return items.length === sections.length && new Set(items.map(attempt => byId.get(attempt.conceptId)?.section)).size === sections.length
  }
  const baseline = completed.find(row => row.mode === 'diagnostic' && spansCurriculum(row.id))
  const recall = baseline ? completed.find(row => row.mode === 'recall' && row.at >= baseline.at + day && spansCurriculum(row.id)) : undefined
  const exams = examEvidence(completed, now)
  const ready = chapterScores.every(score => score.passing) && recall !== undefined && recall.score >= 8 && exams === 2
  return { ready, chapterScores, baseline, recall, exams }
}
