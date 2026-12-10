import { expect, test, type Page } from '@playwright/test'
import { shuffled } from '../../src/study/shuffle'

async function seededAttempts(page: Page) {
  await page.addInitScript(() => {
    Object.defineProperty(crypto, 'randomUUID', { value: () => window.name || 'attempt-0' })
  })
}

const signs = ['stop-sign', 'yield-sign', 'warn-sign', 'rr-sign', 'slow-triangle', 'divided-highway-begins', 'sharp-curve-sign']
const meanings = ['Make a complete stop', 'Let conflicting traffic go first', 'Crossroad ahead', 'Railroad crossing ahead', 'Vehicle traveling below 25 mph', 'A divided highway begins', 'A sharp curve']
const shapes = ['Red octagon with white STOP lettering', 'Downward-pointing red-and-white triangle', 'Yellow diamond with a black cross', 'Round yellow sign marked with an X and two Rs', 'An orange triangle bordered in red on the back of a vehicle', 'Yellow diamond with two black arrows curving away from a black divider near the top of the sign', 'Yellow rectangle with a single black chevron pointing right']

test('matching layouts vary across attempts and stay stable while a pair is matched', async ({ page }) => {
  await seededAttempts(page)
  await page.goto('/#practice/signs')
  await page.getByRole('button', { name: 'Match signs', exact: true }).click()
  const left = page.locator('[aria-label="Cards"] button img, [aria-label="Cards"] button svg')
  const right = page.locator('[aria-label="Matches"] button')
  const expectedLeft = shuffled(signs, 'attempt-0:cards').map(id => shapes[signs.indexOf(id)])
  const expectedRight = shuffled(signs, 'attempt-0:matches').map(id => meanings[signs.indexOf(id)])
  await expect.poll(() => left.evaluateAll(images => images.map(image => image.getAttribute('alt') ?? image.getAttribute('aria-label')))).toEqual(expectedLeft)
  await expect(right).toHaveText(expectedRight)
  await page.getByRole('button', { name: shapes[0], exact: true }).click()
  await page.getByRole('button', { name: meanings[0], exact: true }).click()
  await expect(page.getByRole('status')).toHaveText('Match found!')
  await expect(right).toHaveText(expectedRight)
  await expect(page.getByRole('button', { name: meanings[0], exact: true })).toBeDisabled()
  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await page.evaluate(() => { window.name = 'attempt-1' })
  await page.getByRole('button', { name: 'Resume sign matching', exact: true }).click()
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Start over', exact: true }).click()
  await expect(right).toHaveText(shuffled(signs, 'attempt-1:matches').map(id => meanings[signs.indexOf(id)]))
  expect(await right.allTextContents()).not.toEqual(expectedRight)
})

test('challenge answer placement varies while canonical scores and feedback stay correct', async ({ page }) => {
  await seededAttempts(page)
  await page.goto('/#practice/intersections')
  const answers = page.locator('.answers .answer')
  const choices = [
    'At an all-way stop, yield to the driver on your right when you arrive at the same time',
    'The driver on the right always goes first, even if you arrived earlier',
    'Whoever begins moving first has the right-of-way',
  ]
  const first = shuffled([0, 1, 2], 'attempt-0:choices:0').map(index => choices[index])
  await expect(answers).toHaveText(first)
  await page.getByRole('button', { name: choices[0], exact: true }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  await expect(answers).toHaveText(first)
  const attempts = await page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('road-ready-sd', 1)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(new Error(request.error?.message ?? 'IndexedDB open failed'))
    })
    const progress = await new Promise<{ attempts: { selected: number; correct: boolean }[] }>((resolve, reject) => {
      const request = database.transaction('progress').objectStore('progress').get('student')
      request.onsuccess = () => resolve(request.result as { attempts: { selected: number; correct: boolean }[] })
      request.onerror = () => reject(new Error(request.error?.message ?? 'IndexedDB open failed'))
    })
    database.close()
    return progress.attempts
  })
  expect(attempts).toMatchObject([{ selected: 0, correct: true }])
  await page.getByRole('button', { name: 'Back to Practice', exact: true }).click()
  await page.evaluate(() => { window.name = 'attempt-1' })
  await page.getByRole('link', { name: /Intersection decisions/ }).click()
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Start over', exact: true }).click()
  const second = shuffled([0, 1, 2], 'attempt-1:choices:0').map(index => choices[index])
  await expect(answers).toHaveText(second)
  expect(second).not.toEqual(first)
  await page.getByRole('button', { name: choices[1], exact: true }).click()
  await expect(page.getByText('Incorrect', { exact: true })).toBeVisible()
  await expect(page.locator('.answer.correct')).toHaveText(choices[0])
})


test('memory card layouts vary across attempts and keep each matching pair in place', async ({ page }) => {
  await seededAttempts(page)
  await page.goto('/#practice/cards')
  const values = ['Dry-road following gap', 'At least four seconds', 'Headlights in fog', 'Low beams', 'Check beside your car', 'Look over your shoulder']
  const layouts: string[][] = []
  for (const seed of ['attempt-0', 'attempt-1']) {
    await page.evaluate(value => { window.name = value }, seed)
    await page.getByRole('button', { name: /^(Play|Resume) memory game$/ }).click()
    if (seed === 'attempt-1') {
      page.once('dialog', dialog => dialog.accept())
      await page.getByRole('button', { name: 'Start over', exact: true }).click()
    }
    const order = shuffled([0, 1, 2, 3, 4, 5], seed + ':memory')
    for (const pair of [0, 2, 4]) {
      for (const index of [pair, pair + 1]) {
        await page.getByRole('button', { name: 'Face-down card ' + (order.indexOf(index) + 1), exact: true }).click()
      }
      await expect(page.getByRole('button', { name: values[pair], exact: true })).toBeDisabled()
      await expect(page.getByRole('button', { name: values[pair + 1], exact: true })).toBeDisabled()
    }
    await expect(page.getByRole('status')).toHaveText('All pairs found!')
    const board = page.locator('.memory-board button')
    await expect(board).toHaveText(order.map(index => values[index]))
    layouts.push(await board.allTextContents())
    await page.getByRole('button', { name: 'Back', exact: true }).click()
  }
  expect(layouts[1]).not.toEqual(layouts[0])
})
