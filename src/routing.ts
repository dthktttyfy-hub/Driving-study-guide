import outline from './curriculum/outline.json' with { type: 'json' }
import { manualWindow } from './study/manual.ts'

/**
 * The single place every hash route is parsed and formatted (#129). The app
 * inventory:
 *
 *   #today · #learn · #practice · #test · #progress · #settings
 *   #learn/chapter/<chapterId>      #learn/manual[!/<page>]      #learn/knowledge-check
 *   #practice/<feature>             #practice/story/trip
 *   #test/exams/section/<sectionId>
 *
 * Anything else normalizes to the nearest valid route; the app replaces the
 * address bar with the canonical form.
 */

/** The top-level screens reachable from the navigation. */
export const screenIds = ['today', 'learn', 'practice', 'test', 'progress', 'settings'] as const
export type Screen = typeof screenIds[number]

/** The practice features reachable through `#practice/<id>`. */
export const practiceFeatureIds = ['cards', 'quiz', 'hazards', 'intersections', 'road-scenes', 'signs', 'story', 'arcade'] as const

/** The printed sections a chapter link or a section test may point at. */
export const sectionIds: readonly string[] = outline.chapters.map(chapter => chapter.id)

export type Route = {
  screen: Screen
  /** A practice directory feature, from `#practice/<feature>`. */
  feature?: typeof practiceFeatureIds[number]
  /** True on `#practice/story/trip`. */
  trip?: boolean
  /** A printed section chapter, from `#learn/chapter/<id>`. */
  chapterId?: string
  /** True on `#learn/manual` (the reader's page comes from the last hash segment). */
  manual?: boolean
  /** The printed page the reader opens, clamped to the manual window. */
  manualPage?: number
  /** True on `#learn/knowledge-check`. */
  knowledgeCheck?: boolean
  /** The printed section a deep link points at, from `#test/exams/section/<id>`. */
  examSection?: string
}

function clampManualPage (page: number): number {
  return Math.min(Math.max(Math.round(page), manualWindow.first), manualWindow.pageCount)
}

export function parseRoute (hash: string): Route {
  const [head = '', second = '', third = '', fourth = ''] = hash.replace(/^#/, '').split('/')
  switch (head) {
    case 'learn':
      if (second === 'chapter') {
        return sectionIds.includes(third) ? { screen: 'learn', chapterId: third } : { screen: 'learn' }
      }
      if (second === 'manual') {
        return /^\d+$/.test(third)
          ? { screen: 'learn', manual: true, manualPage: clampManualPage(Number(third)) }
          : { screen: 'learn', manual: true }
      }
      return second === 'knowledge-check' ? { screen: 'learn', knowledgeCheck: true } : { screen: 'learn' }
    case 'practice': {
      const feature = practiceFeatureIds.find(id => id === second)
      if (!feature) return { screen: 'practice' }
      return feature === 'story' && third === 'trip' ? { screen: 'practice', feature, trip: true } : { screen: 'practice', feature }
    }
    case 'test':
      return second === 'exams' && third === 'section' && sectionIds.includes(fourth)
        ? { screen: 'test', examSection: fourth }
        : { screen: 'test' }
    case 'progress':
      return { screen: 'progress' }
    case 'settings':
      return { screen: 'settings' }
    default:
      return { screen: 'today' }
  }
}

export function formatRoute (route: Route): string {
  switch (route.screen) {
    case 'learn':
      if (route.manual) return route.manualPage === undefined ? '#learn/manual' : '#learn/manual/' + route.manualPage
      if (route.knowledgeCheck) return '#learn/knowledge-check'
      if (route.chapterId) return '#learn/chapter/' + route.chapterId
      return '#learn'
    case 'practice':
      if (route.feature === 'story' && route.trip) return '#practice/story/trip'
      return route.feature ? '#practice/' + route.feature : '#practice'
    case 'test':
      return route.examSection ? '#test/exams/section/' + route.examSection : '#test'
    default:
      return '#' + route.screen
  }
}
