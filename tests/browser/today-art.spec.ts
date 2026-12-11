import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { emptyProgress } from '../../src/state/model'
import type { Progress } from '../../src/state/model'

const curriculum = JSON.parse(readFileSync('src/curriculum/content.json', 'utf8')) as { sections: { id: string }[]; concepts: { id: string; section: string; revision: number }[] }

async function seed(page: Page, progress: Progress) {
  await page.evaluate(async value => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('road-ready-sd', 1)
      request.onupgradeneeded = () => {
        if (!request.result.objectStoreNames.contains('progress')) request.result.createObjectStore('progress')
      }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(new Error(request.error?.message ?? 'IndexedDB open failed'))
    })
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction('progress', 'readwrite')
      transaction.objectStore('progress').put(value, 'student')
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(new Error(transaction.error?.message ?? 'IndexedDB write failed'))
    })
    database.close()
    const channel = new BroadcastChannel('road-ready-progress')
    channel.postMessage('changed')
    channel.close()
  }, progress)
}

/** Mark the chapters before Emergency Situations as studied so nextLesson() is deterministic. */
function studiedThrough(at: number): Progress {
  const earlier = new Set(['rules', 'general', 'safe', 'before', 'basic', 'sharing', 'fitness'])
  return {
    ...emptyProgress(),
    attempts: curriculum.concepts.filter(concept => earlier.has(concept.section)).map(concept => ({
      conceptId: concept.id,
      revision: concept.revision,
      kind: 'practice' as const,
      sessionId: 'seed',
      mode: 'lesson' as const,
      selected: 0,
      correct: true,
      at,
    })),
  }
}

const dailyCard = (page: Page) => page.locator('section.today-card').filter({ hasText: 'DAILY CHALLENGE' })
const lessonCard = (page: Page) => page.locator('section.today-card').filter({ hasText: 'NEXT LESSON' })
const routeCard = (page: Page) => page.locator('section.today-card').filter({ hasText: 'YOUR ROUTE' })

test('every Today card keeps its banner, icon, text and control', async ({ page }) => {
  await page.goto('/')
  const daily = dailyCard(page)
  const lesson = lessonCard(page)
  const route = routeCard(page)
  await expect(daily).toHaveCount(1)
  await expect(lesson).toHaveCount(1)
  await expect(route).toHaveCount(1)

  for (const card of [daily, lesson, route]) {
    const banner = card.locator('.today-art svg')
    await expect(banner).toHaveCount(1)
    await expect(banner).toHaveAttribute('aria-hidden', 'true')
    const icon = card.locator('.today-icon svg')
    await expect(icon).toHaveCount(1)
    await expect(icon).toHaveAttribute('aria-hidden', 'true')
  }

  await expect(daily.getByText('DAILY CHALLENGE', { exact: true })).toBeVisible()
  await expect(daily.getByRole('heading', { level: 2, name: 'Four questions for today' })).toBeVisible()
  await expect(daily.getByRole('button', { name: 'Play daily challenge' })).toBeVisible()

  await expect(lesson.getByText('NEXT LESSON', { exact: true })).toBeVisible()
  await expect(lesson.getByRole('heading', { level: 2, name: 'Rules of the Road' })).toBeVisible()
  await expect(lesson.getByRole('button', { name: 'Open lesson' })).toBeVisible()

  await expect(route.getByText('YOUR ROUTE', { exact: true })).toBeVisible()
  await expect(route.getByRole('heading', { level: 2, name: /concepts$/ })).toBeVisible()
  await expect(route.getByRole('progressbar', { name: 'Concepts answered correctly' })).toBeVisible()
  await expect(route.getByRole('link', { name: 'View study route' })).toBeVisible()
})

test('the three banners are distinct drawings', async ({ page }) => {
  await page.goto('/')
  const arts = page.locator('.today-art svg')
  await expect(arts).toHaveCount(3)
  const html = await arts.evaluateAll(nodes => nodes.map(node => node.outerHTML))
  expect(new Set(html).size).toBe(3)
  const kinds = await arts.evaluateAll(nodes => nodes.map(node => node.getAttribute('data-art')))
  expect(kinds).toEqual(['daily', 'lesson', 'route'])
})

test('Play daily challenge opens a running daily challenge', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Play daily challenge' }).click()
  await expect(page.locator('.session')).toBeVisible()
  await expect(page.locator('.session .answers')).toBeVisible()
  await expect(page.getByRole('progressbar', { name: 'Activity progress' })).toBeVisible()
})

test('Open lesson starts the next lesson', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Open lesson' }).click()
  await expect(page.locator('.lesson-card')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1, name: 'STOP' })).toBeVisible()
})

test('View study route opens the Learn screen', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('link', { name: 'View study route' }).click()
  await expect(page).toHaveURL(/#learn$/)
  await expect(page.getByText('YOUR STUDY ROUTE')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1, name: 'Learn', exact: true })).toBeVisible()
})

test('the daily-complete state keeps the banner, icon and copy, and hides only the play button', async ({ page }) => {
  await page.goto('/')
  const daily = dailyCard(page)
  await expect(page.getByRole('button', { name: 'Play daily challenge' })).toBeVisible()
  await seed(page, {
    ...emptyProgress(),
    completed: [{ id: 'today', mode: 'daily', at: Date.now(), total: 4, score: 4 }],
  })
  await expect(daily.getByText('Complete for today', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Play daily challenge' })).toHaveCount(0)
  await expect(daily.getByText('DAILY CHALLENGE', { exact: true })).toBeVisible()
  await expect(daily.locator('.today-art svg')).toBeVisible()
  await expect(daily.locator('.today-icon svg')).toBeVisible()
})

test('at 320px the cards do not overflow, controls stay tappable and long lesson titles wrap', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 })
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Play daily challenge' })).toBeVisible()

  const controls = [
    page.getByRole('button', { name: 'Play daily challenge' }),
    page.getByRole('button', { name: 'Open lesson' }),
    page.getByRole('link', { name: 'View study route' }),
  ]
  for (const control of controls) {
    await expect.poll(() => control.evaluate(element => element.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44)
  }
  await expect.poll(() => page.evaluate(() => document.scrollingElement!.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)

  await seed(page, studiedThrough(Date.now()))
  const title = lessonCard(page).getByRole('heading', { level: 2 })
  await expect(title).toHaveText('Emergency Situations and Avoiding Crashes')
  await expect.poll(() => title.evaluate(element => {
    const style = getComputedStyle(element)
    const size = parseFloat(style.fontSize)
    const line = style.lineHeight === 'normal' ? size * 1.2 : parseFloat(style.lineHeight)
    return element.getBoundingClientRect().height > line * 1.5 && element.scrollWidth <= element.clientWidth
  })).toBe(true)
  await expect.poll(() => page.evaluate(() => document.scrollingElement!.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
})
