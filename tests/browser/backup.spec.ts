import { startGroupCheck } from './lesson-flow'
import { expect, test, type Page } from '@playwright/test'
import type { Progress } from '../../src/state/model'

type StoredProgress = { profile?: { firstName: string }; attempts: unknown[]; rev?: number }

async function storedProgress(page: Page) {
  return page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('road-ready-sd', 1)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(new Error(request.error?.message ?? 'IndexedDB open failed'))
    })
    try {
      return await new Promise<StoredProgress>((resolve, reject) => {
        const request = database.transaction('progress').objectStore('progress').get('student')
        request.onsuccess = () => resolve(request.result as StoredProgress)
        request.onerror = () => reject(new Error(request.error?.message ?? 'IndexedDB read failed'))
      })
    } finally { database.close() }
  })
}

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
    return JSON.parse(await import('node:fs/promises').then(fs => fs.readFile(path, 'utf8'))) as { progress: Progress }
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

test('refuses a restore when another tab changes progress after the file is chosen', async ({ page, context }) => {
  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => false }) })
  await page.goto('/')
  await page.getByRole('button', { name: 'Start studying' }).click()
  await startGroupCheck(page)
  await page.getByRole('button', { name: 'Stop completely and yield before proceeding' }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  await page.getByRole('link', { name: 'Settings' }).click()
  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Back Up Progress' }).click()
  const path = await (await downloading).path()
  const buffer = await import('node:fs/promises').then(fs => fs.readFile(path))

  // Tab A chooses the backup and captures the revision it confirmed.
  await page.getByLabel('Choose a backup file').setInputFiles({ name: 'progress.json', mimeType: 'application/json', buffer })
  await expect(page.getByRole('button', { name: 'Replace progress with backup' })).toBeVisible()

  const other = await context.newPage()
  try {
    // Tab B writes progress after A inspected the file but before A confirms.
    await other.goto('/#settings')
    await other.getByLabel('First name').fill('Jordan')
    await other.getByRole('button', { name: 'Save profile' }).click()
    await expect(other.getByText('Profile saved.')).toBeVisible()
    const newer = await storedProgress(other)
    expect(newer.profile?.firstName).toBe('Jordan')

    await page.getByRole('button', { name: 'Replace progress with backup' }).click()
    await expect(page.getByRole('alert').filter({ hasText: 'progress changed' })).toBeVisible()
    await expect(page.getByRole('button', { name: /Replace progress with backup|Restore saved progress/ })).toHaveCount(0)

    // The refused restore must not have rolled back tab B's write.
    expect(await storedProgress(page)).toEqual(newer)
    expect(await storedProgress(other)).toEqual(newer)
  } finally { await other.close() }
})
