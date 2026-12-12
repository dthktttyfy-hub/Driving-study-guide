import { useState } from 'react'
import { conceptsById, curriculum } from '../curriculum'
import check from '../curriculum/knowledge-check.json'
import { figureSize } from './figure-size'

const letters = ['a', 'b', 'c']
const manualImages = import.meta.env.BASE_URL + 'manual/'

type Question = (typeof check.questions)[number]

function TeachingLink({ id }: { id: string }) {
  const concept = conceptsById.get(id)
  if (!concept) return null
  return <p className="source">Taught in <strong>{concept.title}</strong> · {curriculum.source.title}, p. {concept.pages} ·{' '}
    <a href={'#learn/manual/' + concept.pages.split(/[-,]/).map(Number)[0]}>read the passage</a></p>
}

function ReviewQuestion({ question, selected, choose }: { question: Question; selected: number | null; choose: (index: number) => void }) {
  const answered = selected !== null
  return <li className="panel stack review-question">
    <div><p className="eyebrow">QUESTION {question.n} · MANUAL p. {check.page}</p><h2>{question.prompt}</h2></div>
    {question.figure && <img className="manual-figure" src={manualImages + question.figure.file} alt={question.figure.alt} {...figureSize(question.figure)} />}
    <div className="answers">{question.options.map((option, index) =>
      <button key={option} className={'answer ' + (answered ? (index === question.answer ? 'correct' : index === selected ? 'incorrect' : '') : '')}
        disabled={answered} onClick={() => choose(index)}>
        <span className="answer-letter" aria-hidden="true">{letters[index].toUpperCase()}</span>
        {question.optionFigures
          ? <img className="review-sign" src={manualImages + question.optionFigures[index]} alt={option} {...question.optionFigureSize} />
          : <span>{option}</span>}
      </button>)}</div>
    {answered && <div className={'feedback ' + (selected === question.answer ? 'positive' : 'negative')} role="status">
      <p>{selected === question.answer ? 'Correct.' : 'The manual answers ' + letters[question.answer] + '.'}
        {selected !== question.answer && ' You chose ' + letters[selected] + ': ' + question.options[selected]}</p>
      <p className="review-explanation">{question.explanation}</p>
      <TeachingLink id={question.concepts[0]} />
    </div>}
  </li>
}

export function KnowledgeCheck() {
  const [answers, setAnswers] = useState<(number | null)[]>(() => check.questions.map(() => null))
  const answered = answers.filter(answer => answer !== null).length
  const correct = answers.filter((answer, index) => answer === check.questions[index].answer).length
  const choose = (index: number, option: number) => setAnswers(previous => previous.map((value, at) => at === index ? option : value))
  return <div className="stack knowledge-check">
    <header className="stack">
      <p className="eyebrow">FINAL REVIEW · PRINTED p. {check.page}</p>
      <h1>{check.title}</h1>
      <p className="muted">{check.intro}</p>
      <p className="source">{answered} of {check.questions.length} answered{answered === check.questions.length ? ' · ' + correct + ' correct' : ''}</p>
    </header>
    <ol className="review-list">{check.questions.map((question, index) =>
      <ReviewQuestion key={question.n} question={question} selected={answers[index]} choose={option => choose(index, option)} />)}
    </ol>
    <details className="panel"><summary>Show the printed answer key</summary><p>{check.answerKey}</p></details>
    <div className="manual-actions">
      <a className="action secondary" href="#learn">Back to Learn</a>
      <a className="action secondary" href={'#learn/manual/' + check.page}>Read p. {check.page}</a>
    </div>
  </div>
}
