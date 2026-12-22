import { expect, test } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { seedProgress as seed, readStoredRun as storedRun } from './progress-store'
import { emptyProgress } from '../../src/state/model'

const curriculum = JSON.parse(readFileSync('src/curriculum/content.json', 'utf8')) as { concepts: { id: string; section: string; revision: number }[] }



const rulesConcept = curriculum.concepts.find(concept => concept.section === 'rules')!
const missedAttempt = {
  conceptId: rulesConcept.id, revision: rulesConcept.revision, kind: 'practice' as const, sessionId: 'missed',
  mode: 'lesson' as const, selected: 1, correct: false, at: Date.now() - 1000,
}

function pausedRun(cursor: number, revision: number) {
  return {
    id: 'paused-run', mode: 'lesson' as const, title: 'Rules of the Road', cursor,
    items: [
      { conceptId: rulesConcept.id, revision, kind: 'practice' as const, phase: 'teach' as const },
      { conceptId: rulesConcept.id, revision, kind: 'practice' as const, phase: 'check' as const },
    ],
    answers: [null, null], chapter: 'Rules of the Road', subsection: 'Rules of the Road',
  }
}

test('student can navigate the app', async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  for (const tab of ['Learn', 'Practice', 'Test', 'Progress', 'Today']) {
    const link = page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: tab })
    await link.click()
    await expect(link).toHaveAttribute('aria-current', 'page')
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible()
  }
  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Settings')
})

const activities = [
  ['cards', 'Flashcards and memory'],
  ['quiz', 'Quick quiz'],
  ['hazards', 'Hazard hunt'],
  ['intersections', 'Intersection decisions'],
  ['road-scenes', 'Road scene replay'],
  ['signs', 'Road sign arcade'],
  ['story', 'Story Mode'],
  ['arcade', 'Practice Arcade'],
] as const

test('Practice groups every activity under a learner goal in one visual order', async ({ page }) => {
  await page.goto('/#practice')
  const groups = page.locator('section.practice-group')
  await expect(groups).toHaveCount(4)
  await expect(groups.nth(0).getByRole('heading', { level: 2 })).toHaveText('Recall and review')
  await expect(groups.nth(1).getByRole('heading', { level: 2 })).toHaveText('Read the road')
  await expect(groups.nth(2).getByRole('heading', { level: 2 })).toHaveText('Take a trip')
  await expect(groups.nth(3).getByRole('heading', { level: 2 })).toHaveText('Just for fun')
  await expect(groups.nth(0).locator('.practice-row')).toHaveCount(2)
  await expect(groups.nth(1).locator('.practice-row')).toHaveCount(4)
  await expect(groups.nth(2).locator('.practice-row')).toHaveCount(1)
  await expect(groups.nth(3).locator('.practice-row')).toHaveCount(1)

  const rows = page.locator('.practice-row')
  await expect(rows).toHaveCount(8)
  for (const [index, [, title]] of activities.entries()) {
    await expect(rows.nth(index).getByText(title, { exact: true })).toBeVisible()
  }
  for (const [, title] of activities) await expect(page.getByText(title, { exact: true })).toHaveCount(1)

  for (const [id, title] of activities) {
    await page.getByRole('link', { name: new RegExp('^' + title) }).click()
    await expect(page).toHaveURL(new RegExp('#practice/' + id + '$'))
    await page.goBack()
    await expect(page.getByRole('heading', { level: 1, name: 'Practice' })).toBeVisible()
  }

  // A direct activity URL still opens its route, and Back returns to the directory.
  await page.goto('/#practice/hazards')
  await expect(page).toHaveURL(/#practice\/hazards$/)
  await page.goBack()
  await expect(page.locator('.practice-row')).toHaveCount(8)
})

test('the Practice directory stays reachable and readable at 320px and desktop widths', async ({ page, isMobile }) => {
  for (const width of [320, 1280]) {
    await page.setViewportSize({ width, height: 720 })
    await page.goto('/#practice')
    await expect(page.locator('.practice-row')).toHaveCount(8)
    await expect.poll(() => page.evaluate(() => document.scrollingElement!.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0)
    for (const row of await page.locator('.practice-row').all()) {
      await expect.poll(() => row.evaluate(element => element.scrollWidth - element.clientWidth)).toBeLessThanOrEqual(0)
    }

    const last = page.locator('.practice-row').last()
    await page.evaluate(() => window.scrollTo(0, document.scrollingElement!.scrollHeight))
    const rowBox = await last.boundingBox()
    const navBox = await page.locator('nav.site-nav').boundingBox()
    expect(rowBox!.y + rowBox!.height).toBeLessThanOrEqual(navBox!.y + 1)

    if (!isMobile) {
      await page.locator('.practice-row').nth(0).focus()
      await page.keyboard.press('Tab')
      const focused = page.locator('.practice-row').nth(1)
      await expect(focused).toBeFocused()
      expect(await focused.evaluate(element => parseFloat(getComputedStyle(element).outlineWidth))).toBeGreaterThan(0)
    }
  }
})

test('Today names the activity its primary action starts or resumes', async ({ page }) => {
  await page.goto('/')
  const hero = page.locator('.home-hero')
  await expect(hero.getByText('NEXT LESSON', { exact: true })).toBeVisible()
  await expect(hero.getByRole('heading', { level: 2 })).toHaveText('Rules of the Road')
  await expect(hero.getByRole('button', { name: 'Start studying' })).toBeVisible()

  // At a phone viewport the title and its action are visible together without scrolling.
  await page.setViewportSize({ width: 390, height: 844 })
  await page.reload()
  for (const control of [hero.getByRole('heading', { level: 2 }), hero.getByRole('button', { name: 'Start studying' })]) {
    const box = await control.boundingBox()
    expect(box!.y).toBeGreaterThanOrEqual(0)
    expect(box!.y + box!.height).toBeLessThanOrEqual(844)
  }
  await hero.getByRole('button', { name: 'Start studying' }).click()
  await expect(page.getByText('Rules of the Road').first()).toBeVisible()
  await expect(page.locator('.lesson-card')).toBeVisible()
})

test('a due review is offered from the hero and starts that review', async ({ page }) => {
  await page.goto('/')
  await seed(page, { ...emptyProgress(), attempts: [missedAttempt] })
  await page.goto('/?seed=' + Date.now() + '#today')

  const hero = page.locator('.home-hero')
  await expect(hero.getByText('REVIEW DUE', { exact: true })).toBeVisible()
  await expect(hero.getByRole('heading', { level: 2 })).toHaveText('Review due')
  await hero.getByRole('button', { name: 'Review due' }).click()
  await expect(page.getByText('Review due').first()).toBeVisible()
  await expect(page.locator('.answers')).toBeVisible()
})

test('a valid paused run wins over due review and resumes the same run', async ({ page }) => {
  await page.goto('/')
  await seed(page, { ...emptyProgress(), attempts: [missedAttempt], run: pausedRun(1, rulesConcept.revision) })
  await page.goto('/?seed=' + Date.now() + '#today')

  const hero = page.locator('.home-hero')
  await expect(hero.getByText('PAUSED ACTIVITY', { exact: true })).toBeVisible()
  await expect(hero.getByRole('heading', { level: 2 })).toHaveText('Rules of the Road')
  const before = await storedRun(page) as { id: string; cursor: number }
  expect(before.id).toBe('paused-run')

  await hero.getByRole('button', { name: 'Resume activity' }).click()
  await expect(page.getByText('Rules of the Road').first()).toBeVisible()
  const after = await storedRun(page) as { id: string; cursor: number }
  expect(after.id).toBe(before.id)
  expect(after.cursor).toBe(before.cursor)
})

test('an outdated paused run is not offered and points at the next lesson', async ({ page }) => {
  await page.goto('/')
  await seed(page, { ...emptyProgress(), run: pausedRun(1, rulesConcept.revision + 1) })
  await page.goto('/?seed=' + Date.now() + '#today')

  await expect(page.getByText('The curriculum changed a question in your paused activity.')).toBeVisible()
  const hero = page.locator('.home-hero')
  await expect(hero.getByText('NEXT LESSON', { exact: true })).toBeVisible()
  await expect(hero.getByRole('button', { name: 'Start studying' })).toBeVisible()
  await expect(hero.getByRole('button', { name: 'Resume activity' })).toHaveCount(0)
})

test('an unknown activity link opens the Practice directory and canonicalizes', async ({ page }) => {
  await page.goto('/#practice/does-not-exist')
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Practice')
  await expect(page.getByRole('link', { name: 'Story Mode' })).toBeVisible()
  await expect(page).toHaveURL(/#practice$/)
})
