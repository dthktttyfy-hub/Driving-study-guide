import { startGroupCheck } from './lesson-flow'
import { expect, test, type Page } from '@playwright/test'

async function storedProgress(page: Page) {
  return page.evaluate(async () => {
    const database = await new Promise<IDBDatabase>((resolve, reject) => {
      const request = indexedDB.open('road-ready-sd', 1)
      request.onsuccess = () => resolve(request.result)
      request.onerror = () => reject(new Error(request.error?.message ?? 'IndexedDB open failed'))
    })
    try {
      return await new Promise<{ attempts: { sessionId: string }[]; completed: { id: string }[]; run: { id: string; title: string } | null }>((resolve, reject) => {
        const request = database.transaction('progress').objectStore('progress').get('student')
        request.onsuccess = () => resolve(request.result as { attempts: { sessionId: string }[]; completed: { id: string }[]; run: { id: string; title: string } | null })
        request.onerror = () => reject(new Error(request.error?.message ?? 'IndexedDB open failed'))
      })
    } finally { database.close() }
  })
}

// Simulate a broadcast that has not arrived yet. The transaction must still
// reject stale actions using the current IndexedDB value.
async function delayBroadcasts(page: Page) {
  await page.addInitScript(() => {
    // eslint-disable-next-line @typescript-eslint/unbound-method -- the captured method is re-applied with the same receiver below.
    const nativeAdd = BroadcastChannel.prototype.addEventListener
    BroadcastChannel.prototype.addEventListener = function (
      ...args: Parameters<typeof window.addEventListener>
    ) {
      if (args[0] !== 'message') return nativeAdd.apply(this, args)
    }
  })
}

test('a replaced lesson explains the interruption and requires an explicit resume', async ({ page, context }) => {
  await page.goto('/#today')
  await page.getByRole('button', { name: 'Start studying' }).click()
  await startGroupCheck(page)
  await page.getByRole('button', { name: 'Stop completely and yield before proceeding' }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  const lesson = await storedProgress(page)
  const other = await context.newPage()
  await other.goto('/#test')
  other.once('dialog', dialog => dialog.accept())
  await other.getByRole('button', { name: 'Start form B' }).click()
  await expect(other.getByText('PRACTICE FORM B · QUESTION 1')).toBeVisible()
  await expect(page.getByRole('heading', { name: 'Activity changed in another tab' })).toBeVisible()
  await expect(page.getByText('Another tab replaced or removed this activity.', { exact: false })).toBeVisible()
  await expect(page).toHaveURL(/#today$/)
  await expect(page.locator('.session')).toHaveCount(0)
  expect((await storedProgress(page)).attempts).toEqual(lesson.attempts)
  await page.getByRole('button', { name: 'Back to Today' }).click()
  await page.getByRole('button', { name: 'Resume activity' }).click()
  await expect(page.getByText('PRACTICE FORM B · QUESTION 1')).toBeVisible()
})

for (const delayed of [false, true]) {
  test(`a remotely finished lesson cannot show local success${delayed ? ' before its broadcast arrives' : ''}`, async ({ page, context }) => {
    if (delayed) await delayBroadcasts(page)
    await page.goto('/')
    await page.getByRole('button', { name: 'Start studying' }).click()
    await startGroupCheck(page)
    for (let i = 0; i < 4; i++) {
      await page.locator('.answer').first().click()
      if (i < 3) await page.getByRole('button', { name: 'Continue', exact: true }).click()
    }
    const lesson = await storedProgress(page)
    const other = await context.newPage()
    await other.goto('/')
    await other.getByRole('button', { name: 'Resume activity' }).click()
    await other.getByRole('button', { name: 'Finish activity' }).click()
    await expect(other.getByRole('heading', { name: 'Nice work!' })).toBeVisible()
    if (delayed) await page.getByRole('button', { name: 'Finish activity' }).click()
    await expect(page.getByText('This activity was finished in another tab.', { exact: false })).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Nice work!' })).toHaveCount(0)
    const finished = await storedProgress(page)
    expect(finished.completed).toHaveLength(1)
    expect(finished.completed[0].id).toBe(lesson.run!.id)
    expect(finished.attempts).toEqual(lesson.attempts)
  })
}

for (const paused of [false, true]) {
  test(`a stale start cannot replace an unseen activity${paused ? ' after accepting replacement' : ''}`, async ({ page, context }) => {
    await delayBroadcasts(page)
    await page.goto('/')
    if (paused) {
      await page.getByRole('button', { name: 'Start studying' }).click()
      await page.getByRole('button', { name: 'Save and exit' }).click()
    }
    const other = await context.newPage()
    await other.goto('/#test')
    if (paused) other.once('dialog', dialog => dialog.accept())
    await other.getByRole('button', { name: 'Start form B' }).click()
    await expect(other.getByText('PRACTICE FORM B · QUESTION 1')).toBeVisible()
    const current = await storedProgress(other)
    if (paused) page.once('dialog', dialog => dialog.accept())
    await page.getByRole('button', { name: 'Open lesson' }).click()
    await expect(page.getByRole('heading', { name: 'Activity changed in another tab' })).toBeVisible()
    expect(await storedProgress(page)).toEqual(current)
    await expect(page.locator('.session')).toHaveCount(0)
    await page.getByRole('button', { name: 'Back to Today' }).click()
    await page.getByRole('button', { name: 'Resume activity' }).click()
    await expect(page.getByText('PRACTICE FORM B · QUESTION 1')).toBeVisible()
  })
}
