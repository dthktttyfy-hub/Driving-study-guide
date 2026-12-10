import { expect, test } from '@playwright/test'
import { startGroupCheck } from './lesson-flow'
import { seedProgress, seedMeta } from './progress-store'
import { emptyProgress } from '../../src/state/model'

const day = 24 * 60 * 60 * 1000

const seeded = () => ({
  ...emptyProgress(),
  completed: [{ id: 'seed-lesson', mode: 'lesson' as const, at: Date.now() - day, total: 4, score: 4 }],
})

test('a fresh install starts with no backup and records one after sharing', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true })
    Object.defineProperty(navigator, 'share', { configurable: true, value: () => Promise.resolve() })
  })
  await page.goto('/#settings')
  const panel = page.getByRole('region', { name: 'Back up progress' })
  await expect(panel.getByText('No backup yet')).toBeVisible()

  await page.getByRole('link', { name: 'Today', exact: true }).click()
  await page.getByRole('button', { name: 'Start studying' }).click()
  await startGroupCheck(page)
  await page.getByRole('button', { name: 'Stop completely and yield before proceeding' }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()

  await page.getByRole('link', { name: 'Settings' }).click()
  await page.getByRole('button', { name: 'Back Up Progress' }).click()
  const today = await page.evaluate(() => new Date().toLocaleDateString())
  await expect(panel.getByText('Last backup: ' + today)).toBeVisible()
})

test('an unprotected browser reminds the learner and remembers dismissal', async ({ page }) => {
  await page.addInitScript(() => {
    const prototype = Object.getPrototypeOf(navigator.storage) as object
    Object.defineProperty(prototype, 'persisted', { configurable: true, value: () => Promise.resolve(false) })
    Object.defineProperty(prototype, 'persist', { configurable: true, value: () => Promise.resolve(false) })
  })
  await page.goto('/')
  await seedProgress(page, seeded())
  await seedMeta(page, { lastBackupAt: Date.now() - 20 * day })
  await page.goto('/?seed=' + Date.now() + '#today')
  await expect(page.getByRole('link', { name: 'Back up your progress' })).toBeVisible()

  await page.getByRole('button', { name: 'Dismiss' }).click()
  await expect(page.getByRole('link', { name: 'Back up your progress' })).toHaveCount(0)
  await page.reload()
  await expect(page.getByRole('link', { name: 'Back up your progress' })).toHaveCount(0)
})

test('protected storage suppresses the reminder', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(Object.getPrototypeOf(navigator.storage), 'persisted', { configurable: true, value: () => Promise.resolve(true) })
  })
  await page.goto('/#settings')
  await seedProgress(page, seeded())
  await seedMeta(page, { lastBackupAt: Date.now() - 20 * day })
  await page.getByLabel('First name').fill('Jordan')
  await page.getByRole('button', { name: 'Save profile' }).click()
  await expect(page.getByText('Profile saved.')).toBeVisible()
  await page.getByRole('link', { name: 'Today', exact: true }).click()
  await expect(page.getByRole('link', { name: 'Back up your progress' })).toHaveCount(0)
})
