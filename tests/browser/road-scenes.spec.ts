import { expect, test, type Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { encodeBackup } from '../../src/state/backup'
import { emptyProgress } from '../../src/state/model'
import { roadScenes } from '../../src/study/road-scene'

const curriculum = JSON.parse(readFileSync(new URL('../../src/curriculum/content.json', import.meta.url), 'utf8')) as {
  version: number
  concepts: { id: string; revision: number }[]
}

const junction = roadScenes.junction
const hazard = roadScenes.hazard

async function openExercise(page: Page) {
  await page.goto('/#practice/road-scenes')
  const scene = page.locator('.road-scene')
  await expect(scene).toBeVisible()
  return scene
}

async function answerCorrectly(page: Page) {
  await page.getByRole('button', { name: 'The car on your right', exact: true }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
}

test('stays paused at the decision point for as long as the learner needs', async ({ page }) => {
  const scene = await openExercise(page)
  const vehicle = scene.locator('.road-scene-vehicle')
  await expect(scene).toHaveAttribute('data-play', 'false')
  await expect(scene).toHaveAttribute('data-motion', 'idle')
  await expect(scene).toHaveAttribute('data-frame', '0')
  await expect(vehicle).toHaveAttribute('data-x', String(junction.frames[0].x))
  await expect(vehicle).toHaveAttribute('data-y', String(junction.frames[0].y))

  await page.waitForTimeout(2200)
  await expect(scene).toHaveAttribute('data-play', 'false')
  await expect(scene).toHaveAttribute('data-frame', '0')
  await expect(vehicle).toHaveAttribute('data-x', String(junction.frames[0].x))
  await expect(scene.locator('.road-scene-controls')).toHaveCount(0)
})

test('a correct answer plays to the final frame with an intermediate position and the clue', async ({ page }) => {
  const scene = await openExercise(page)
  const vehicle = scene.locator('.road-scene-vehicle')
  const finalX = junction.frames[junction.frames.length - 1].x
  await answerCorrectly(page)
  await expect(scene).toHaveAttribute('data-play', 'true')
  await expect(scene).toHaveAttribute('data-motion', 'full')

  await page.waitForTimeout(400)
  const intermediate = Number(await vehicle.getAttribute('data-x'))
  expect(intermediate).toBeGreaterThan(finalX)
  expect(intermediate).toBeLessThan(junction.frames[0].x)

  await expect.poll(async () => Number(await vehicle.getAttribute('data-x'))).toBe(finalX)
  await expect(scene).toHaveAttribute('data-frame', '3')
  await expect(scene.locator('.road-scene-caption')).toHaveText(junction.frames[3].caption)
  const clue = scene.locator('.road-scene-clue')
  await expect(clue).toHaveCount(1)
  await expect(clue).toBeVisible()
  await expect(clue).toHaveAttribute('data-clue', junction.clue)
  await expect(scene.locator('.road-scene-clue-text')).toHaveText('Decisive clue: ' + junction.clue)
})

test('an incorrect answer still plays the scene and reveals the clue', async ({ page }) => {
  const scene = await openExercise(page)
  const vehicle = scene.locator('.road-scene-vehicle')
  const finalX = junction.frames[junction.frames.length - 1].x
  await page.getByRole('button', { name: 'Your car', exact: true }).click()
  await expect(page.getByText('Incorrect', { exact: true })).toBeVisible()
  await expect(scene).toHaveAttribute('data-play', 'true')
  await expect.poll(async () => Number(await vehicle.getAttribute('data-x'))).toBe(finalX)
  await expect(scene).toHaveAttribute('data-frame', '3')
  await expect(scene.locator('.road-scene-clue')).toBeVisible()
  await expect(scene.locator('.road-scene-clue-text')).toContainText(junction.clue)
})

test('step controls move exactly one frame, hold still, and replay from the start', async ({ page }) => {
  const scene = await openExercise(page)
  const vehicle = scene.locator('.road-scene-vehicle')
  const back = page.getByRole('button', { name: 'Step back', exact: true })
  const forward = page.getByRole('button', { name: 'Step forward', exact: true })
  const replay = page.getByRole('button', { name: 'Replay scene', exact: true })

  await answerCorrectly(page)
  await expect.poll(async () => Number(await scene.getAttribute('data-frame'))).toBe(3)
  await expect(forward).toBeDisabled()

  await back.click()
  await expect(scene).toHaveAttribute('data-frame', '2')
  await expect(vehicle).toHaveAttribute('data-x', String(junction.frames[2].x))
  await forward.click()
  await expect(scene).toHaveAttribute('data-frame', '3')
  await expect(vehicle).toHaveAttribute('data-x', String(junction.frames[3].x))
  await page.waitForTimeout(400)
  await expect(scene).toHaveAttribute('data-frame', '3')
  await expect(vehicle).toHaveAttribute('data-x', String(junction.frames[3].x))

  for (let frame = junction.frames.length - 2; frame >= 0; frame--) {
    await back.click()
    await expect(scene).toHaveAttribute('data-frame', String(frame))
    await expect(vehicle).toHaveAttribute('data-x', String(junction.frames[frame].x))
  }
  await expect.poll(async () => Number(await scene.getAttribute('data-frame'))).toBe(0)
  await expect(back).toBeDisabled()

  await forward.click()
  await expect(scene).toHaveAttribute('data-frame', '1')
  await expect(vehicle).toHaveAttribute('data-x', String(junction.frames[1].x))

  await replay.click()
  await expect.poll(async () => Number(await scene.getAttribute('data-frame'))).toBeLessThan(3)
  await expect.poll(async () => Number(await scene.getAttribute('data-frame'))).toBe(3)
  await expect(vehicle).toHaveAttribute('data-x', String(junction.frames[3].x))
  await expect(forward).toBeDisabled()
})

test('reduced motion shows a static four-step sequence with no controls and no movement', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  const scene = await openExercise(page)
  const vehicle = scene.locator('.road-scene-vehicle')
  await expect(scene).toHaveAttribute('data-motion', 'idle')
  await answerCorrectly(page)
  await expect(scene).toHaveAttribute('data-motion', 'static')
  await expect(scene.locator('.road-scene-controls')).toHaveCount(0)
  const steps = scene.locator('.road-scene-sequence li')
  await expect(steps).toHaveCount(4)
  for (let index = 0; index < 4; index++) {
    const step = steps.nth(index)
    await expect(step).toHaveAttribute('data-frame', String(index))
    await expect(step.locator('svg')).toBeVisible()
    await expect(step.getByText(junction.frames[index].caption, { exact: true })).toBeVisible()
  }
  await expect(scene.locator('.road-scene-clue-text')).toBeVisible()
  const before = await vehicle.getAttribute('data-x')
  await page.waitForTimeout(1200)
  expect(await vehicle.getAttribute('data-x')).toBe(before)
})

test('replaying never awards more XP and a scored answer stays locked', async ({ page }) => {
  const scene = await openExercise(page)
  await answerCorrectly(page)
  await expect(page.locator('.answers .answer:not([disabled])')).toHaveCount(0)

  await page.getByRole('link', { name: 'Progress', exact: true }).click()
  await expect(page.getByText('10 XP', { exact: true })).toBeVisible()

  await page.goto('/#practice/road-scenes')
  const resumed = page.locator('.road-scene')
  await expect(resumed).toHaveAttribute('data-motion', 'instant')
  await expect(resumed).toHaveAttribute('data-frame', '3')
  await expect(page.locator('.answers .answer:not([disabled])')).toHaveCount(0)
  const replay = page.getByRole('button', { name: 'Replay scene', exact: true })
  await replay.click()
  await replay.click()

  await page.getByRole('link', { name: 'Progress', exact: true }).click()
  await expect(page.getByText('10 XP', { exact: true })).toBeVisible()
  await expect(scene).toHaveCount(0)
})

test('the next scene animates after resuming an already answered round', async ({ page }) => {
  await openExercise(page)
  await answerCorrectly(page)
  await page.reload()
  const scene = page.locator('.road-scene')
  await expect(scene).toHaveAttribute('data-motion', 'instant')
  await page.getByRole('button', { name: 'Next challenge', exact: true }).click()
  await expect(scene).toHaveAttribute('data-scene', 'hazard')
  await expect(scene).toHaveAttribute('data-motion', 'idle')
  await page.getByRole('button', { name: 'Stop and let the pedestrian cross', exact: true }).click()
  await expect(scene).toHaveAttribute('data-motion', 'full')
  await expect(scene).toHaveAttribute('data-frame', '3')
})

test('a saved lesson shows the road scene only in its check card and starts on the answer', async ({ page }) => {
  const conceptIds = ['crosswalk', 'equal-arrival', 'stop-sign']
  const revision = (id: string) => curriculum.concepts.find(concept => concept.id === id)!.revision
  const items = [
    ...conceptIds.map(conceptId => ({ conceptId, revision: revision(conceptId), kind: 'practice' as const, phase: 'teach' as const })),
    ...conceptIds.map(conceptId => ({ conceptId, revision: revision(conceptId), kind: 'practice' as const, phase: 'check' as const })),
  ]
  const progress = {
    ...emptyProgress(),
    run: {
      id: 'road-scene-lesson',
      mode: 'lesson' as const,
      title: 'People crossing',
      cursor: 3,
      items,
      answers: items.map(() => null),
    },
  }
  await page.goto('/#settings')
  await page.getByLabel('Choose a backup file').setInputFiles({
    name: 'lesson.json',
    mimeType: 'application/json',
    buffer: Buffer.from(encodeBackup(progress, curriculum.version)),
  })
  await page.getByRole('button', { name: 'Restore saved progress' }).click()
  await expect(page.getByText('Progress restored from the saved backup.')).toBeVisible()
  await page.getByRole('link', { name: 'Today', exact: true }).click()
  await page.getByRole('button', { name: 'Resume activity' }).click()

  const scene = page.locator('.road-scene')
  await expect(scene).toBeVisible()
  await expect(scene).toHaveAttribute('data-scene', 'hazard')
  await expect(scene).toHaveAttribute('data-play', 'false')
  await expect(scene).toHaveAttribute('data-frame', '0')
  await page.waitForTimeout(2200)
  await expect(scene).toHaveAttribute('data-frame', '0')

  await page.getByRole('button', { name: 'Yield and stop if needed', exact: true }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  await expect(scene).toHaveAttribute('data-play', 'true')
  await expect.poll(async () => Number(await scene.getAttribute('data-frame'))).toBeGreaterThan(0)
  await expect(scene.locator('.road-scene-clue')).toBeVisible()
  await expect(scene.locator('.road-scene-clue-text')).toContainText(hazard.clue)
})

test('the exercise does not overflow the screen at phone width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  const scene = await openExercise(page)
  await answerCorrectly(page)
  await expect(scene.locator('.road-scene-controls')).toBeVisible()
  await expect.poll(async () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1)
})
