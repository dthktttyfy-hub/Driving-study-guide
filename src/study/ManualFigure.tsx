import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { curriculum } from '../curriculum'
import type { Concept, ItemKind } from '../curriculum'
import { figureSize } from './figure-size'

type Catalog = typeof import('../curriculum/figure-catalog')

/**
 * The figure catalog is large, so it loads on demand (#128). One cached promise
 * serves every figure on the page; the service worker precaches the chunk for
 * offline use. The outcome is kept so a later screen has it on its first paint:
 * undefined while loading, null when the download failed.
 */
let outcome: Catalog | null | undefined
let catalogPromise: Promise<Catalog | null> | undefined
function loadCatalog(): Promise<Catalog | null> {
  catalogPromise ??= import('../curriculum/figure-catalog').catch(() => null).then(loaded => (outcome = loaded))
  return catalogPromise
}

function useFigureCatalog(): Catalog | null | undefined {
  const [catalog, setCatalog] = useState(outcome)
  useEffect(() => {
    let live = true
    void loadCatalog().then(loaded => { if (live) setCatalog(loaded) })
    return () => { live = false }
  }, [])
  return catalog
}

/**
 * Holds a screen back until the catalog has loaded or failed (#149). Only the
 * catalog knows which figures a question shows and how tall they are, so a
 * question drawn earlier would move its answers when the figures turn up.
 */
export function FigureGate({ children }: { children: ReactNode }) {
  if (useFigureCatalog() === undefined) return <section className="panel stack" role="status"><p className="muted">Loading activity…</p></section>
  return children
}

export function ManualFigure({ id, className = 'manual-figure', review = false, teaching = false }: { id: string; className?: string; review?: boolean; teaching?: boolean }) {
  const catalog = useFigureCatalog()
  const figure = catalog?.manualFigures[id]
  if (!figure || (figure.review && !figure.question && !review && !teaching)) return null
  const suffix = figure.format === 'jpeg' ? '.jpg' : '.png'
  const source = import.meta.env.BASE_URL + 'manual/' + (figure.file ?? id) + suffix
  const image = <img className={className} src={source} alt={figure.alt} {...figureSize(figure)} />
  const art = figure.enlarge ? <div>{image}<a href={source} target="_blank" rel="noreferrer">Open full-size figure (new tab)</a></div> : image
  if (!review) return art
  return <figure className="manual-figure-review">
    {art}
    <figcaption><a href={curriculum.source.url + '#page=' + figure.page} target="_blank" rel="noreferrer">Manual figure · p. {figure.page}</a></figcaption>
  </figure>
}

/**
 * Every manual figure a concept teaches, or the figures its current item is
 * scored on. The inventory decides which crop belongs to which item; concepts
 * that predate the inventory keep their single catalog figure.
 */
export function ConceptFigures({ concept, item = null, className, review = false, teaching = false }: { concept: Concept; item?: ItemKind | null; className?: string; review?: boolean; teaching?: boolean }) {
  const catalog = useFigureCatalog()
  if (!catalog) return null
  return <>{catalog.figuresFor(concept.id, item).map(id =>
    <ManualFigure key={id} id={id} className={className} review={review} teaching={teaching} />)}</>
}
