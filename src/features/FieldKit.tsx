import type { Progress, Update } from '../state/model'
import { equipPatch } from '../story/campaign'
import { collectionState, itemArtKey } from '../story/collection'
import type { CollectionEntry } from '../story/collection'
import { NotebookArt, PatchArt } from './StoryArt'
import './story.css'

function ItemArt({ item }: { item: CollectionEntry }) {
  const key = itemArtKey(item)
  if (key === 'notebook') return <NotebookArt />
  return <PatchArt variant={key === 'patch-badlands' ? 'badlands' : 'library'} />
}

/**
 * The Story Mode companion collection. Patches and tools show their original
 * art, where they came from and what they do. On the route map a patch can be
 * equipped; in Progress the kit is display only. It never touches exam scoring.
 */
export function FieldKit({ progress, update, equip = false }: { progress: Progress; update?: Update; equip?: boolean }) {
  const { items, equipped } = collectionState(progress.campaign)
  return <section className="stack" aria-labelledby="story-field-kit">
    <h2 id="story-field-kit">Field kit</h2>
    <p className="muted">Patches and tools from your trips.{equipped ? ` Equipped: ${equipped.title}.` : ''}</p>
    <ul className="story-kit">
      {items.map(item => <li className="panel story-kit-item" key={item.id} data-earned={item.earned} data-equipped={item.equipped}>
        <span className="story-kit-art" aria-hidden="true"><ItemArt item={item} /></span>
        <div className="story-kit-copy">
          <h3>{item.title}</h3>
          <p className="muted">{item.description}</p>
          <p className="source">{item.earned ? item.source : 'Locked · ' + item.unlock}</p>
          <p className="source">{item.effect}</p>
        </div>
        {equip && update && item.earned && item.kind === 'patch' && <button className="action secondary"
          onClick={() => void update(current => equipPatch(current, item.equipped ? null : item.id)).catch(() => undefined)}>
          {item.equipped ? 'Unequip patch' : 'Equip patch'}
        </button>}
        {item.equipped && <p className="story-kit-equipped">Equipped</p>}
      </li>)}
    </ul>
  </section>
}
