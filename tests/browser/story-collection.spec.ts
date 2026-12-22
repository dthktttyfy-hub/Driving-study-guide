import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'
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

async function seedAndReload(page: Page, progress: Progress, route = '/#practice/story') {
  await page.goto('/')
  // The offline relaunch later in these tests needs an active worker that controls this page.
  await page.waitForFunction(async () => {
    await navigator.serviceWorker.ready
    return Boolean(navigator.serviceWorker.controller)
  })
  await seed(page, progress)
  // Boot with a full document load at the route. A same-document hash change can
  // outrun the app's hashchange listener on a slow runner, and a reload straight
  // after one can be interrupted by the app's own redirect.
  const [path, hash = ''] = route.split('#')
  await page.goto(path + '?seed=' + Date.now() + '#' + hash)
}

const debriefCheckpoint = {
  token: 'debrief-seed', chapterId: 'library-trip' as const, decisionId: 'library-backup', lastChoice: null, stage: 'debrief' as const,
}

const kitItem = (page: Page, title: string) => page.locator('.story-kit-item').filter({ hasText: title })

test('the first award plays a skippable reveal and grants the route patch once', async ({ page }) => {
  await seedAndReload(page, { ...emptyProgress(), campaign: { completed: [], checkpoint: debriefCheckpoint } }, '/#practice/story/trip')

  await expect(page.getByRole('heading', { name: 'Books returned, route learned' })).toBeVisible()
  await page.getByRole('button', { name: 'Add route patch', exact: true }).click()

  const reveal = page.locator('.story-reveal')
  await expect(reveal.getByRole('heading', { level: 1, name: 'Library route patch' })).toBeVisible()
  await expect(reveal.getByText('Earned on the trip to the library.')).toBeVisible()
  await expect(reveal.locator('.story-reveal-art')).toHaveAttribute('data-motion', 'full')
  await expect(reveal.locator('.story-reveal-art svg')).toHaveCSS('animation-name', 'story-reveal-pop')
  await reveal.getByRole('button', { name: 'Skip reveal' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'The South Dakota route' })).toBeVisible()
  await expect(kitItem(page, 'Library route patch')).toHaveAttribute('data-earned', 'true')
  await expect(page.getByText('Library route patch', { exact: true })).toHaveCount(1)
})

test('reduced motion shows the first award without animation and still grants it', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await seedAndReload(page, { ...emptyProgress(), campaign: { completed: [], checkpoint: debriefCheckpoint } }, '/#practice/story/trip')
  await page.getByRole('button', { name: 'Add route patch', exact: true }).click()

  const reveal = page.locator('.story-reveal')
  await expect(reveal.getByRole('heading', { level: 1, name: 'Library route patch' })).toBeVisible()
  await expect(reveal.locator('.story-reveal-art')).toHaveAttribute('data-motion', 'instant')
  await expect(reveal.locator('.story-reveal-art svg')).toHaveCSS('animation-name', 'none')
  await reveal.getByRole('button', { name: 'Skip reveal' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'The South Dakota route' })).toBeVisible()
  await expect(kitItem(page, 'Library route patch')).toHaveAttribute('data-earned', 'true')
})

test('the field kit equips a patch on the route map and keeps it through an offline relaunch and a restore', async ({ page, context }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => false }))
  await seedAndReload(page, { ...emptyProgress(), campaign: { completed: ['library-trip', 'prairie-highway'], checkpoint: null } })

  await expect(kitItem(page, 'Library route patch')).toHaveAttribute('data-earned', 'true')
  await expect(kitItem(page, 'Observation notebook')).toHaveAttribute('data-earned', 'true')
  await expect(kitItem(page, 'Observation notebook').getByRole('button', { name: /patch/ })).toHaveCount(0)
  await expect(kitItem(page, 'Badlands weather patch')).toContainText('Finish the trip to the Badlands to earn this.')

  await kitItem(page, 'Library route patch').getByRole('button', { name: 'Equip patch' }).click()
  await expect(kitItem(page, 'Library route patch')).toHaveAttribute('data-equipped', 'true')
  await expect(kitItem(page, 'Library route patch')).toContainText('Equipped')

  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller))
  await context.setOffline(true)
  await page.reload()
  await expect(kitItem(page, 'Library route patch')).toHaveAttribute('data-equipped', 'true')
  await context.setOffline(false)

  await page.goto('/#settings')
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Back Up Progress' }).click()
  const buffer = await readFile(await (await download).path())
  await page.getByLabel('Choose a backup file').setInputFiles({ name: 'kit.json', mimeType: 'application/json', buffer })
  await page.getByRole('button', { name: 'Replace progress with backup' }).click()
  await expect(page.getByText('Progress restored from the saved backup.')).toBeVisible()

  await page.goto('/#practice/story')
  await expect(kitItem(page, 'Library route patch')).toHaveAttribute('data-equipped', 'true')
  await expect(kitItem(page, 'Observation notebook')).toHaveAttribute('data-earned', 'true')

  await page.goto('/#progress')
  await expect(page.getByRole('heading', { name: 'Field kit' })).toBeVisible()
  await expect(kitItem(page, 'Library route patch')).toHaveAttribute('data-earned', 'true')
  await expect(kitItem(page, 'Library route patch')).toHaveAttribute('data-equipped', 'true')
})

test('the Badlands trip revisits notebook clues and keeps an equipped patch after the finale', async ({ page }) => {
  await seedAndReload(page, { ...emptyProgress(), campaign: { completed: ['library-trip', 'prairie-highway'], checkpoint: null } })
  await kitItem(page, 'Library route patch').getByRole('button', { name: 'Equip patch' }).click()
  await expect(kitItem(page, 'Library route patch')).toHaveAttribute('data-equipped', 'true')
  await page.getByRole('button', { name: 'Start trip', exact: true }).click()

  await expect(page.getByRole('heading', { name: 'Rain is coming over the buttes. What do you look for first?' })).toBeVisible()
  await page.getByRole('button', { name: 'Open notebook' }).click()
  const notebook = page.locator('.story-notebook')
  await expect(notebook.getByRole('heading', { name: 'Observation notebook' })).toBeVisible()
  await expect(notebook.locator('.story-notebook-clues li')).toHaveCount(6)
  await expect(notebook.getByText(/A deer near the shoulder at dusk/)).toBeVisible()
  await expect(notebook.getByText(/person stepping off the curb/)).toBeVisible()

  await page.getByRole('button', { name: 'Tap Rain falling across the road ahead', exact: true }).click()
  await page.getByRole('button', { name: 'Next decision', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'The fog thickens below the pass. Which lights do you use?' })).toBeVisible()
  await page.getByRole('button', { name: 'Open notebook' }).click()
  await expect(notebook.locator('.story-notebook-clues li')).toHaveCount(7)
  await expect(notebook.getByText(/Reduce speed at the first sign of rain/)).toBeVisible()

  await page.getByRole('button', { name: 'Low beams', exact: true }).click()
  await page.getByRole('button', { name: 'Next decision', exact: true }).click()
  await page.getByRole('button', { name: 'Tap Shallow water pooled in your lane', exact: true }).click()
  await page.getByRole('button', { name: 'Next decision', exact: true }).click()
  await page.getByRole('button', { name: 'Slow down and look toward the right edge of your lane', exact: true }).click()
  await page.getByRole('button', { name: 'Finish trip', exact: true }).click()
  await page.getByRole('button', { name: 'Add route patch', exact: true }).click()
  await page.getByRole('button', { name: 'Skip reveal', exact: true }).click()

  await expect(page.locator('.story-map-art [data-stage-art="finished"]')).toHaveCount(1)
  await expect(kitItem(page, 'Badlands weather patch')).toHaveAttribute('data-earned', 'true')
  await expect(kitItem(page, 'Library route patch')).toHaveAttribute('data-equipped', 'true')
})
