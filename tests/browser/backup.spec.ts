import { startGroupCheck } from './lesson-flow'
import { expect, test } from '@playwright/test'

test('exports and restores a saved lesson into a fresh browser', async ({ page, browser, baseURL }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => false }) })
  await page.goto('/')
  await page.getByRole('button', { name: 'Start studying' }).click()
  await startGroupCheck(page)
  await page.getByRole('button', { name: 'Stop completely and yield before proceeding' }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Settings' }).click()
  const fetching = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Back Up Progress' }).click()
  const file = await fetching
  const path = await file.path()
  const other = await browser.newPage({ baseURL })
  try {
    await other.goto('/#settings')
    await other.getByLabel('Choose a backup file').setInputFiles({ name: 'progress.json', mimeType: 'application/json', buffer: await import('node:fs/promises').then(fs => fs.readFile(path)) })
    await other.getByRole('button', { name: 'Restore saved progress' }).click()
    await expect(other.getByText('Progress restored from the saved backup.')).toBeVisible()
    await other.getByLabel('Choose a backup file').setInputFiles({ name: 'damaged.json', mimeType: 'application/json', buffer: Buffer.from('broken') })
    await expect(other.getByRole('alert')).toContainText('damaged')
    await other.getByRole('link', { name: 'Today', exact: true }).click()
    await other.getByRole('button', { name: 'Resume activity' }).click()
    await expect(other.getByText('Correct!', { exact: true })).toBeVisible()
  } finally { await other.close() }
})

test('rejects unsupported exam scores without changing readiness or saved progress', async ({ page }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => false }) })
  await page.goto('/')
  await page.getByRole('button', { name: 'Start studying' }).click()
  await startGroupCheck(page)
  await page.getByRole('button', { name: 'Stop completely and yield before proceeding' }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()

  async function exportedProgress() {
    await page.getByRole('link', { name: 'Settings' }).click()
    const downloading = page.waitForEvent('download')
    await page.getByRole('button', { name: 'Back Up Progress' }).click()
    const file = await downloading
    const path = await file.path()
    return JSON.parse(await import('node:fs/promises').then(fs => fs.readFile(path, 'utf8')))
  }
  const before = await exportedProgress()
  await page.getByRole('link', { name: 'Progress' }).click()
  const readiness = await page.getByRole('region', { name: 'Practice readiness' }).innerText()
  await expect(page.getByText('0/2 qualifying practice forms')).toBeVisible()
  await expect(page.getByText('10 XP')).toBeVisible()
  await page.getByRole('link', { name: 'Settings' }).click()
  const now = Date.now()
  const damaged = { ...before, progress: { ...before.progress, attempts: [], run: null, completed: [
    { id: 'missing-a', mode: 'exam', form: 'A', total: 25, score: 25, at: now - 86_400_000 },
    { id: 'missing-b', mode: 'exam', form: 'B', total: 25, score: 25, at: now },
  ] } }
  await page.getByLabel('Choose a backup file').setInputFiles({ name: 'inconsistent.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(damaged)) })
  await expect(page.getByRole('alert')).toContainText('inconsistent study history')
  await expect(page.getByRole('alert')).toContainText('current progress has not changed')
  await expect(page.getByRole('button', { name: /Restore saved progress|Replace progress with backup/ })).toHaveCount(0)
  await page.reload()
  await page.getByRole('link', { name: 'Progress' }).click()
  await expect(page.getByRole('region', { name: 'Practice readiness' })).toHaveText(readiness, { useInnerText: true })
  await expect(page.getByText('10 XP')).toBeVisible()
  expect((await exportedProgress()).progress).toEqual(before.progress)
  await page.getByRole('link', { name: 'Today', exact: true }).click()
  await page.getByRole('button', { name: 'Resume activity' }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
})

test('restores an old lesson before its first knowledge check', async ({ page }) => {
  await page.goto('/#settings')
  const run = {
    id: 'v020-lesson',
    mode: 'lesson',
    title: 'Rules of the road',
    items: [{ conceptId: 'stop-sign', revision: 1, kind: 'practice' }],
    cursor: 0,
    answers: [null],
  }
  const backup = {
    format: 'road-ready-sd-progress',
    version: 1,
    savedAt: Date.now(),
    curriculumVersion: 3,
    progress: { schema: 1, attempts: [], completed: [], run },
  }
  await page.getByLabel('Choose a backup file').setInputFiles({
    name: 'v020-progress.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)),
  })
  await page.getByRole('button', { name: 'Restore saved progress' }).click()
  await page.getByRole('link', { name: 'Today', exact: true }).click()
  await page.getByRole('button', { name: 'Resume activity' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('STOP')
  await page.getByRole('button', { name: 'Check what I learned' }).click()
  await page.getByRole('button', { name: 'Stop completely and yield before proceeding' }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
})
