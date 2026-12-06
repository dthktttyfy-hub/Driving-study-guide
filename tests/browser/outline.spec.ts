import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { readFileSync } from 'node:fs'
import { seedProgress as seed } from './progress-store'
import { emptyProgress } from '../../src/state/model'
import type { Progress } from '../../src/state/model'

const curriculum: { concepts: { id: string; section: string; revision: number }[] } = JSON.parse(readFileSync('src/curriculum/content.json', 'utf8'))


const chapters = (page: Page) => page.locator('details.route-stop.chapter')
const conceptsIn = (section: string) => curriculum.concepts.filter(concept => concept.section === section)

test('Learn shows ten compact chapter summaries in printed order with the manual entries in the header', async ({ page }) => {
  await page.goto('/#learn')
  const list = chapters(page)
  await expect(list).toHaveCount(10)
  for (const chapter of await list.all()) await expect(chapter).not.toHaveAttribute('open', '')

  await expect(list.nth(0).getByRole('heading', { level: 2 })).toHaveText('The Driver’s License')
  await expect(list.nth(9).getByRole('heading', { level: 2 })).toHaveText('Special Driving Situations')
  await expect(list.nth(0)).toContainText('pp. 5–17')
  await expect(list.nth(9)).toContainText('pp. 66–67')
  await expect(list.nth(0)).toContainText(new RegExp('0 / ' + conceptsIn('license').length + ' answered correctly'))

  await expect(page.getByRole('link', { name: 'Read the full manual' })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Test Your Knowledge review' })).toBeVisible()
  await expect(page.getByRole('heading', { level: 3, name: 'Changing Lanes', exact: true })).toHaveCount(0)

  const overflow = await page.evaluate(() => document.scrollingElement!.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(1)
})

test('one tap opens a chapter and exposes its study actions, and the URL becomes the chapter link', async ({ page }) => {
  await page.goto('/#learn')
  const first = chapters(page).nth(0)
  await first.locator('summary').click()

  await expect(first).toHaveAttribute('open', '')
  await expect(page).toHaveURL(/#learn\/chapter\/license$/)
  await expect(first.getByRole('button', { name: 'Study chapter' })).toBeVisible()
  await expect(first.getByRole('heading', { level: 3, name: 'About this Manual', exact: true })).toBeVisible()
  await expect(first.getByRole('link', { name: 'Read p. 5' })).toBeVisible()
  await expect(first.getByRole('heading', { level: 2 })).toBeFocused()
})

test('the last chapter opens by keyboard and a direct chapter link expands and focuses it', async ({ page }) => {
  await page.goto('/#learn')
  const last = chapters(page).nth(9)
  await last.locator('summary').focus()
  await page.keyboard.press('Enter')
  await expect(last).toHaveAttribute('open', '')
  await expect(last.getByRole('heading', { level: 2 })).toBeFocused()
  await expect(last.getByRole('button', { name: 'Study chapter' })).toBeVisible()

  await page.goto('/#learn/chapter/general')
  const general = chapters(page).filter({ hasText: 'General Driving' })
  await expect(general).toHaveAttribute('open', '')
  await expect(general.getByRole('heading', { level: 2 })).toBeFocused()
  await expect(general.getByRole('heading', { level: 3, name: 'Changing Lanes', exact: true })).toBeVisible()
  await expect(last).not.toHaveAttribute('open', '')

  await page.goBack()
  await expect(last).toHaveAttribute('open', '')
  await expect(last.getByRole('heading', { level: 2 })).toBeFocused()
  await expect(general).not.toHaveAttribute('open', '')
})

test('a reference-only row opens the manual and Back restores the open chapter', async ({ page }) => {
  await page.goto('/#learn/chapter/license')
  const about = page.locator('li.subsection-row.reference').filter({ has: page.getByRole('heading', { level: 3, name: 'About this Manual', exact: true }) })
  await about.getByRole('link', { name: 'Read p. 5' }).click()

  await expect(page.getByRole('heading', { level: 1, name: 'Read the full manual' })).toBeVisible()
  await expect(page.getByText(/manual page 5 of 73/)).toBeVisible()

  await page.goBack()
  await expect(page.getByRole('heading', { level: 1, name: 'Learn' })).toBeVisible()
  await expect(chapters(page).nth(0)).toHaveAttribute('open', '')
  await expect(page.getByRole('heading', { level: 3, name: 'About this Manual', exact: true })).toBeVisible()
})

test('returning from a subsection lesson restores the open chapter and its actions', async ({ page }) => {
  await page.goto('/#learn/chapter/general')
  const changingLanes = page.locator('li.subsection-row').filter({ has: page.getByRole('heading', { level: 3, name: 'Changing Lanes', exact: true }) })
  await changingLanes.getByRole('button', { name: 'Study', exact: true }).click()
  await expect(page.getByText('General Driving · Changing Lanes')).toBeVisible()

  await page.getByRole('button', { name: 'Save and exit' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Learn' })).toBeVisible()
  const general = chapters(page).filter({ hasText: 'General Driving' })
  await expect(general).toHaveAttribute('open', '')
  await expect(changingLanes.getByRole('button', { name: 'Study', exact: true })).toBeVisible()
})

test('chapter summaries show a partially studied profile’s progress', async ({ page }) => {
  const now = Date.now()
  const rules = conceptsIn('rules').slice(0, 3).map((concept, index) => ({
    conceptId: concept.id, revision: concept.revision, kind: 'practice' as const, sessionId: 'seed-' + index,
    mode: 'lesson' as const, selected: 0, correct: true, at: now - 1000 * (index + 1),
  }))
  await page.goto('/')
  await seed(page, { ...emptyProgress(), attempts: rules })
  // Boot with a full document load at Learn so the seed is always read first.
  await page.goto('/?seed=' + Date.now() + '#learn')

  const rulesChapter = chapters(page).filter({ hasText: 'Rules of the Road' })
  await expect(rulesChapter).toContainText(new RegExp('3 / ' + conceptsIn('rules').length + ' answered correctly'))
  await expect(chapters(page).filter({ hasText: 'The Driver’s License' })).toContainText(new RegExp('0 / ' + conceptsIn('license').length + ' answered correctly'))
  await rulesChapter.locator('summary').click()
  await expect(rulesChapter.getByRole('button', { name: 'Study chapter' })).toBeVisible()
})

test('the manual review on page 68 is reachable from the outline header and marks answers', async ({ page }) => {
  await page.goto('/#learn')
  await page.getByRole('link', { name: 'Test Your Knowledge review' }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Test Your Knowledge' })).toBeVisible()
  await expect(page.getByText('0 of 10 answered')).toBeVisible()

  const first = page.locator('li.review-question').first()
  await expect(first.getByRole('heading', { level: 2 })).toHaveText('Alcohol and other impairing drugs:')
  await first.getByRole('button', { name: /reduce your judgment/ }).click()
  await expect(first.getByText('Correct.')).toBeVisible()
  await expect(page.getByText('1 of 10 answered')).toBeVisible()

  const fourth = page.locator('li.review-question').nth(3)
  const signOptions = fourth.getByRole('button')
  await expect(fourth.getByRole('img')).toHaveCount(3)
  for (const img of await fourth.getByRole('img').all()) {
    await expect.poll(() => img.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  }
  await signOptions.first().click()
  await expect(fourth.getByText('Correct.')).toBeVisible()

  const fifth = page.locator('li.review-question').nth(4)
  await expect(fifth.getByRole('img', { name: /black chevron/ })).toBeVisible()
  await fifth.getByRole('button', { name: 'sharp curve ahead.' }).click()
  await expect(fifth.getByText('Correct.')).toBeVisible()
  await expect(page.getByText('3 of 10 answered')).toBeVisible()

  // The sixth question is answered with the manual's printed key, c (White).
  const sixth = page.locator('li.review-question').nth(5)
  await sixth.getByRole('button', { name: 'White.', exact: true }).click()
  await expect(sixth.getByText('Correct.')).toBeVisible()
  await page.getByText('Show the printed answer key').click()
  await expect(page.getByText('1. a; 2. c; 3. b; 4. a; 5. c; 6. c; 7. a; 8. a; 9. a; 10. c')).toBeVisible()
})
