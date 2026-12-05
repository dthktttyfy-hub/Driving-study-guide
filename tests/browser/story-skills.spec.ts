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
      request.onerror = () => reject(request.error)
    })
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction('progress', 'readwrite')
      transaction.objectStore('progress').put(value, 'student')
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(transaction.error)
    })
    database.close()
    const channel = new BroadcastChannel('road-ready-progress')
    channel.postMessage('changed')
    channel.close()
  }, progress)
}

const hazardConcepts = ['crosswalk', 'back-up', 'scan']
const coachConcepts = ['equal-arrival', 'following', 'slick-space']
const fillers = ['fatigue', 'vision', 'start', 'stopping', 'steering', 'mirrors', 'seat-belt', 'tire-tread',
  'windows', 'seat-position', 'airbag', 'secure-load', 'acceleration', 'speed-control', 'stop-sign', 'yield-sign',
  'warn-sign', 'rr-sign']

function mastery(concepts: string[], total: number, now: number) {
  const ids = [...concepts, ...fillers.filter(id => !concepts.includes(id)).slice(0, total - concepts.length)]
  return ids.map((conceptId, index) => ({
    conceptId, revision: 1, kind: 'practice' as const, sessionId: 'seed-' + index,
    mode: 'lesson' as const, selected: 0, correct: true, at: now - 1000 * (index + 1),
  }))
}

const crosswalkCheckpoint = {
  token: 'seed-token', chapterId: 'library-trip' as const, decisionId: 'library-crosswalk', lastChoice: null, stage: 'scene' as const,
}

/**
 * Seed the database, then boot with a full document load at the route. A
 * same-document hash change can outrun the app's hashchange listener on a
 * slow runner, which would leave the page on Today.
 */
async function seedAndReload(page: Page, progress: Progress, route = '/#practice/story') {
  await page.goto('/')
  await seed(page, progress)
  const [path, hash = ''] = route.split('#')
  await page.goto(path + '?seed=' + Date.now() + '#' + hash)
}

test('Hazard Scan runs on a spot scene, marks the decision assisted and leaves study evidence alone', async ({ page }) => {
  const now = Date.now()
  await seedAndReload(page, {
    ...emptyProgress(),
    attempts: mastery(hazardConcepts, 10, now),
    campaign: { completed: [], checkpoint: crosswalkCheckpoint },
  }, '/#practice/story/trip')

  const scan = page.getByRole('button', { name: /Hazard Scan/ })
  await expect(scan).toBeVisible()
  await expect(scan).toContainText('NEW')
  await scan.click()
  await expect(page.locator('.story-scan-cue')).toHaveCount(3)
  await expect(page.getByRole('status').filter({ hasText: 'Hazard scan cue 3 of 3' })).toBeAttached()

  await page.getByRole('button', { name: 'Tap Person stepping out between the parked cars', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Correct!' })).toBeVisible()
  await expect(page.getByText('Assisted · Hazard Scan')).toBeVisible()

  await page.goto('/#progress')
  await expect(page.getByText('100 XP')).toBeVisible()
  await expect(page.locator('.stat').filter({ hasText: 'Level' }).locator('strong')).toHaveText('2')

  await page.goto('/#practice/story/trip')
  await page.getByRole('button', { name: 'Next decision' }).click()
  await expect(page.getByRole('heading', { name: /moves first/ })).toBeVisible()
  await expect(page.getByRole('button', { name: /Hazard Scan/ })).toHaveCount(0)
})

test('Hazard Scan is not offered before it is earned and the map shows the progress toward it', async ({ page }) => {
  await page.goto('/#practice/story')
  await expect(page.getByRole('heading', { name: 'Driver skills' })).toBeVisible()
  await expect(page.getByText('Level 2 · you are level 1 · 0 of 3 concepts mastered')).toBeVisible()
  await expect(page.getByRole('button', { name: /Hazard Scan/ })).toHaveCount(0)

  await seedAndReload(page, { ...emptyProgress(), campaign: { completed: [], checkpoint: crosswalkCheckpoint } }, '/#practice/story/trip')
  await expect(page.getByRole('button', { name: /Hazard Scan/ })).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Tap Person stepping out between the parked cars', exact: true })).toBeVisible()
})

test('an earned ability can be tried immediately from the map and is marked as tried', async ({ page }) => {
  await seedAndReload(page, { ...emptyProgress(), attempts: mastery(hazardConcepts, 10, Date.now()) })

  await expect(page.getByText('Earned · ready to try')).toBeVisible()
  await page.getByRole('button', { name: 'Try it now' }).click()
  const trial = page.locator('.story-trial')
  await expect(trial.getByRole('heading', { name: 'Hazard Scan trial' })).toBeVisible()
  await trial.getByRole('button', { name: 'Run the scan' }).click()
  await expect(trial.locator('.story-scan-cue')).toHaveCount(3)
  await trial.getByRole('button', { name: 'Done' }).click()
  await expect(page.getByText('Earned · tried')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Practice again' })).toBeVisible()
})

test('Replay Coach compares both paths after an answer and marks the decision assisted', async ({ page }) => {
  await seedAndReload(page, {
    ...emptyProgress(),
    attempts: mastery(coachConcepts, 20, Date.now()),
    campaign: { completed: [], checkpoint: crosswalkCheckpoint },
  }, '/#practice/story/trip')

  await page.getByRole('button', { name: 'Tap Empty parked car', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Incorrect' })).toBeVisible()
  await expect(page.getByText('Assisted · Replay Coach')).toHaveCount(0)

  await page.getByRole('button', { name: /Replay Coach/ }).click()
  const compare = page.locator('.story-compare')
  await expect(compare.getByText('Your path: Empty parked car')).toBeVisible()
  await expect(compare.getByText('Safest path: Person stepping out between the parked cars')).toBeVisible()
  await expect(page.getByText('Assisted · Replay Coach')).toBeVisible()

  await page.getByRole('button', { name: 'Try again', exact: true }).click()
  await expect(compare).toHaveCount(0)
  await expect(page.getByRole('button', { name: 'Tap Empty parked car', exact: true })).toBeEnabled()
})

test('reduced motion reveals every scan cue at once', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await seedAndReload(page, {
    ...emptyProgress(),
    attempts: mastery(hazardConcepts, 10, Date.now()),
    campaign: { completed: [], checkpoint: crosswalkCheckpoint },
  }, '/#practice/story/trip')
  await page.getByRole('button', { name: /Hazard Scan/ }).click()
  await expect(page.locator('.story-scan-cue')).toHaveCount(3)
  const announcement = page.getByRole('status').filter({ hasText: 'Hazard scan cues:' })
  for (const cue of ['Person stepping out between the parked cars', 'Empty parked car', 'Tree on the lawn']) {
    await expect(announcement).toContainText(cue)
  }
})
