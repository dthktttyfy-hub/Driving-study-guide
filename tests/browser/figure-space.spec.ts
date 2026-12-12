import { expect, test } from '@playwright/test'
import type { Locator, Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { emptyProgress, levelPolicy } from '../../src/state/model'
import type { StudyRun } from '../../src/state/model'
import { startGroupCheck } from './lesson-flow'
import { seedProgress } from './progress-store'

/**
 * A manual picture must never move the buttons below it (#149). Each test holds
 * the picture back, presses an answer, lets the picture arrive while the press
 * is still down, and then lifts. The button has to stay under the finger and
 * the app has to record the answer that was pressed.
 */

const { concepts } = JSON.parse(readFileSync(new URL('../../src/curriculum/content.json', import.meta.url), 'utf8')) as { concepts: { id: string; revision: number }[] }
const revisionOf = (id: string) => concepts.find(concept => concept.id === id)!.revision

const phone = { width: 390, height: 844 }
const everyPicture = /\/manual\/[^/]+\.(png|jpg)$/

/** Holds every matching response until the returned release is called. */
async function hold (page: Page, url: RegExp) {
  const waiting: (() => void)[] = []
  let released = false
  let requested = 0
  await page.route(url, async route => {
    requested += 1
    if (!released) await new Promise<void>(resume => waiting.push(resume))
    await route.continue()
  })
  return {
    requested: () => requested,
    release: () => { released = true; waiting.splice(0).forEach(resume => resume()) },
  }
}

const loaded = (pictures: Locator) => pictures.evaluateAll(images =>
  images.length > 0 && images.every(image => (image as HTMLImageElement).naturalWidth > 0))

/** Distance of each element from the top of the document, whatever the scroll. */
const tops = (elements: Locator) => elements.evaluateAll(nodes =>
  nodes.map(node => Math.round((node.getBoundingClientRect().top + window.scrollY) * 10) / 10))

const boxes = (pictures: Locator) => pictures.evaluateAll(images => images.map(image => {
  const { width, height } = image.getBoundingClientRect()
  return { width: Math.round(width), height: Math.round(height) }
}))

/**
 * Presses a button, releases the held pictures while it is down, then lifts.
 * Every button below the pictures must be where it was before they arrived.
 */
async function pressWhilePicturesArrive (page: Page, { button, buttons, pictures, release }: { button: Locator; buttons: Locator; pictures: Locator; release: () => void }) {
  await expect(button).toBeVisible()
  await expect(pictures.first()).toBeAttached()
  expect(await loaded(pictures), 'the pictures are still held back').toBe(false)
  await button.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }))
  const before = await tops(buttons)
  const reserved = await boxes(pictures)
  const box = (await button.boundingBox())!
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2)
  await page.mouse.down()
  release()
  await expect.poll(() => loaded(pictures)).toBe(true)
  const after = await tops(buttons)
  const shown = await boxes(pictures)
  await page.mouse.up()
  test.info().annotations.push({ type: 'button tops', description: `before ${before.join(', ')} · after ${after.join(', ')}` })
  expect.soft(after, 'the buttons stay in place').toEqual(before)
  expect.soft(shown, 'the reserved space matches the picture').toEqual(reserved)
}

function seededRun (mode: 'lesson' | 'exam', items: StudyRun['items']): StudyRun {
  return { id: 'figure-space', mode, title: 'Figure space', items, answers: items.map(() => null), cursor: 0 }
}

function item (conceptId: string, phase?: 'teach' | 'check') {
  return { conceptId, revision: revisionOf(conceptId), kind: 'practice' as const, ...(phase ? { phase } : {}) }
}

async function resume (page: Page, run: StudyRun) {
  await page.goto('/')
  await seedProgress(page, { ...emptyProgress(), run })
  await page.goto('/?seed=' + Date.now())
  await page.getByRole('button', { name: 'Resume activity', exact: true }).click()
}

/** A finished one-question section test, opened from the exam history. */
async function openExamReview (page: Page) {
  const at = Date.now() - 1000
  await page.goto('/')
  await seedProgress(page, {
    ...emptyProgress(),
    attempts: [{ ...item('yield-sign'), sessionId: 'reviewed', mode: 'exam', selected: 0, correct: true, at }],
    completed: [{ id: 'reviewed', mode: 'exam', at, score: 1, total: 1, scope: 'section', section: 'rules', levelPolicy, sections: { rules: { correct: 1, total: 1 } } }],
  })
  await page.goto('/?seed=' + Date.now() + '#test')
  await page.locator('.exam-attempts summary').first().click()
}

test.describe('with the picture held back', () => {
  // A service worker would answer the picture request before the test can hold it.
  test.use({ serviceWorkers: 'block', viewport: phone })

  for (const width of [390, 320]) {
    test(`the first hazard scene keeps its answers in place at ${width} px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 })
      const { release } = await hold(page, everyPicture)
      await page.goto('/#practice/hazards')
      await pressWhilePicturesArrive(page, {
        button: page.getByRole('button', { name: 'Stop and let the pedestrian cross', exact: true }),
        buttons: page.locator('.answers .answer'), pictures: page.locator('.scene-figure img'), release,
      })
      await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
      await expect(page.locator('.answer.correct')).toHaveText('Stop and let the pedestrian cross')
    })
  }

  test('a later hazard scene keeps its answers in place', async ({ page }) => {
    const { release } = await hold(page, /\/manual\/school-bus\.png$/)
    await page.goto('/#practice/hazards')
    await expect.poll(() => loaded(page.locator('.scene-figure img'))).toBe(true)
    await page.getByRole('button', { name: 'Stop and let the pedestrian cross', exact: true }).click()
    await page.getByRole('button', { name: 'Next challenge', exact: true }).click()
    await page.getByRole('button', { name: 'Tap Water pooled across your lane', exact: true }).click()
    await page.getByRole('button', { name: 'Next challenge', exact: true }).click()
    const early = 'As soon as the children step off the bus'
    await pressWhilePicturesArrive(page, {
      button: page.getByRole('button', { name: early, exact: true }),
      buttons: page.locator('.answers .answer'), pictures: page.locator('.scene-figure img'), release,
    })
    await expect(page.getByRole('heading', { name: 'Incorrect', exact: true })).toBeVisible()
    await expect(page.locator('.answer.incorrect-choice')).toHaveText(early)
  })

  test('the four-way stop keeps its answers in place', async ({ page }) => {
    const { release } = await hold(page, everyPicture)
    await page.goto('/#practice/intersections')
    await pressWhilePicturesArrive(page, {
      button: page.getByRole('button', { name: 'The car on your right', exact: true }),
      buttons: page.locator('.answers .answer'), pictures: page.locator('.scene-figure img'), release,
    })
    await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
  })

  test('a sign question keeps its answers in place', async ({ page }) => {
    const { release } = await hold(page, everyPicture)
    await page.goto('/#practice/signs')
    await page.getByRole('button', { name: 'Recognize signs', exact: true }).click()
    await pressWhilePicturesArrive(page, {
      button: page.getByRole('button', { name: 'Make a complete stop', exact: true }),
      buttons: page.locator('.answers .answer'), pictures: page.locator('.sign-stage img'), release,
    })
    await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
  })

  test('sign matching keeps its cards in place', async ({ page }) => {
    const { release } = await hold(page, everyPicture)
    await page.goto('/#practice/signs')
    await page.getByRole('button', { name: 'Match signs', exact: true }).click()
    const cards = page.locator('[aria-label="Cards"] button')
    await expect(cards).toHaveCount(7)
    await pressWhilePicturesArrive(page, {
      button: cards.nth(3), buttons: page.locator('.match-board button'), pictures: cards.locator('img'), release,
    })
    await expect(cards.nth(3)).toHaveAttribute('aria-pressed', 'true')
  })

  test('a lesson card keeps its Next button in place', async ({ page }) => {
    const { release } = await hold(page, everyPicture)
    // This concept shows the tall figure with its full-size link.
    await resume(page, seededRun('lesson', [item('ddi-path', 'teach'), item('yield-sign', 'teach'), item('ddi-path', 'check'), item('yield-sign', 'check')]))
    await pressWhilePicturesArrive(page, {
      button: page.getByRole('button', { name: 'Next concept', exact: true }),
      buttons: page.locator('.lesson-card .action'), pictures: page.locator('.lesson-card img'), release,
    })
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('YIELD')
  })

  test('a lesson question keeps its answers in place', async ({ page }) => {
    const { release } = await hold(page, everyPicture)
    await page.goto('/')
    await page.getByRole('button', { name: 'Start studying' }).click()
    await startGroupCheck(page)
    await pressWhilePicturesArrive(page, {
      button: page.getByRole('button', { name: 'Stop completely and yield before proceeding' }),
      buttons: page.locator('.answers .answer'), pictures: page.locator('.lesson-card img'), release,
    })
    await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
  })

  test('an exam question keeps its answers in place', async ({ page }) => {
    const { release } = await hold(page, /\/manual\/yield-sign\.png$/)
    await resume(page, { ...seededRun('exam', [item('yield-sign')]), scope: 'section', section: 'rules', sectionOf: ['rules'] })
    const right = page.getByRole('button', { name: 'Slow and yield, stopping if necessary', exact: true })
    await pressWhilePicturesArrive(page, {
      button: right, buttons: page.locator('.answers .answer, .exam-controls button'), pictures: page.locator('.lesson-card img'), release,
    })
    await expect(right).toHaveAttribute('aria-pressed', 'true')
  })

  test('the knowledge check keeps every answer in place', async ({ page }) => {
    const { release } = await hold(page, everyPicture)
    await page.goto('/#learn/knowledge-check')
    const fifth = page.locator('li.review-question').nth(4)
    await pressWhilePicturesArrive(page, {
      button: fifth.getByRole('button', { name: 'sharp curve ahead.' }),
      buttons: page.locator('li.review-question .answer'), pictures: page.locator('li.review-question img'), release,
    })
    await expect(fifth.getByText('Correct.', { exact: true })).toBeVisible()
  })

  test('a manual page keeps its text in place under the page scan', async ({ page }) => {
    const { release } = await hold(page, /\/manual\/pages\/page-33\.jpg$/)
    await page.goto('/#learn/manual/33')
    const scan = page.locator('.manual-page-scan')
    await expect(scan).toBeAttached()
    const height = () => scan.evaluate(image => Math.round(image.getBoundingClientRect().height))
    const reserved = await height()
    release()
    await expect.poll(() => loaded(scan)).toBe(true)
    expect(reserved).toBe(await height())
  })

  // The picture list is a separate download. Until it arrives the app cannot
  // know how much room a question needs, so the question waits for it.
  const screens = [
    { name: 'a hazard scene', open: (page: Page) => page.goto('/#practice/hazards'), buttons: '.answers .answer', pictures: '.scene-figure img' },
    { name: 'a lesson card', open: (page: Page) => resume(page, seededRun('lesson', [item('yield-sign', 'teach'), item('yield-sign', 'check')])), buttons: '.lesson-card .action', pictures: '.lesson-card img' },
    { name: 'an exam question', open: (page: Page) => resume(page, { ...seededRun('exam', [item('yield-sign')]), scope: 'section', section: 'rules', sectionOf: ['rules'] }), buttons: '.answers .answer', pictures: '.lesson-card img' },
    { name: 'an exam review', open: openExamReview, buttons: '.exam-questions .feedback', pictures: '.exam-questions li > img' },
  ]
  for (const { name, open, buttons, pictures } of screens) {
    test(`${name} does not move when the picture list arrives late`, async ({ page }) => {
      const list = await hold(page, /\/assets\/figure-catalog-[^/]+\.js$/)
      const picture = await hold(page, everyPicture)
      await open(page)
      await expect.poll(list.requested).toBeGreaterThan(0)
      await watchTops(page, buttons)
      list.release()
      await expect(page.locator(pictures).first()).toBeAttached()
      // Positions are read once per frame, so wait for one before the picture lands.
      await expect.poll(() => seenTops(page)).not.toEqual([])
      picture.release()
      await expect.poll(() => loaded(page.locator(pictures))).toBe(true)
      expect(await seenTops(page)).toEqual([(await tops(page.locator(buttons)))[0]])
    })
  }

  test('a question still works when the picture list cannot be downloaded', async ({ page }) => {
    await page.route(/\/assets\/figure-catalog-[^/]+\.js$/, route => route.abort())
    await page.goto('/#practice/hazards')
    await page.getByRole('button', { name: 'Stop and let the pedestrian cross', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
  })
})

/** Records each distinct position the first matching element is painted at. */
async function watchTops (page: Page, selector: string) {
  await page.evaluate(recordTops, selector)
}

function recordTops (selector: string) {
  const seen: number[] = []
  Object.assign(window, { seenTops: seen })
  const look = () => {
    const element = document.querySelector(selector)
    if (element) {
      const top = Math.round((element.getBoundingClientRect().top + window.scrollY) * 10) / 10
      if (seen.at(-1) !== top) seen.push(top)
    }
    requestAnimationFrame(look)
  }
  look()
}

const seenTops = (page: Page) => page.evaluate(() => (window as unknown as { seenTops: number[] }).seenTops)

test.describe('reopened offline', () => {
  test.use({ viewport: phone })

  test('a hazard scene opens offline without moving its answers', async ({ page, context }) => {
    await page.goto('/')
    await page.waitForFunction(() => !!navigator.serviceWorker.controller)
    await context.setOffline(true)
    await page.addInitScript(recordTops, '.answers .answer')
    await page.goto('/#practice/hazards')
    await page.reload()
    const picture = page.locator('.scene-figure img')
    await expect.poll(() => loaded(picture)).toBe(true)
    await expect.poll(() => seenTops(page)).not.toEqual([])
    expect(await seenTops(page)).toEqual([(await tops(page.locator('.answers .answer')))[0]])
    await page.getByRole('button', { name: 'Stop and let the pedestrian cross', exact: true }).click()
    await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
  })
})
