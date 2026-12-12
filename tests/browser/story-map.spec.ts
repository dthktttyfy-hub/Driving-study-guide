import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { emptyProgress } from '../../src/state/model'
import type { Progress } from '../../src/state/model'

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

const routeStops = (page: Page) => page.locator('ol.story-route > li.story-stop')

test('Today offers the illustrated Story Mode entry and keeps the primary study action', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Start studying' })).toBeVisible()
  await expect(page.locator('section.today-card')).toHaveCount(3)

  const entry = page.locator('section.story-entry')
  await expect(entry.getByText('STORY MODE', { exact: true })).toBeVisible()
  await expect(entry.getByRole('heading', { level: 2, name: 'Next stop: the library' })).toBeVisible()
  await expect(entry.locator('.story-entry-art svg')).toHaveAttribute('aria-hidden', 'true')
  await entry.getByRole('link', { name: 'Explore the route map' }).click()

  await expect(page).toHaveURL(/#practice\/story$/)
  await expect(page.getByRole('heading', { level: 1, name: 'The South Dakota route' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toBeFocused()
  await expect(page.getByRole('button', { name: 'Resume trip', exact: true })).toHaveCount(0)
})

test('a completed library trip shows Completed, Replay trip and the unlocked prairie stop', async ({ page }) => {
  await page.goto('/')
  await seed(page, { ...emptyProgress(), campaign: { completed: ['library-trip'], checkpoint: null } })
  // Boot with a full document load at the route so the map always renders with the seed.
  await page.goto('/?seed=' + Date.now() + '#practice/story')

  const stops = routeStops(page)
  await expect(stops).toHaveCount(3)
  await expect(stops.nth(0)).toContainText('Trip to the library')
  await expect(stops.nth(0)).toContainText('Completed')
  await expect(stops.nth(0).getByRole('button', { name: 'Replay trip', exact: true })).toBeVisible()
  await expect(stops.nth(1)).toContainText('Prairie highway')
  await expect(stops.nth(1)).toContainText('Available now')
  await expect(stops.nth(1)).not.toContainText('Locked')
  await expect(stops.nth(1).getByRole('button', { name: 'Start trip', exact: true })).toBeVisible()
  await expect(stops.nth(2)).toContainText('Badlands weather')
  await expect(stops.nth(2)).toContainText('Locked')
  await expect(stops.nth(2)).toContainText('Finish the trip to the prairie highway to unlock this stop.')
  await expect(page.getByText('Finish the trip to the library to unlock this stop.')).toHaveCount(0)
  await expect(page.getByRole('heading', { level: 2, name: 'Next stop: the prairie highway' })).toBeVisible()
  await expect(page.getByText('Destination reached: the library')).toHaveCount(0)
})

test('completing the prairie changes the map stage and opens the Badlands finale', async ({ page }) => {
  await page.goto('/')
  await seed(page, { ...emptyProgress(), campaign: { completed: ['library-trip', 'prairie-highway'], checkpoint: null } })
  await page.goto('/?seed=' + Date.now() + '#practice/story')

  await expect(page.locator('.story-map-art svg')).toHaveAttribute('data-stage', 'badlands')
  await expect(page.locator('.story-map-art [data-stage-art="badlands"]')).toHaveCount(1)
  const stops = routeStops(page)
  await expect(stops).toHaveCount(3)
  await expect(stops.nth(0)).toContainText('Completed')
  await expect(stops.nth(1)).toContainText('Completed')
  await expect(stops.nth(2)).toContainText('Badlands weather')
  await expect(stops.nth(2)).toContainText('Available now')
  await expect(stops.nth(2).getByRole('button', { name: 'Start trip', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { level: 2, name: 'Next stop: the Badlands' })).toBeVisible()
})

test('a checkpoint survives a lesson detour and resumes at the saved decision', async ({ page }) => {
  const prompt = 'Nora spots movement between the parked cars. What should you look at first?'
  const answer = 'Tap Person stepping out between the parked cars'
  await page.goto('/#practice/story')
  await page.getByRole('button', { name: 'Start trip', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: prompt })).toBeVisible()
  await page.getByRole('button', { name: answer, exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Correct!' })).toBeVisible()

  await page.getByRole('link', { name: 'Learn', exact: true }).click()
  await page.locator('details.route-stop.chapter').filter({ hasText: 'Before You Drive' }).locator('summary').click()
  const row = page.locator('details.route-stop.chapter').filter({ hasText: 'Before You Drive' })
    .locator('li.subsection-row').filter({ has: page.getByRole('heading', { level: 3, name: 'Using Seatbelts', exact: true }) })
  await row.getByRole('button', { name: 'Study', exact: true }).click()
  await expect(page.locator('.lesson-card')).toBeVisible()
  await page.goto('/#today')
  const entry = page.locator('section.story-entry')
  await expect(entry.getByRole('heading', { level: 2, name: 'Next stop: the library' })).toBeVisible()
  await entry.getByRole('link', { name: 'Resume trip', exact: true }).click()

  await expect(page).toHaveURL(/#practice\/story\/trip$/)
  await expect(page.getByRole('heading', { level: 1, name: prompt })).toBeVisible()
  await expect(page.getByRole('button', { name: answer, exact: true })).toHaveAttribute('aria-pressed', 'true')

  await page.getByRole('button', { name: 'View route map' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'The South Dakota route' })).toBeVisible()
  const stops = routeStops(page)
  await expect(stops.nth(0)).toContainText('In progress')
  await expect(page.getByRole('button', { name: 'Resume trip', exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Resume trip', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: prompt })).toBeVisible()
  await expect(page.getByRole('button', { name: answer, exact: true })).toHaveAttribute('aria-pressed', 'true')
})

test('a checkpoint survives a game detour and both activities resume', async ({ page }) => {
  const prompt = 'Nora spots movement between the parked cars. What should you look at first?'
  const answer = 'Tap Person stepping out between the parked cars'
  await page.goto('/#practice/story')
  await page.getByRole('button', { name: 'Start trip', exact: true }).click()
  await page.getByRole('button', { name: answer, exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Correct!' })).toBeVisible()

  // Leave mid-trip for a game in Practice and answer one round.
  await page.goto('/#practice/hazards')
  await page.getByRole('button', { name: 'Stop and let the pedestrian cross', exact: true }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Next challenge', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What could make your tires lose traction on this wet road?')

  // Today still offers the trip, and the trip resumes at the saved decision.
  await page.goto('/#today')
  const entry = page.locator('section.story-entry')
  await expect(entry.getByRole('heading', { level: 2, name: 'Next stop: the library' })).toBeVisible()
  await entry.getByRole('link', { name: 'Resume trip', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: prompt })).toBeVisible()
  await expect(page.getByRole('button', { name: answer, exact: true })).toHaveAttribute('aria-pressed', 'true')

  // The game kept its own checkpoint too.
  await page.goto('/#practice/hazards')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What could make your tires lose traction on this wet road?')
})

test('a checkpoint survives an exam detour and both activities resume', async ({ page }) => {
  const prompt = 'Nora spots movement between the parked cars. What should you look at first?'
  const answer = 'Tap Person stepping out between the parked cars'
  await page.goto('/#practice/story')
  await page.getByRole('button', { name: 'Start trip', exact: true }).click()
  await page.getByRole('button', { name: answer, exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Correct!' })).toBeVisible()

  // Leave mid-trip for an exam and save it with one answer.
  await page.goto('/#test')
  await page.getByRole('button', { name: 'Start form A' }).click()
  const firstAnswer = page.locator('.answer').first()
  await expect(firstAnswer).toBeVisible()
  const savedAnswer = await firstAnswer.innerText()
  await firstAnswer.click()
  await expect(firstAnswer).toHaveAttribute('aria-pressed', 'true')
  await page.getByRole('button', { name: 'Save and exit' }).click()

  // Today offers both the paused exam and the trip; the trip resumes first.
  await page.goto('/#today')
  await expect(page.getByRole('button', { name: 'Resume activity', exact: true })).toBeVisible()
  const entry = page.locator('section.story-entry')
  await expect(entry.getByRole('heading', { level: 2, name: 'Next stop: the library' })).toBeVisible()
  await entry.getByRole('link', { name: 'Resume trip', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1, name: prompt })).toBeVisible()
  await expect(page.getByRole('button', { name: answer, exact: true })).toHaveAttribute('aria-pressed', 'true')

  // The paused exam is still resumable with its selected answer.
  await page.getByRole('link', { name: 'Today', exact: true }).click()
  await page.getByRole('button', { name: 'Resume activity', exact: true }).click()
  await expect(page.getByText('PRACTICE FORM A · QUESTION 1', { exact: false })).toBeVisible()
  await expect(page.locator('.answer[aria-pressed="true"]')).toHaveText(savedAnswer)
})

test('the route map exposes semantics, status text and a current stop at portrait widths', async ({ page }) => {
  await page.goto('/#practice/story')
  const route = page.locator('ol.story-route')
  await expect(route).toBeVisible()
  await expect(route.locator('li[aria-current="step"]')).toHaveCount(1)
  const stops = routeStops(page)
  await expect(stops.nth(0)).toHaveAttribute('aria-current', 'step')
  for (const stop of await stops.all()) {
    await expect(stop.locator('.story-stop-landmark svg')).toHaveAttribute('aria-hidden', 'true')
  }
  await expect(stops.nth(0).getByRole('button', { name: 'Start trip', exact: true })).toBeVisible()

  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 720 })
    await expect(page.getByRole('heading', { level: 1, name: 'The South Dakota route' })).toBeVisible()
    await expect.poll(() => page.evaluate(() => document.scrollingElement!.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
    for (const control of [
      page.getByRole('button', { name: 'Start trip', exact: true }),
      page.getByRole('button', { name: 'Start the library trip' }),
    ]) {
      await expect.poll(() => control.evaluate(element => element.getBoundingClientRect().height)).toBeGreaterThanOrEqual(44)
    }
  }
})

test('reduced motion leaves the travel marker static', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#practice/story')
  await expect(page.getByRole('heading', { level: 1, name: 'The South Dakota route' })).toBeVisible()
  const marker = page.locator('.story-travel')
  await expect(marker).toHaveCount(1)
  await expect.poll(() => marker.evaluate(element => getComputedStyle(element).animationName)).toBe('none')
  await expect(routeStops(page)).toHaveCount(3)
})

test('the route map and landmark art render offline', async ({ page, context }) => {
  await page.goto('/')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await page.goto('/#practice/story')
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByRole('heading', { level: 1, name: 'The South Dakota route' })).toBeVisible()
  await expect(page.locator('.story-map-art svg')).toHaveCount(1)
  await expect(page.locator('.story-stop-landmark svg')).toHaveCount(3)
  await context.setOffline(false)
})

test('Story Mode opens the map before the first mission from a fresh install', async ({ page }) => {
  await page.goto('/#practice/story')
  await expect(page.getByRole('heading', { level: 1, name: 'The South Dakota route' })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Start trip', exact: true })).toBeVisible()
  await expect(page.getByText('Finish the trip to the library to unlock this stop.', { exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Resume trip', exact: true })).toHaveCount(0)
})
