export function answerOutcome(answer: number | null) {
  if (answer === null) return null
  return answer === 0 ? 'correct' : 'incorrect'
}

export function answerHighlight(answer: number | null, option: number) {
  if (answer === null) return ''
  if (option === 0) return 'correct'
  if (option === answer) return 'incorrect-choice'
  return ''
}
