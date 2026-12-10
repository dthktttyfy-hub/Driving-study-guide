import { useEffect, useState } from 'react'
import { curriculum } from '../curriculum'
import type { Concept, ItemKind } from '../curriculum'

type Catalog = typeof import('../curriculum/figure-catalog')

/**
 * The figure catalog is large, so it loads on demand (#128). One cached promise
 * serves every figure on the page; the service worker precaches the chunk for
 * offline use. Figures simply appear a moment later, like the evidence bank.
 */
let catalogPromise: Promise<Catalog> | undefined
function loadCatalog(): Promise<Catalog> {
  catalogPromise ??= import('../curriculum/figure-catalog')
  return catalogPromise
}

function useFigureCatalog(): Catalog | null {
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  useEffect(() => {
    let live = true
    loadCatalog()
      .then(loaded => { if (live) setCatalog(loaded) })
      .catch(() => undefined)
    return () => { live = false }
  }, [])
  return catalog
}

export function ManualFigure({ id, className = 'manual-figure', review = false, teaching = false }: { id: string; className?: string; review?: boolean; teaching?: boolean }) {
  const catalog = useFigureCatalog()
  const figure = catalog?.manualFigures[id]
  if (!figure || (figure.review && !figure.question && !review && !teaching)) return null
  const suffix = figure.format === 'jpeg' ? '.jpg' : '.png'
  const source = import.meta.env.BASE_URL + 'manual/' + (figure.file ?? id) + suffix
  const image = <img className={className} src={source} alt={figure.alt} />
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
