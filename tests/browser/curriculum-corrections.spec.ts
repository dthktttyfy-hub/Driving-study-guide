import { expect, test } from '@playwright/test'
import type { Page } from '@playwright/test'
import { emptyProgress, levelPolicy } from '../../src/state/model'
import type { Progress } from '../../src/state/model'
import { readStoredRun, seedProgress } from './progress-store'

// v0.14.1 (#14): saved progress and corrected wording, as a learner sees them.
// Revision 1 `occupant-motion` and revision 2 `sight-distance` are the 0.14.0 questions whose keyed meaning changed.

const day = 86_400_000
const answered = (conceptId: string, revision: number, ago = 4 * day, correct = true) => ({
  conceptId, revision, kind: 'practice' as const, sessionId: 'seed-' + conceptId + '-' + revision,
  mode: 'quiz' as const, selected: correct ? 0 : 1, correct, at: Date.now() - ago,
})

async function openToday(page: Page, progress: Progress) {
  await page.goto('/')
  await seedProgress(page, progress)
  await page.goto('/?seed=' + Date.now() + '#today')
}

test('answers saved under the old revisions do not schedule reviews, and other due reviews still do', async ({ page }) => {
  await openToday(page, { ...emptyProgress(), attempts: [answered('occupant-motion', 1), answered('sight-distance', 2), answered('rural-parking', 2)] })
  await page.getByRole('button', { name: 'Review due', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('How far away must a vehicle parked on a rural highway be visible?')
  await expect.poll(async () => ((await readStoredRun(page)) as { items: { conceptId: string }[] } | null)?.items.map(item => item.conceptId)).toEqual(['rural-parking'])
})

test('the revised air bag question is reviewed with its corrected wording and still scores the safety belt', async ({ page }) => {
  await openToday(page, { ...emptyProgress(), attempts: [answered('occupant-motion', 2)] })
  await page.getByRole('button', { name: 'Review due', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Air bags are supplemental restraints. What should everyone in the vehicle use?')
  await page.getByRole('button', { name: 'A safety belt', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
  await expect(page.locator('.feedback')).toContainText('p. 26')
})

test('the revised four-second question no longer offers the defensible distance-you-can-see option', async ({ page }) => {
  await openToday(page, { ...emptyProgress(), attempts: [answered('sight-distance', 3)] })
  await page.getByRole('button', { name: 'Review due', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('The diagram marks a four-second interval. What does it measure?')
  await expect(page.getByRole('button', { name: 'The space beside the car in the next lane', exact: true })).toBeVisible()
  await expect(page.getByRole('button', { name: 'The space the driver can see ahead', exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'The following distance to the car ahead', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
})

test('a paused activity holding a revised question is replaced, and the rest of the saved progress is kept', async ({ page }) => {
  const staleRun = {
    id: 'stale-0140', title: 'Before You Drive', mode: 'lesson' as const, cursor: 0,
    items: [{ conceptId: 'occupant-motion', revision: 1, kind: 'practice' as const, phase: 'teach' as const }],
    answers: [null],
  }
  const attempts = [answered('rural-parking', 2), answered('steering', 1, 5 * day)]
  await openToday(page, { ...emptyProgress(), attempts, run: staleRun })
  await expect(page.getByText('The curriculum changed a question in your paused activity.', { exact: false })).toBeVisible()
  await expect(page.getByRole('button', { name: 'Resume activity', exact: true })).toHaveCount(0)
  // The unrelated saved answers still schedule their review.
  await expect(page.getByRole('button', { name: 'Review due', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Review due', exact: true }).click()
  await expect.poll(async () => {
    const run = (await readStoredRun(page)) as { items: { conceptId: string }[] } | null
    return run?.items.map(item => item.conceptId).sort()
  }).toEqual(['rural-parking', 'steering'])
})

test('a completed exam keeps its score; its question detail is withheld only for the revised question', async ({ page }) => {
  const id = 'saved-0140-exam'
  const at = Date.now() - 1000
  await page.goto('/')
  await seedProgress(page, {
    ...emptyProgress(),
    attempts: [
      { conceptId: 'occupant-motion', revision: 1, kind: 'practice' as const, sessionId: id, mode: 'exam' as const, selected: 0, correct: true, at },
      { conceptId: 'seat-position', revision: 1, kind: 'practice' as const, sessionId: id, mode: 'exam' as const, selected: 0, correct: true, at },
    ],
    completed: [{ id, mode: 'exam' as const, at, score: 2, total: 2, scope: 'section' as const, section: 'before', levelPolicy, sections: { before: { correct: 2, total: 2 } } }],
  })
  await page.goto('/?seed=' + Date.now() + '#test')
  await expect(page.locator('.exam-attempts')).toContainText('2 / 2')
  await page.locator('.exam-attempts summary').first().click()
  const questions = page.locator('.exam-questions > li')
  await expect(questions).toHaveCount(2)
  await expect(page.locator('.exam-questions')).toContainText('This question has since been revised, so its historical detail is not shown.')
  await expect(page.locator('.exam-questions')).toContainText('Which seating posture lets the driver use the pedals and keep good control?')
  await expect(page.locator('.exam-questions').getByText('This question has since been revised')).toHaveCount(1)
})
