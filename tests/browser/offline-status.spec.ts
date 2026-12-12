import { expect, test } from '@playwright/test'

const update = 'An update is ready.'

test('a first install is never offered as an update', async ({ page }) => {
  // Hold the registration in the state every first visit passes through: the new
  // worker is installed and waiting, and there is no older worker to replace (#147).
  await page.addInitScript(() => {
    const registration = ServiceWorkerRegistration.prototype
    const own = (name: string) => Object.getOwnPropertyDescriptor(registration, name)!
    const [active, waiting, installing] = [own('active'), own('waiting'), own('installing')]
    const read = (property: PropertyDescriptor, from: ServiceWorkerRegistration) => Reflect.apply((property as { get: () => ServiceWorker | null }).get, from, [])
    Object.defineProperty(registration, 'active', { configurable: true, get: () => null })
    Object.defineProperty(registration, 'waiting', { configurable: true, get(this: ServiceWorkerRegistration) { return read(waiting, this) ?? read(installing, this) ?? read(active, this) } })
  })
  await page.goto('/#settings')
  await expect(page.getByText('Ready for offline study on this installation.', { exact: true })).toBeVisible({ timeout: 20_000 })
  await expect(page.getByText(update)).toHaveCount(0)
})

test('the update notice leaves the last control on the page reachable', async ({ page }) => {
  // Present the running worker as a waiting update so the notice stays up.
  await page.addInitScript(() => {
    Object.defineProperty(ServiceWorkerRegistration.prototype, 'waiting', { configurable: true, get(this: ServiceWorkerRegistration) { return this.active } })
  })
  for (const width of [page.viewportSize()!.width, 320]) {
    await page.setViewportSize({ width, height: 568 })
    await page.goto('/?width=' + width + '#today')
    const notice = page.locator('.notice', { hasText: update })
    await expect(notice).toBeVisible({ timeout: 20_000 })
    const last = page.locator('.main').getByRole('link').last()
    await expect(last).toBeVisible()
    await expect.poll(async () => {
      await page.evaluate(() => scrollTo(0, document.documentElement.scrollHeight))
      const [control, cover] = [await last.boundingBox(), await notice.boundingBox()]
      return cover!.y - (control!.y + control!.height)
    }, { message: 'space between the last control and the notice at ' + width + 'px' }).toBeGreaterThanOrEqual(0)
  }
})

test('retrying the offline download says it is checking, then reports the result', async ({ page }) => {
  await page.addInitScript(() => {
    const send = Object.getOwnPropertyDescriptor(ServiceWorker.prototype, 'postMessage')!.value as (...args: unknown[]) => void
    ServiceWorker.prototype.postMessage = function (this: ServiceWorker, message: { type?: string }, transfer: MessagePort[]) {
      if (message.type !== 'VERIFY_OFFLINE_CACHE') { Reflect.apply(send, this, [message, transfer]); return }
      setTimeout(() => transfer[0].postMessage({ ready: false }), 1500)
    } as typeof ServiceWorker.prototype.postMessage
  })
  await page.goto('/#settings')
  const incomplete = page.getByText('Offline download is incomplete. Connect to download the missing files.', { exact: true })
  await expect(incomplete).toBeVisible({ timeout: 20_000 })
  await page.getByRole('button', { name: 'Retry offline download' }).click()
  await expect(page.getByText('Checking and downloading files for offline study.', { exact: true })).toBeVisible()
  await expect(incomplete).toBeVisible({ timeout: 10_000 })
})
