import { useEffect, useState } from 'react'
import { citation, curriculum, type Concept } from '../curriculum'
import { ConceptFigures } from './ManualFigure'

type Excerpt = string | { text: string; kind: 'transcription' | 'explanation' }
type Passage = { page: number; section: string; excerpts: readonly Excerpt[]; source?: string; updated?: string }
type Evidence = Readonly<Partial<Record<string, readonly Passage[]>>>

/**
 * The manual evidence bank is the largest curriculum file, so it loads on
 * demand (#128). One cached promise serves every citation on the page, and the
 * service worker precaches the chunk for offline use.
 */
let evidencePromise: Promise<Evidence> | undefined
function loadEvidence(): Promise<Evidence> {
  if (!evidencePromise) evidencePromise = import('../curriculum/manual-evidence.json').then(module => module.default as Evidence)
  return evidencePromise
}

export function ManualSource({ concept }: { concept: Concept }) {
  const [evidence, setEvidence] = useState<Evidence | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    let live = true
    loadEvidence()
      .then(loaded => { if (live) setEvidence(loaded) })
      .catch(() => { if (live) setFailed(true) })
    return () => { live = false }
  }, [])

  const entries = evidence?.[concept.id]
  // The loaded state renders one collapsed <details> row; the pending state
  // mirrors that shape so a card never grows under the learner's cursor when
  // the bank arrives a moment later (#128).
  if (!entries) {
    if (evidence || failed) return <p className="source">{citation(concept)}</p>
    return <div className="source manual-source">
      <p>{citation(concept)}</p>
      <details><summary>Loading source…</summary></details>
    </div>
  }

  return <div className="source manual-source">
    <p>{citation(concept)}</p>
    <details>
      <summary>Read the manual passage</summary>
      {entries.map(({ page, section, excerpts, source, updated }) => <div key={page + section}>
        <p><a href={curriculum.source.url + '#page=' + page} target="_blank" rel="noreferrer">{section} · p. {page}</a></p>
        <blockquote>{excerpts.map((excerpt, index) => {
          const text = typeof excerpt === 'string' ? excerpt : excerpt.text
          const kind = typeof excerpt === 'string' ? 'quote' : excerpt.kind
          return <p key={index}>{kind === 'quote'
            ? text
            : <><span className="source-kind">{kind === 'transcription' ? 'Figure transcription: ' : 'App explanation: '}</span>{text}</>}</p>
        })}</blockquote>
        {source && <p className="source">Current source checked {updated}: <a href={source} target="_blank" rel="noreferrer">{source}</a></p>}
      </div>)}
      <ConceptFigures concept={concept} review />
      <p>{curriculum.source.title} · {curriculum.source.edition}</p>
    </details>
  </div>
}
