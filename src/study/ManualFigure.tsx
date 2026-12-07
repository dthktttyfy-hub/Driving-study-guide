import { figuresFor, manualFigures } from '../curriculum'
import type { Concept, ItemKind } from '../curriculum'
import { curriculum } from '../curriculum'

export function ManualFigure({ id, className = 'manual-figure', review = false, teaching = false }: { id: string; className?: string; review?: boolean; teaching?: boolean }) {
  const figure = manualFigures[id]
  if (!figure || (figure.review && !figure.question && !review && !teaching)) return null
  const suffix = figure.format === 'jpeg' ? '.jpg' : '.png'
  const image = <img className={className} src={import.meta.env.BASE_URL + 'manual/' + (figure.file ?? id) + suffix} alt={figure.alt} />
  if (!review) return image
  return <figure className="manual-figure-review">
    {image}
    <figcaption><a href={curriculum.source.url + '#page=' + figure.page} target="_blank" rel="noreferrer">Manual figure · p. {figure.page}</a></figcaption>
  </figure>
}

/**
 * Every manual figure a concept teaches, or the figures its current item is
 * scored on. The inventory decides which crop belongs to which item; concepts
 * that predate the inventory keep their single catalog figure.
 */
export function ConceptFigures({ concept, item = null, className, review = false, teaching = false }: { concept: Concept; item?: ItemKind | null; className?: string; review?: boolean; teaching?: boolean }) {
  return <>{figuresFor(concept, item).map(id =>
    <ManualFigure key={id} id={id} className={className} review={review} teaching={teaching} />)}</>
}
