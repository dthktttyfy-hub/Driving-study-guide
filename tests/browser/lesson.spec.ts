import { startGroupCheck } from './lesson-flow'
import { expect, test } from '@playwright/test'
import { encodeBackup } from '../../src/state/backup'
import { emptyProgress } from '../../src/state/model'

test('learn a concept, see manual feedback, and resume', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Start studying' }).click()
  await startGroupCheck(page)
  await page.getByRole('button', { name: 'Stop completely and yield before proceeding' }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  await expect(page.getByText('South Dakota Driver’s License Manual, p. 35')).toBeVisible()
  await page.getByText('Read the manual passage', { exact: true }).click()
  await expect(page.getByRole('link', { name: 'Stop Sign · p. 35' })).toHaveAttribute('href', /sd\.gov.*#page=35$/)
  await expect(page.locator('.manual-source blockquote')).toContainText('You must stop behind the stop line or crosswalk')
  await page.getByRole('button', { name: 'Save and exit' }).click()
  await page.reload()
  await page.getByRole('button', { name: 'Resume activity' }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Continue' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('What does a red-and-white downward-pointing triangular sign require?')
})

test('the white lane markings figure describes the diagram before recall feedback', async ({ page }) => {
  const progress = {
    ...emptyProgress(),
    run: {
      id: 'white-line-recall',
      mode: 'review' as const,
      title: 'Review due',
      cursor: 0,
      items: [{ conceptId: 'white-lines', revision: 1, kind: 'recall' as const }],
      answers: [null],
    },
  }
  await page.goto('/#settings')
  await page.getByLabel('Choose a backup file').setInputFiles({
    name: 'recall.json',
    mimeType: 'application/json',
    buffer: Buffer.from(encodeBackup(progress, 3)),
  })
  await page.getByRole('button', { name: 'Restore saved progress' }).click()
  await expect(page.getByText('Progress restored from the saved backup.')).toBeVisible()
  await page.getByRole('link', { name: 'Today', exact: true }).click()
  await page.getByRole('button', { name: 'Resume activity' }).click()

  await expect(page.getByRole('heading', { name: /broken white line/ })).toBeVisible()
  await expect(page.getByRole('img', { name: 'One white arrow points up in each lane, with a broken white line between the lanes.', exact: true })).toBeVisible()
  await expect(page.getByText('Read the manual passage', { exact: true })).toHaveCount(0)
  await page.getByRole('button', { name: 'The lanes carry traffic in the same direction' }).click()
  await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
})
