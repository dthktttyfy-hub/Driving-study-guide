import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { resolve, sep } from 'node:path'
import { expect, test } from '@playwright/test'
import type { Locator, Page, Route } from '@playwright/test'
import { emptyProgress } from '../../src/state/model'
import type { Progress } from '../../src/state/model'
import { seedProgress } from './progress-store'

/**
 * The supplemental intersection walkthroughs (#150, #151). These tests drive
 * the real UI: the scored question stays the prediction, the manual's own
 * figure stays on screen, and the walkthrough appears only after the answer
 * with its own controls. The stored progress must never move.
 */

const stopChoice = 'The car on your right'
const turnChoice = 'Let the oncoming car clear, then turn when safe'
const roundaboutChoice = 'After the circulating car passes and there is a safe gap'

async function openRoundabout (page: Page, answer = roundaboutChoice) {
  await page.goto('/#practice/intersections')
  await page.getByRole('button', { name: stopChoice, exact: true }).click()
  await page.getByRole('button', { name: 'Next challenge', exact: true }).click()
  await page.getByRole('button', { name: turnChoice, exact: true }).click()
  await page.getByRole('button', { name: 'Next challenge', exact: true }).click()
  await page.getByRole('button', { name: answer, exact: true }).click()
  await expect(page.getByRole('heading', { name: /Correct!|Incorrect/ })).toBeVisible()
}

async function pose (car: Locator) {
  return car.evaluate(element => ({ x: Number(element.getAttribute('data-x')), y: Number(element.getAttribute('data-y')) }))
}

function readStoredProgress (page: Page) {
  return page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('road-ready-sd', 1)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(new Error(request.error?.message ?? 'IndexedDB open failed'))
    })
    return await new Promise<{ attempts: unknown[]; completed: unknown[]; rev?: number; activities?: unknown }>(resolve => {
      const transaction = database.transaction('progress', 'readonly')
      const get = transaction.objectStore('progress').get('student')
      get.onsuccess = () => resolve(get.result as { attempts: unknown[]; completed: unknown[]; rev?: number; activities?: unknown })
    })
  })
}

function seededRun (id: string, items: { conceptId: string; phase: 'teach' | 'check' }[]): Progress {
  return {
    ...emptyProgress(),
    run: {
      id,
      mode: 'lesson',
      title: 'Driving in general',
      chapter: 'Driving in General',
      subsection: 'Intersections',
      items: items.map(item => ({ conceptId: item.conceptId, revision: 1, kind: 'practice' as const, phase: item.phase })),
      answers: items.map(() => null),
      cursor: 0,
    },
  }
}

async function resume (page: Page, progress: Progress) {
  await page.goto('/')
  await seedProgress(page, progress)
  await page.goto('/?seed=' + Date.now())
  await page.getByRole('button', { name: 'Resume activity' }).click()
}

test('the four-way prediction keeps its manual figure and replays the right-hand-first order', async ({ page }) => {
  await page.goto('/#practice/intersections')

  // The manual's own figure is the presentation, and no walkthrough shows yet.
  const figure = page.locator('.scene-figure').getByRole('img', { name: /Overhead four-way stop/ })
  await expect(figure).toBeVisible()
  await expect(figure).toHaveAttribute('src', /manual\/equal-arrival\.png$/)
  await expect(page.locator('[data-demo="crossroads"]')).toHaveCount(0)

  await page.getByRole('button', { name: stopChoice, exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
  await expect(figure).toBeVisible()

  const demo = page.locator('[data-demo="crossroads"]')
  await expect(demo).toBeVisible()
  await expect(demo.getByRole('heading', { name: 'Four-way stop walkthrough' })).toBeVisible()
  await expect(demo.locator('.demo-legend')).toContainText('Lime hatchback: your car')

  // Step 1: both cars approach and arrive together.
  await expect(demo.locator('.demo-stepcount')).toHaveText('Step 1 of 6')
  const learner = demo.locator('[data-role="learner"]')
  const other = demo.locator('[data-role="other"]')
  const arrival = await pose(learner)
  expect(arrival.x).toBeCloseTo(296, 0)
  expect(arrival.y).toBeGreaterThan(277)
  await expect(other).toHaveAttribute('data-y', '184.0')

  // Both ease to a stop, together, at their lines.
  await demo.getByRole('button', { name: 'Next step', exact: true }).click()
  await expect(demo.locator('.demo-stepcount')).toHaveText('Step 2 of 6')
  await expect(learner).toHaveAttribute('data-y', '277.0')
  await expect(other).toHaveAttribute('data-x', '357.0')

  // The pickup on the right moves first while the learner stays stopped.
  await demo.getByRole('button', { name: 'Next step', exact: true }).click()
  await expect(demo.locator('.demo-stepcount')).toHaveText('Step 3 of 6')
  await expect(demo.locator('.demo-caption')).toContainText('on your right, so it moves first')
  await expect(learner).toHaveAttribute('data-y', '277.0')
  const crossing = await pose(other)
  expect(crossing.x).toBeLessThan(353)
  expect(crossing.x).toBeGreaterThan(100)

  // The learner keeps waiting until the pickup has fully cleared the intersection.
  await demo.getByRole('button', { name: 'Next step', exact: true }).click()
  await expect(demo.locator('.demo-caption')).toContainText('entire pickup has cleared')
  await expect(learner).toHaveAttribute('data-y', '277.0')
  const clearing = await pose(other)
  expect(clearing.x + 18).toBeLessThan(247)

  // Then the learner goes straight north, and both pass through.
  await demo.getByRole('button', { name: 'Next step', exact: true }).click()
  await expect(demo.locator('.demo-caption')).toContainText('Your car goes next')
  const departing = await pose(learner)
  expect(departing.x).toBe(296)
  expect(departing.y).toBeLessThan(273)
  await demo.getByRole('button', { name: 'Next step', exact: true }).click()
  await expect(demo.locator('.demo-stepcount')).toHaveText('Step 6 of 6')
  expect((await pose(learner)).y).toBeLessThan(0)

  // At the last step Next is finished; the walkthrough can still replay.
  await expect(demo.getByRole('button', { name: 'Next step', exact: true })).toHaveAttribute('aria-disabled', 'true')
})

test('the roundabout prediction keeps its manual figure and plays through at normal speed', async ({ page }) => {
  await openRoundabout(page)

  // The manual's multi-lane diagram stays above; the walkthrough loads below.
  await expect(page.locator('.scene-figure').getByRole('img', { name: /Overhead view of a roundabout/ })).toHaveAttribute('src', /manual\/roundabout-entry\.jpg$/)
  const demo = page.locator('[data-demo="roundabout"]')
  await expect(demo).toBeVisible()
  await expect(demo.locator('.demo-stepcount')).toHaveText('Step 1 of 7')

  const learner = demo.locator('[data-role="learner"]')
  const other = demo.locator('[data-role="other"]')
  expect(await pose(learner)).toEqual({ x: 296, y: 331 })
  const start = await pose(other)
  expect(Math.hypot(start.x - 280, start.y - 200)).toBeCloseTo(84, 0)

  // Step 4: the pickup exits; the learner enters once the gap is safe.
  await demo.getByRole('button', { name: 'Next step', exact: true }).click()
  await demo.getByRole('button', { name: 'Next step', exact: true }).click()
  await expect(demo.locator('.demo-caption')).toContainText('passes in front of your entry')
  await expect(learner).toHaveAttribute('data-y', '331.0')
  await demo.getByRole('button', { name: 'Next step', exact: true }).click()
  await expect(demo.locator('.demo-caption')).toContainText('safe gap')
  expect((await pose(learner)).y).toBeLessThan(331)
  expect((await pose(other)).x).toBeGreaterThan(360)

  // Steps 6-7: the learner signals right and leaves north, past the crosswalk.
  await demo.getByRole('button', { name: 'Next step', exact: true }).click()
  await demo.getByRole('button', { name: 'Next step', exact: true }).click()
  await expect(demo.locator('.demo-caption')).toContainText('signals right')
  await expect(learner).toHaveAttribute('data-signal', 'right')
  await demo.getByRole('button', { name: 'Next step', exact: true }).click()
  await expect(demo.locator('.demo-stepcount')).toHaveText('Step 7 of 7')
  const cleared = await pose(learner)
  expect(cleared.y + 18).toBeLessThan(38)

  // Replay restarts the whole sequence and runs to the end on its own.
  await demo.getByRole('button', { name: 'Replay the demonstration', exact: true }).click()
  await expect(demo.locator('.demo-stepcount')).toHaveText('Step 1 of 7')
  await expect(demo.getByRole('button', { name: 'Pause the demonstration', exact: true })).toBeVisible()
  await expect(demo.getByRole('button', { name: 'Play the demonstration', exact: true })).toBeVisible({ timeout: 20_000 })
  await expect(demo.locator('.demo-stepcount')).toHaveText('Step 7 of 7')
  expect((await pose(learner)).y).toBeLessThan(0)

  // The original figure is still on screen after the walkthrough.
  await expect(page.locator('.scene-figure').getByRole('img', { name: /Overhead view of a roundabout/ })).toBeVisible()
})

test('an incorrect answer on either scene still gets its walkthrough and grading never moves', async ({ page }) => {
  await page.goto('/#practice/intersections')
  // Wrong answer on the four-way scene.
  await page.getByRole('button', { name: 'The car on the left', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Incorrect', exact: true })).toBeVisible()
  await expect(page.locator('.answer-correction')).toBeVisible()
  await expect(page.locator('[data-demo="crossroads"]')).toBeVisible()

  // Wrong answer on the roundabout scene.
  await page.getByRole('button', { name: 'Next challenge', exact: true }).click()
  await page.getByRole('button', { name: turnChoice, exact: true }).click()
  await page.getByRole('button', { name: 'Next challenge', exact: true }).click()
  await page.getByRole('button', { name: 'Immediately because the other car is on your left', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Incorrect', exact: true })).toBeVisible()

  const demo = page.locator('[data-demo="roundabout"]')
  await expect(demo).toBeVisible()
  await expect(demo.locator('.demo-stepcount')).toHaveText('Step 1 of 7')

  const before = await readStoredProgress(page)
  // Keyboard: step with Enter, then run and stop the playback.
  const next = demo.getByRole('button', { name: 'Next step', exact: true })
  await next.focus()
  await page.keyboard.press('Enter')
  await expect(demo.locator('.demo-stepcount')).toHaveText('Step 2 of 7')
  const play = demo.getByRole('button', { name: 'Play the demonstration', exact: true })
  await play.focus()
  await page.keyboard.press('Enter')
  await expect(demo.getByRole('button', { name: 'Pause the demonstration', exact: true })).toBeVisible()
  await demo.getByRole('button', { name: 'Pause the demonstration', exact: true }).press('Space')
  await expect(demo.getByRole('button', { name: 'Play the demonstration', exact: true })).toBeVisible()
  await demo.getByRole('button', { name: 'Replay the demonstration', exact: true }).click()
  await demo.getByRole('button', { name: 'Next step', exact: true }).click()

  // The full stored record is identical: no attempts, XP, activities or
  // revision changed by any of the walkthrough interactions.
  const after = await readStoredProgress(page)
  expect(after).toEqual(before)
})

test('reduced motion serves the same walkthrough as still steps with a way back to step 1', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openRoundabout(page)
  await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()

  const demo = page.locator('[data-demo="roundabout"]')
  await expect(demo).toBeVisible()
  await expect(page.getByRole('button', { name: 'Play the demonstration', exact: true })).toHaveCount(0)
  await expect(demo.getByText(/Reduced motion is on/)).toBeVisible()

  // Nothing moves until the learner steps; each step is a still frame.
  await page.waitForTimeout(400)
  await expect(demo.locator('.demo-stepcount')).toHaveText('Step 1 of 7')
  const other = demo.locator('[data-role="other"]')
  const before = await pose(other)
  await demo.getByRole('button', { name: 'Next step', exact: true }).click()
  await expect(demo.locator('.demo-stepcount')).toHaveText('Step 2 of 7')
  const after = await pose(other)
  expect(after.x).not.toBeCloseTo(before.x, 1)
  await page.waitForTimeout(300)
  expect(await pose(other)).toEqual(after)

  // A way back to the first still frame is offered and works.
  await demo.getByRole('button', { name: 'Back to the first step', exact: true }).click()
  await expect(demo.locator('.demo-stepcount')).toHaveText('Step 1 of 7')
})

test('reduced motion switched on mid-playback stops the motion', async ({ page }) => {
  await openRoundabout(page)
  const demo = page.locator('[data-demo="roundabout"]')
  await demo.getByRole('button', { name: 'Play the demonstration', exact: true }).click()
  await expect(demo.locator('.demo-stage')).toHaveAttribute('data-playing', 'true')

  await page.emulateMedia({ reducedMotion: 'reduce' })
  await expect(demo.locator('.demo-stage')).toHaveAttribute('data-playing', 'false')
  await expect(demo.getByRole('button', { name: 'Back to the first step', exact: true })).toBeVisible()
  const frozen = await pose(demo.locator('[data-role="learner"]'))
  await page.waitForTimeout(400)
  expect(await pose(demo.locator('[data-role="learner"]'))).toEqual(frozen)
})

test('keyboard focus is kept when Previous and Next reach their ends', async ({ page }) => {
  await page.goto('/#practice/intersections')
  await page.getByRole('button', { name: stopChoice, exact: true }).click()
  const demo = page.locator('[data-demo="crossroads"]')
  const next = demo.getByRole('button', { name: 'Next step', exact: true })
  await next.focus()
  for (let clicks = 0; clicks < 5; clicks++) {
    await page.keyboard.press('Enter')
    await expect(demo.locator('.demo-stepcount')).toHaveText('Step ' + (clicks + 2) + ' of 6')
  }
  await expect(next).toHaveAttribute('aria-disabled', 'true')
  await expect(next).toBeFocused()
  await page.keyboard.press('Enter') // must be a no-op, not a dropped focus
  await expect(demo.locator('.demo-stepcount')).toHaveText('Step 6 of 6')
  await expect(next).toBeFocused()

  const previous = demo.getByRole('button', { name: 'Previous step', exact: true })
  await previous.focus()
  for (let clicks = 0; clicks < 5; clicks++) await page.keyboard.press('Enter')
  await expect(demo.locator('.demo-stepcount')).toHaveText('Step 1 of 6')
  await expect(previous).toHaveAttribute('aria-disabled', 'true')
  await expect(previous).toBeFocused()
})

test('a first animation frame that predates the Play tap never breaks the walkthrough', async ({ page }) => {
  // A frame's timestamp is the frame's start, which can fall before the tap
  // was handled. Shift every timestamp back so that always happens here.
  await page.addInitScript(() => {
    const request = window.requestAnimationFrame.bind(window)
    window.requestAnimationFrame = callback => request(now => callback(now - 60))
  })
  const errors: string[] = []
  page.on('pageerror', error => errors.push(error.message))
  await page.goto('/#practice/intersections')
  await page.getByRole('button', { name: stopChoice, exact: true }).click()
  const demo = page.locator('[data-demo="crossroads"]')
  await demo.getByRole('button', { name: 'Play the demonstration', exact: true }).click()
  await expect.poll(async () => Number(await demo.locator('.demo-stage').getAttribute('data-frame'))).toBeGreaterThan(3)
  await demo.getByRole('button', { name: 'Replay the demonstration', exact: true }).click()
  await expect(demo.locator('.demo-stage')).toHaveAttribute('data-playing', 'true')
  await expect.poll(async () => Number(await demo.locator('.demo-stage').getAttribute('data-frame'))).toBeGreaterThan(3)
  await expect(page.getByText(/This screen couldn.t load/)).toHaveCount(0)
  expect(errors).toEqual([])
})

test('a backgrounded tab cannot jump the playback to the end', async ({ page }) => {
  await openRoundabout(page)
  const demo = page.locator('[data-demo="roundabout"]')
  await demo.getByRole('button', { name: 'Play the demonstration', exact: true }).click()
  await expect(demo.locator('.demo-stage')).toHaveAttribute('data-playing', 'true')
  const before = Number(await demo.locator('.demo-stage').getAttribute('data-frame'))
  // Block the main thread for three seconds: the page is frozen like a
  // backgrounded tab, and the next animation frame must not skip ahead.
  await page.evaluate(() => {
    const until = performance.now() + 3000
    while (performance.now() < until) { /* hold the thread */ }
  })
  await page.waitForTimeout(200)
  const after = Number(await demo.locator('.demo-stage').getAttribute('data-frame'))
  expect(after - before).toBeLessThanOrEqual(8)
  await expect(demo.locator('.demo-stage')).toHaveAttribute('data-playing', 'true')
  await demo.getByRole('button', { name: 'Pause the demonstration', exact: true }).click()
})

test('the walkthrough works on a 320px phone and in an offline relaunch for both scenes', async ({ page, context }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)

  // A fresh, full navigation while offline: the four-way scene first.
  await context.setOffline(true)
  await page.goto('/?fresh=' + Date.now() + '#practice/intersections')
  await page.getByRole('button', { name: stopChoice, exact: true }).click()
  const fourway = page.locator('[data-demo="crossroads"]')
  await expect(fourway).toBeVisible()
  const fourwayBoard = fourway.locator('.demo-board')
  await expect.poll(() => fourwayBoard.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  await expect(fourway.locator('[data-role="learner"] img')).toHaveAttribute('src', /learner-hatch/)
  await expect(fourway.locator('[data-role="other"] img')).toHaveAttribute('src', /other-pickup/)

  // Then the roundabout scene, again offline from a full navigation. The
  // four-way answer is saved, so advance through the challenge as a learner
  // would instead of re-answering it.
  await page.goto('/?fresh=' + Date.now() + '#practice/intersections')
  await expect(fourway).toBeVisible()
  await page.getByRole('button', { name: 'Next challenge', exact: true }).click()
  await page.getByRole('button', { name: turnChoice, exact: true }).click()
  await page.getByRole('button', { name: 'Next challenge', exact: true }).click()
  await page.getByRole('button', { name: roundaboutChoice, exact: true }).click()
  const round = page.locator('[data-demo="roundabout"]')
  await expect(round).toBeVisible()
  const roundBoard = round.locator('.demo-board')
  await expect.poll(() => roundBoard.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)

  // No horizontal scrolling and the controls stay usable on a narrow phone.
  await expect.poll(async () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1)
  await round.getByRole('button', { name: 'Next step', exact: true }).click()
  await expect(round.locator('.demo-stepcount')).toHaveText('Step 2 of 7')
  await context.setOffline(false)
})

test('the Practice entry keeps the illustration and the description at 320px', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 })
  await page.goto('/#practice')
  const row = page.getByRole('link', { name: /Intersection decisions/ })
  await expect(row).toBeVisible()
  await expect(row.getByText('Decide who goes first, then watch how it plays out.')).toBeVisible()
  const art = row.locator('img')
  await expect(art).toBeVisible()
  await expect.poll(() => art.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  const title = row.getByText('Intersection decisions', { exact: true })
  const box = await title.boundingBox()
  expect(box).not.toBeNull()
  expect(box!.x).toBeGreaterThanOrEqual(0)
  expect(box!.x + box!.width).toBeLessThanOrEqual(320)
  // The picture has its own column: the title and description never cover it.
  const picture = await art.boundingBox()
  expect(picture).not.toBeNull()
  expect(box!.x).toBeGreaterThanOrEqual(picture!.x + picture!.width)
  await expect.poll(async () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1)
})

test('the roundabout walkthrough opens from the matching Learn lesson in place', async ({ page }) => {
  await resume(page, seededRun('browser-walkthrough-round', [
    { conceptId: 'roundabout', phase: 'teach' },
    { conceptId: 'roundabout', phase: 'check' },
  ]))
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Roundabout entries')
  await expect(page.locator('.scene-figure')).toHaveCount(0)
  await expect(page.locator('[data-demo="roundabout"]')).toHaveCount(0)

  const invite = page.getByRole('button', { name: 'See how it works', exact: true })
  await expect(invite).toBeVisible()
  await invite.click()
  const demo = page.locator('[data-demo="roundabout"]')
  await expect(demo).toBeVisible()
  await expect(demo.locator('.demo-stepcount')).toHaveText('Step 1 of 7')

  // The lesson keeps its place; the walkthrough is a supplement, not a step.
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Roundabout entries')
  await demo.getByRole('button', { name: 'Next step', exact: true }).click()
  await expect(demo.locator('.demo-stepcount')).toHaveText('Step 2 of 7')

  // Collapse and continue the lesson; the check card still follows.
  await page.getByRole('button', { name: 'Hide the walkthrough', exact: true }).click()
  await expect(page.locator('[data-demo="roundabout"]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Start the group check (1 questions)', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(/priority at the nearby entry/i)
})

test('the invite resets between concepts instead of carrying its state over', async ({ page }) => {
  await resume(page, seededRun('browser-walkthrough-move', [
    { conceptId: 'roundabout', phase: 'teach' },
    { conceptId: 'roundabout-exit', phase: 'teach' },
    { conceptId: 'equal-arrival', phase: 'teach' },
  ]))
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Roundabout entries')
  await page.getByRole('button', { name: 'See how it works', exact: true }).click()
  const demo = page.locator('[data-demo="roundabout"]')
  await demo.getByRole('button', { name: 'Next step', exact: true }).click()
  await expect(demo.locator('.demo-stepcount')).toHaveText('Step 2 of 7')

  // The next concept opens with the invite closed and a fresh walkthrough.
  await page.getByRole('button', { name: 'Next concept', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Signal when exiting')
  await expect(page.locator('[data-demo="roundabout"]')).toHaveCount(0)
  await page.getByRole('button', { name: 'See how it works', exact: true }).click()
  await expect(demo.locator('.demo-stepcount')).toHaveText('Step 1 of 7')

  // A concept with the other walkthrough gets its own, closed as well.
  await page.getByRole('button', { name: 'Next concept', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('At the same time')
  await expect(page.locator('[data-demo]')).toHaveCount(0)
  await page.getByRole('button', { name: 'See how it works', exact: true }).click()
  await expect(page.locator('[data-demo="crossroads"] .demo-stepcount')).toHaveText('Step 1 of 6')
})

test('the equal-arrival lesson offers the four-way walkthrough for free', async ({ page }) => {
  await resume(page, seededRun('browser-walkthrough-four', [
    { conceptId: 'equal-arrival', phase: 'teach' },
    { conceptId: 'equal-arrival', phase: 'check' },
  ]))
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('At the same time')

  const before = await readStoredProgress(page)
  await page.getByRole('button', { name: 'See how it works', exact: true }).click()
  const demo = page.locator('[data-demo="crossroads"]')
  await expect(demo).toBeVisible()
  await demo.getByRole('button', { name: 'Next step', exact: true }).click()
  await expect(demo.locator('.demo-stepcount')).toHaveText('Step 2 of 6')

  const after = await readStoredProgress(page)
  expect(after).toEqual(before)
})

test('leaving the screen stops the motion with no errors', async ({ page }) => {
  const errors: Error[] = []
  page.on('pageerror', error => errors.push(error))
  await openRoundabout(page)
  const demo = page.locator('[data-demo="roundabout"]')
  await demo.getByRole('button', { name: 'Play the demonstration', exact: true }).click()
  await expect(demo.getByRole('button', { name: 'Pause the demonstration', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Back to Practice' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Practice' })).toBeVisible()
  await page.waitForTimeout(300)
  expect(errors).toEqual([])

  // Reopening shows the saved roundabout answer with its walkthrough at rest.
  await page.goto('/#practice/intersections')
  await expect(page.locator('[data-demo="roundabout"] .demo-stepcount')).toHaveText('Step 1 of 7')
})

test.describe('with the service worker blocked and the walkthrough delayed', () => {
  test.use({ serviceWorkers: 'block' })

  test('the continue button cannot move while the chunk and images load', async ({ page }) => {
    const delay = async (route: Route) => {
      await new Promise(resolve => setTimeout(resolve, 900))
      await route.continue()
    }
    await page.route(/IntersectionArt-.*\.js/, delay)
    await page.route(/\.svg(\?|$)/, delay)

    await page.goto('/#practice/intersections')
    await page.getByRole('button', { name: stopChoice, exact: true }).click()
    const button = page.getByRole('button', { name: 'Next challenge', exact: true })
    await expect(button).toBeVisible()
    const before = await button.boundingBox()
    expect(before).not.toBeNull()
    await expect(page.locator('[data-demo="crossroads"]')).toBeVisible()
    const after = await button.boundingBox()
    expect(after).not.toBeNull()
    expect(Math.abs(after!.y - before!.y)).toBeLessThanOrEqual(1)
    expect(Math.abs(after!.x - before!.x)).toBeLessThanOrEqual(1)
  })
})

test('an installed release updates and the walkthrough then works offline', async ({ page, context }) => {
  const dist = resolve('dist')
  let updated = false
  const types: Record<string, string> = { html: 'text/html', js: 'text/javascript', css: 'text/css', svg: 'image/svg+xml', png: 'image/png', webp: 'image/webp', json: 'application/json', webmanifest: 'application/manifest+json' }
  const server = createServer((request, response) => {
    void (async () => {
      try {
        const path = new URL(request.url ?? '/', 'http://127.0.0.1').pathname
        const file = resolve(dist, '.' + (path === '/' ? '/index.html' : path))
        if (!file.startsWith(dist + sep)) { response.writeHead(404).end(); return }
        const kind = file.split('.').at(-1)!
        let body: string | Buffer = await readFile(file)
        if (updated && path === '/sw.js') body = body.toString().replace(/const RELEASE = "[^"]+"/, 'const RELEASE = "browser-walkthrough-update"')
        if (updated && file.endsWith('index.html')) body = body.toString().replace('<title>Road Ready SD</title>', '<title>Road Ready SD updated</title>')
        response.writeHead(200, { 'Content-Type': types[kind] || 'application/octet-stream', 'Cache-Control': 'no-store' }).end(body)
      } catch { response.writeHead(404).end() }
    })()
  })
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve))
  try {
    const address = server.address()
    if (typeof address === 'string' || !address) throw new Error('Missing test address')
    const base = 'http://127.0.0.1:' + address.port

    // The installed release serves the walkthrough online.
    await page.goto(base + '/#practice/intersections')
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    await page.getByRole('button', { name: stopChoice, exact: true }).click()
    const firstBoard = page.locator('[data-demo="crossroads"] .demo-board')
    await expect.poll(() => firstBoard.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)

    // An update arrives; apply it from Today.
    updated = true
    await page.evaluate(async () => { await (await navigator.serviceWorker.ready).update() })
    await page.waitForFunction(async () => !!(await navigator.serviceWorker.ready).waiting)
    await page.goto(base + '/?t=' + Date.now() + '#today')
    await page.getByRole('button', { name: 'Apply update' }).click()
    await expect(page).toHaveTitle('Road Ready SD updated')

    // Offline, the walkthrough now loads from the new release's cache. The
    // saved four-way answer reopens straight into its walkthrough.
    await context.setOffline(true)
    await page.goto(base + '/?t=' + Date.now() + '#practice/intersections')
    const offlineDemo = page.locator('[data-demo="crossroads"]')
    await expect(offlineDemo).toBeVisible()
    await expect(offlineDemo.locator('.demo-stepcount')).toHaveText('Step 1 of 6')
    const boardOffline = offlineDemo.locator('.demo-board')
    await expect.poll(() => boardOffline.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
    await offlineDemo.getByRole('button', { name: 'Next step', exact: true }).click()
    await expect(offlineDemo.locator('.demo-stepcount')).toHaveText('Step 2 of 6')
    await context.setOffline(false)
  } finally {
    server.closeAllConnections()
    await new Promise<void>(resolve => server.close(() => resolve()))
  }
})
