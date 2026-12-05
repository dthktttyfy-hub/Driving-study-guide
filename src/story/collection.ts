import { chapters } from './chapters.ts'
import { readCollection } from './campaign.ts'
import type { Campaign, ChapterId } from './campaign.ts'
import { routeStops } from './map.ts'

/**
 * The field kit: one collectible per chapter, earned by completing its trip.
 * Patches can be equipped on the route map; tools like the observation
 * notebook are opened from a mission. The kit never feeds exam scoring.
 */
export type CollectionItem = {
  id: string
  kind: 'patch' | 'tool'
  title: string
  description: string
  chapterId: ChapterId
  source: string
  effect: string
  unlock: string
}

export type ItemArtKey = 'patch-library' | 'patch-badlands' | 'notebook'

export function itemArtKey(item: CollectionItem): ItemArtKey {
  if (item.kind === 'tool') return 'notebook'
  return item.id === 'badlands-weather-patch' ? 'patch-badlands' : 'patch-library'
}

export function collectionItems(): CollectionItem[] {
  return chapters.flatMap(chapter => chapter.reward ? [{
    id: chapter.reward.id,
    kind: chapter.reward.kind,
    title: chapter.reward.title,
    description: chapter.reward.description,
    chapterId: chapter.id,
    source: `Earned on the trip to ${chapter.destination === 'Library' ? 'the library' : chapter.destination}.`,
    effect: chapter.reward.kind === 'patch'
      ? 'Equip it on the route map to mark your journey.'
      : 'Open it on a trip to revisit a clue you discovered.',
    unlock: `Finish the trip to ${routeStops[chapter.id].place} to earn this.`,
  }] : [])
}

export type CollectionEntry = CollectionItem & { earned: boolean; equipped: boolean }

export function collectionState(campaign?: Campaign | null) {
  const completed = campaign?.completed ?? []
  const { equippedPatch } = readCollection(campaign)
  const items: CollectionEntry[] = collectionItems().map(item => ({
    ...item,
    earned: completed.includes(item.chapterId),
    equipped: equippedPatch === item.id,
  }))
  return { items, equipped: items.find(item => item.equipped) ?? null }
}

export type NotebookClue = { sceneId: string; location: string; clue: string }

/** Clues already discovered: every scene of a completed chapter, plus the scenes passed in the trip being played. */
export function notebookClues(campaign?: Campaign | null): NotebookClue[] {
  const completed = campaign?.completed ?? []
  const checkpoint = campaign?.checkpoint
  const clues: NotebookClue[] = []
  const seen = new Set<string>()
  const push = (sceneId: string, location: string, clue: string) => {
    if (seen.has(sceneId)) return
    seen.add(sceneId)
    clues.push({ sceneId, location, clue })
  }
  for (const chapter of chapters) {
    if (!completed.includes(chapter.id)) continue
    for (const scene of chapter.scenes) push(scene.id, scene.location.name, scene.clue)
  }
  const current = chapters.find(chapter => chapter.id === checkpoint?.chapterId)
  if (current && checkpoint && checkpoint.stage !== 'debrief') {
    const index = current.scenes.findIndex(scene => scene.id === checkpoint.decisionId)
    for (const scene of current.scenes.slice(0, index)) push(scene.id, scene.location.name, scene.clue)
  }
  return clues
}
