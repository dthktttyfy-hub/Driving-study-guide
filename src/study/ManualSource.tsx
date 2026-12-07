import { citation, curriculum, type Concept } from '../curriculum'
import { ConceptFigures } from './ManualFigure'
import evidence from '../curriculum/manual-evidence.json'

type Passage = { page: number; section: string; excerpts: readonly string[] }
const passages: Readonly<Partial<Record<string, readonly Passage[]>>> = evidence

export function ManualSource({ concept }: { concept: Concept }) {
  const entries = passages[concept.id]
  if (!entries) return <p className="source">{citation(concept)}</p>

  return <div className="source manual-source">
    <p>{citation(concept)}</p>
    <details>
      <summary>Read the manual passage</summary>
      {entries.map(({ page, section, excerpts }) => <div key={page + section}>
        <p><a href={curriculum.source.url + '#page=' + page} target="_blank" rel="noreferrer">{section} · p. {page}</a></p>
        <blockquote>{excerpts.map(excerpt => <p key={excerpt}>{excerpt}</p>)}</blockquote>
      </div>)}
      <ConceptFigures concept={concept} review />
      <p>{curriculum.source.title} · {curriculum.source.edition}</p>
    </details>
  </div>
}
