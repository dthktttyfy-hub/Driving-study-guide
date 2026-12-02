import { startGroupCheck } from './lesson-flow'
import { expect, test, type Page } from '@playwright/test'

async function saveLesson(page: Page) {
  await page.goto('/')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await page.getByRole('button', { name: 'Start studying' }).click()
  await startGroupCheck(page)
  await page.getByRole('button', { name: 'Stop completely and yield before proceeding' }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Save and exit' }).click()
}

async function history(page: Page) {
  return page.evaluate(() => new Promise(resolve => {
    const request = indexedDB.open('road-ready-sd', 1)
    request.onsuccess = () => {
      const db = request.result
      const read = db.transaction('progress').objectStore('progress').get('student')
      read.onsuccess = () => { resolve(read.result); db.close() }
    }
  }))
}

async function cachedFiles(page: Page) {
  return page.evaluate(async () => {
    const files: string[] = []
    for (const key of await caches.keys()) {
      if (!key.startsWith('road-ready-sd-')) continue
      const cache = await caches.open(key)
      for (const request of await cache.keys()) files.push(request.url)
    }
    return files.sort()
  })
}

async function evict(page: Page) {
  await page.evaluate(async () => {
    for (const key of await caches.keys()) {
      if (key.startsWith('road-ready-sd-')) await caches.delete(key)
    }
  })
  expect(await cachedFiles(page)).toEqual([])
}

const ready = 'Ready for offline study on this installation.'

test('online launch repairs an evicted cache and preserves the saved lesson offline', async ({ page, context }) => {
  await saveLesson(page)
  await page.getByRole('link', { name: 'Settings', exact: true }).click()
  await expect(page.getByText(ready, { exact: true })).toBeVisible()
  const before = await history(page)
  const assets = await cachedFiles(page)
  expect(assets.length).toBeGreaterThan(4)
  await evict(page)
  await page.reload()
  await expect(page.getByText(ready, { exact: true })).toBeVisible({ timeout: 20000 })
  expect(await cachedFiles(page)).toEqual(assets)
  expect(await history(page)).toEqual(before)
  await context.setOffline(true)
  await page.reload()
  await expect(page.getByText(ready, { exact: true })).toBeVisible({ timeout: 20000 })
  await page.getByRole('link', { name: 'Today', exact: true }).click()
  await page.getByRole('button', { name: 'Resume activity' }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  expect(await history(page)).toEqual(before)
})

test('offline eviction reports missing files and reconnecting repairs them in place', async ({ page, context }) => {
  await saveLesson(page)
  const before = await history(page)
  await page.getByRole('link', { name: 'Settings', exact: true }).click()
  await expect(page.getByText(ready, { exact: true })).toBeVisible()
  const assets = await cachedFiles(page)
  await context.setOffline(true)
  await evict(page)
  await page.getByRole('link', { name: 'Today', exact: true }).click()
  await page.getByRole('link', { name: 'Settings', exact: true }).click()
  await expect(page.getByText('Offline download is incomplete. Connect to download the missing files.', { exact: true })).toBeVisible()
  await expect(page.getByText(ready, { exact: true })).toHaveCount(0)
  expect(await cachedFiles(page)).toEqual([])
  expect(await history(page)).toEqual(before)
  await context.setOffline(false)
  await expect(page.getByText(ready, { exact: true })).toBeVisible({ timeout: 20000 })
  expect(await cachedFiles(page)).toEqual(assets)
  expect(await history(page)).toEqual(before)
  await context.setOffline(true)
  await page.reload()
  await page.getByRole('link', { name: 'Today', exact: true }).click()
  await page.getByRole('button', { name: 'Resume activity' }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
})
