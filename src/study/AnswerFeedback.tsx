export function AnswerOutcome({ correct, inReview = false }: { correct: boolean; inReview?: boolean }) {
  const Tag = inReview ? 'h4' : 'h2'
  return <Tag className="answer-outcome">
    <span className="outcome-icon" aria-hidden="true">{correct ? '✓' : '×'}</span>
    <span>{correct ? 'Correct!' : 'Incorrect'}</span>
  </Tag>
}

export function AnswerCorrection({ selected, correct }: { selected: string; correct: string }) {
  return <dl className="answer-correction">
    <div><dt>Your answer</dt><dd>{selected}</dd></div>
    <div><dt>Correct answer</dt><dd>{correct}</dd></div>
  </dl>
}
