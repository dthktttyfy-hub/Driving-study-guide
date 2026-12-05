import { campaignStatus, chapters } from './campaign.ts'
import type { Campaign, ChapterId } from './campaign.ts'

/** The landmark drawing shown beside each stop on the route map. */
export type LandmarkKey = 'library' | 'highway' | 'badlands'

/** The route map art grows as chapters are completed: town, prairie, then the Badlands. */
export type StoryMapStage = 'library' | 'prairie' | 'badlands' | 'finished'

/** Display copy for one chapter, keyed by its stable chapter ID. */
export type RouteStopMeta = {
  chapterId: ChapterId
  name: string
  place: string
  landmark: LandmarkKey
  blurb: string
}

export const routeStops: Record<ChapterId, RouteStopMeta> = {
  'library-trip': {
    chapterId: 'library-trip',
    name: 'Trip to the library',
    place: 'the library',
    landmark: 'library',
    blurb: 'A small-town main street, a crosswalk and a four-way junction.',
  },
  'prairie-highway': {
    chapterId: 'prairie-highway',
    name: 'Prairie highway',
    place: 'the prairie highway',
    landmark: 'highway',
    blurb: 'Open grassland, long sight lines and a gravel road out to the water.',
  },
  'badlands-weather': {
    chapterId: 'badlands-weather',
    name: 'Badlands weather',
    place: 'the Badlands',
    landmark: 'badlands',
    blurb: 'Storm light over the wall, a fog bank and wet switchbacks after dark.',
  },
}

export type RouteStatus = 'completed' | 'in-progress' | 'available' | 'locked'
export type RouteAction = 'resume' | 'replay' | 'start' | null

export type RouteStop = RouteStopMeta & {
  order: number
  status: RouteStatus
  stateLabel: string
  unlockCondition: string | null
  action: RouteAction
  playable: boolean
  current: boolean
}

export type RouteDestination = {
  stopId: ChapterId
  place: string
  label: string
  detail: string
  action: RouteAction
}

export type RouteCheckpoint = {
  chapterId: ChapterId
  stopId: ChapterId
  stopName: string
  place: string
  decisionId: string
  decisionIndex: number
  lastChoice: number | null
}

export type RouteMap = {
  stops: RouteStop[]
  destination: RouteDestination | null
  checkpoint: RouteCheckpoint | null
  stage: StoryMapStage
}

const stateLabels: Record<RouteStatus, string> = {
  completed: 'Completed',
  'in-progress': 'In progress',
  available: 'Available now',
  locked: 'Locked',
}

type CheckpointDetails = {
  chapterId: ChapterId
  decisionId: string
  decisionIndex: number
  lastChoice: number | null
}

function readCompleted(campaign?: Campaign | null): ChapterId[] {
  const completed = campaign?.completed
  if (!Array.isArray(completed)) return []
  return chapters.map(chapter => chapter.id).filter(id => completed.includes(id))
}

function readCheckpoint(campaign?: Campaign | null): CheckpointDetails | null {
  const checkpoint = campaign?.checkpoint
  if (!checkpoint || typeof checkpoint !== 'object') return null
  const chapter = chapters.find(chapter => chapter.id === checkpoint.chapterId)
  if (!chapter) return null
  const decisionId = checkpoint.decisionId
  if (typeof decisionId !== 'string') return null
  const decisionIndex = chapter.scenes.findIndex(decision => decision.id === decisionId)
  if (decisionIndex === -1) return null
  const lastChoice = checkpoint.lastChoice
  return {
    chapterId: chapter.id,
    decisionId,
    decisionIndex,
    lastChoice: lastChoice === 0 || lastChoice === 1 || lastChoice === 2 ? lastChoice : null,
  }
}

function unlockCondition(index: number): string | null {
  const previous = chapters[index - 1]
  if (!previous) return null
  const place = routeStops[previous.id].place
  return `Finish the trip to ${place} to unlock this stop.`
}

/**
 * Turn the saved campaign into the route-map view model. Everything is derived
 * from `campaign.completed`, the existing `campaignStatus` ordering and the
 * checkpoint. A missing, legacy or malformed campaign falls back to the fresh
 * route instead of throwing.
 */
export function routeMap(campaign?: Campaign | null): RouteMap {
  const completed = readCompleted(campaign)
  const checkpoint = readCheckpoint(campaign)
  const { unlocked } = campaignStatus({ completed, checkpoint: null })
  const activeCheckpoint = checkpoint && unlocked.some(chapter => chapter.id === checkpoint.chapterId) ? checkpoint : null

  const stops: RouteStop[] = chapters.map((chapter, index) => {
    const meta = routeStops[chapter.id]
    const complete = completed.includes(chapter.id)
    const isUnlocked = unlocked.some(entry => entry.id === chapter.id)
    const isCheckpoint = activeCheckpoint?.chapterId === chapter.id
    const status: RouteStatus = complete ? 'completed' : !isUnlocked ? 'locked' : isCheckpoint ? 'in-progress' : 'available'
    const playable = chapter.scenes.length > 0
    const action: RouteAction = isCheckpoint ? 'resume' : complete ? 'replay' : isUnlocked && playable ? 'start' : null
    return {
      ...meta,
      order: index + 1,
      status,
      stateLabel: stateLabels[status],
      unlockCondition: status === 'locked' ? unlockCondition(index) : null,
      action,
      playable,
      current: false,
    }
  })

  const currentId = activeCheckpoint?.chapterId
    ?? stops.find(stop => stop.status === 'available')?.chapterId
    ?? [...stops].reverse().find(stop => stop.status === 'completed')?.chapterId

  const currentStops = stops.map(stop => ({ ...stop, current: stop.chapterId === currentId }))
  const checkpointStop = activeCheckpoint && currentStops.find(stop => stop.chapterId === activeCheckpoint.chapterId)
  const checkpointInfo: RouteCheckpoint | null = activeCheckpoint && checkpointStop ? {
    chapterId: activeCheckpoint.chapterId,
    stopId: checkpointStop.chapterId,
    stopName: checkpointStop.name,
    place: checkpointStop.place,
    decisionId: activeCheckpoint.decisionId,
    decisionIndex: activeCheckpoint.decisionIndex,
    lastChoice: activeCheckpoint.lastChoice,
  } : null

  const available = currentStops.find(stop => stop.status === 'available')
  const reached = [...currentStops].reverse().find(stop => stop.status === 'completed')
  const destination: RouteDestination | null = checkpointStop
    ? {
      stopId: checkpointStop.chapterId,
      place: checkpointStop.place,
      label: `Next stop: ${checkpointStop.place}`,
      detail: checkpointStop.blurb,
      action: 'resume',
    }
    : available && !available.playable
      ? {
        stopId: available.chapterId,
        place: available.place,
        label: `Next stop: ${available.place}`,
        detail: 'This trip is being prepared. The library trip is ready to replay now.',
        action: null,
      }
      : available
        ? {
          stopId: available.chapterId,
          place: available.place,
          label: `Next stop: ${available.place}`,
          detail: available.blurb,
          action: 'start',
        }
        : reached ? {
          stopId: reached.chapterId,
          place: reached.place,
          label: `Destination reached: ${reached.place}`,
          detail: reached.blurb,
          action: reached.action,
        } : null

  const stages = ['library', 'prairie', 'badlands', 'finished'] as const
  const stage = stages[completed.length] ?? 'finished'

  return { stops: currentStops, destination, checkpoint: checkpointInfo, stage }
}
