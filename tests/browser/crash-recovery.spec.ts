import { expect, test, type Page } from '@playwright/test'
import { readFile } from 'node:fs/promises'

async function seedRaw(page: Page, record: unknown) {
  await page.evaluate(async value => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('road-ready-sd', 1)
      request.onupgradeneeded = () => { if (!request.result.objectStoreNames.contains('progress')) request.result.createObjectStore('progress') }
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(new Error(String(request.error)))
    })
    await new Promise<void>((resolve, reject) => {
      const transaction = database.transaction('progress', 'readwrite')
      transaction.objectStore('progress').put(value, 'student')
      transaction.oncomplete = () => resolve()
      transaction.onerror = () => reject(new Error(String(transaction.error)))
    })
    database.close()
  }, record)
}

async function readRaw(page: Page) {
  return page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('road-ready-sd', 1)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(new Error(String(request.error)))
    })
    return await new Promise(resolve => {
      const transaction = database.transaction('progress', 'readonly')
      const get = transaction.objectStore('progress').get('student')
      get.onsuccess = () => { database.close(); resolve(get.result) }
    })
  })
}

test('a damaged stored record is reported and never overwritten', async ({ page }) => {
  await page.goto('/')
  const damaged = { schema: 1, attempts: 'oops', completed: [], run: null }
  await seedRaw(page, damaged)
  await page.goto('/?seed=' + Date.now() + '#today')
  const notice = page.getByText('Saved progress looks damaged. Download it from Settings before making changes.')
  await expect(notice).toBeVisible()

  for (const route of ['Learn', 'Practice', 'Test', 'Progress', 'Today']) {
    await page.getByRole('link', { name: route, exact: true }).click()
    await expect(notice).toBeVisible()
  }
  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()

  await page.getByRole('link', { name: 'Today', exact: true }).click()
  await page.getByRole('button', { name: 'Start studying' }).click()
  await expect(page.locator('.lesson-card')).toHaveCount(0)
  await expect(page).toHaveURL(/#today$/)
  expect(await readRaw(page)).toEqual(damaged)
})

test('a screen crash keeps the header and bottom navigation usable', async ({ page }) => {
  await page.goto('/')
  // A real white-screen seed on main: the row passes the cheap guard and breaks
  // every render that reviews stored answers.
  await seedRaw(page, { schema: 1, attempts: [null], completed: [], run: null })
  await page.goto('/?seed=' + Date.now() + '#progress')
  await expect(page.getByRole('heading', { name: "This screen couldn't load" })).toBeVisible()
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()

  // Back to Today returns to the Today route; the same broken row also sits
  // behind Today's review data, so the app shows the recoverable fallback
  // there instead of a blank page.
  await page.getByRole('button', { name: 'Back to Today' }).click()
  await expect(page).toHaveURL(/#today$/)
  await expect(page.getByRole('navigation', { name: 'Main' })).toBeVisible()
  await expect(page.locator('h1').first()).toBeVisible()

  await page.getByRole('link', { name: 'Settings' }).click()
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible()
})

test('an open tab preserves a record damaged after it loaded and can rescue the raw value', async ({ page }) => {
  await page.goto('/#settings')
  await page.getByLabel('First name').fill('Jordan')
  await seedRaw(page, null)
  await page.getByRole('button', { name: 'Save profile' }).click()
  const backupPanel = page.getByRole('region', { name: 'Back up progress' })
  await expect(backupPanel.getByRole('alert')).toContainText('Saved progress looks damaged.')
  expect(await readRaw(page)).toBeNull()

  const downloading = page.waitForEvent('download')
  await backupPanel.getByRole('button', { name: 'Download damaged progress' }).click()
  const file = await downloading
  const container = JSON.parse(await readFile(await file.path(), 'utf8')) as { progress: unknown }
  expect(container.progress).toBeNull()
})

test('a root-level crash offers a rescue download of the raw record', async ({ page }) => {
  await page.goto('/')
  // Another real white-screen seed on main: a null completion breaks the app frame itself.
  const raw = { schema: 1, attempts: [], completed: [null], run: null }
  await seedRaw(page, raw)
  await page.goto('/?seed=' + Date.now() + '#today')
  await expect(page.getByRole('heading', { name: 'Something went wrong' })).toBeVisible()
  await expect(page.getByText('Your saved progress has not been deleted.')).toBeVisible()

  const downloading = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Download my progress' }).click()
  const file = await downloading
  const container = JSON.parse(await readFile(await file.path(), 'utf8')) as { progress: unknown }
  expect(container.progress).toEqual(raw)
})
