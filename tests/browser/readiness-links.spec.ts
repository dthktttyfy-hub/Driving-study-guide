import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { seedProgress as seed, readStoredRun as storedRun } from './progress-store'
import { emptyProgress } from '../../src/state/model'
import type { Progress } from '../../src/state/model'

const curriculum: {
  sections: { id: string; title: string }[]
  concepts: { id: string; section: string; revision: number }[]
} = JSON.parse(readFileSync('src/curriculum/content.json', 'utf8'))



/** Latest five distinct concepts per section; the first `correctCount` count as right. */
function sectionAttempts(section: string, correctCount: number, at: number) {
  return curriculum.concepts.filter(concept => concept.section === section).slice(0, 5).map((concept, index) => ({
    conceptId: concept.id, revision: concept.revision, kind: 'practice' as const, sessionId: 'seed-' + section,
    mode: 'lesson' as const, selected: index < correctCount ? 0 : 1, correct: index < correctCount, at: at - 1000 * index,
  }))
}

test('each readiness priority opens its expanded chapter with its study actions', async ({ page }) => {
  const now = Date.now()
  const failing = ['safe', 'sharing', 'special']
  const attempts = curriculum.sections.flatMap(section =>
    sectionAttempts(section.id, failing.includes(section.id) ? 2 : 5, now))
  await page.goto('/')
  await seed(page, { ...emptyProgress(), attempts })
  await page.goto('/?seed=' + Date.now() + '#progress')

  const priorities = page.locator('.readiness-priorities-list li')
  await expect(priorities).toHaveCount(3)
  const titles = ['Safe Driving Tips', 'Sharing the Road', 'Special Driving Situations']
  for (const [index, title] of titles.entries()) await expect(priorities.nth(index).locator('a')).toHaveText(title)

  for (const title of titles) {
    await page.goto('/#progress')
    await page.getByRole('link', { name: title, exact: true }).click()
    await expect(page).toHaveURL(/#learn\/chapter\/[a-z-]+$/)
    const chapter = page.locator('details.route-stop.chapter').filter({ hasText: title })
    await expect(chapter).toHaveAttribute('open', '')
    await expect(chapter.getByRole('heading', { level: 2 })).toBeFocused()
    await expect(chapter.getByRole('button', { name: 'Study chapter' })).toBeVisible()
    await page.goBack()
    await expect(page.getByRole('heading', { level: 1, name: 'Progress' })).toBeVisible()
    await expect(page.locator('.readiness-priorities-list li')).toHaveCount(3)
  }
})

test('a chapter URL can be opened directly and leaves a paused run intact', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start studying' }).click()
  await expect(page.locator('.lesson-card')).toBeVisible()
  await page.getByRole('button', { name: 'Save and exit' }).click()
  const before = await storedRun(page)
  expect(before).not.toBeNull()

  await page.goto('/#learn/chapter/rules')
  await expect(page.locator('details.route-stop.chapter').filter({ hasText: 'Rules of the Road' })).toHaveAttribute('open', '')
  expect(await storedRun(page)).toEqual(before)

  await page.goto('/#today')
  await expect(page.locator('.home-hero').getByRole('button', { name: 'Resume activity' })).toBeVisible()
})

test('when every section passes the priority list is absent', async ({ page }) => {
  const now = Date.now()
  const attempts = curriculum.sections.flatMap(section => sectionAttempts(section.id, 5, now))
  await page.goto('/')
  await seed(page, { ...emptyProgress(), attempts })
  await page.goto('/?seed=' + Date.now() + '#progress')

  await expect(page.getByRole('region', { name: 'Practice readiness' })).toBeVisible()
  await expect(page.locator('.readiness-priorities')).toHaveCount(0)
})
