import { curriculum } from '../curriculum'
import figures from '../curriculum/manual-figures.json'

const manualFigures: Readonly<Partial<Record<string, { page: number; alt: string; file?: string; format?: string; crop?: number[]; review?: boolean; question?: boolean }>>> = figures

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
