import { expect, test, type Page } from '@playwright/test'

/** Record every Content-Security-Policy violation for the whole walk. */
async function watchViolations(page: Page) {
  await page.addInitScript(() => {
    const violations: string[] = []
    Object.defineProperty(window, '__cspViolations', { configurable: true, value: violations })
    document.addEventListener('securitypolicyviolation', event => {
      violations.push(event.violatedDirective + ' ' + event.blockedURI)
    })
  })
}

const violationsOf = (page: Page) => page.evaluate(() => (window as unknown as { __cspViolations?: string[] }).__cspViolations ?? [])

test('the hosted policy is served and never blocks a learner walk-through', async ({ page }) => {
  const response = await page.request.get('/')
  const policy = response.headers()['content-security-policy'] ?? ''
  expect(policy).toContain("frame-ancestors 'none'")
  expect(policy).toContain("script-src 'self'")
  expect(response.headers()['permissions-policy'] ?? '').toContain('camera=()')
  expect(response.headers()['x-frame-options']).toBe('DENY')
  expect(response.headers()['cross-origin-opener-policy']).toBe('same-origin')

  await page.addInitScript(() => { Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => false }) })
  await watchViolations(page)

  // Today and Learn.
  await page.goto('/#today')
  await expect(page.getByRole('button', { name: 'Start studying' })).toBeVisible()
  expect(await violationsOf(page)).toEqual([])
  await page.getByRole('link', { name: 'Learn', exact: true }).click()
  await expect(page.locator('details.route-stop.chapter').first()).toBeVisible()
  expect(await violationsOf(page)).toEqual([])

  // A lesson with its manual figures and audio cue.
  await page.getByRole('link', { name: 'Today', exact: true }).click()
  await page.getByRole('button', { name: 'Start studying' }).click()
  await expect(page.locator('.lesson-card')).toBeVisible()
  await page.getByRole('button', { name: 'Save and exit' }).click()

  // Every practice activity.
  for (const route of ['#practice/hazards', '#practice/intersections', '#practice/road-scenes', '#practice/signs', '#practice/cards', '#practice/quiz', '#practice/story']) {
    await page.goto('/' + route)
    await expect(page.locator('main').first()).toBeVisible()
    expect(await violationsOf(page), 'no violations on ' + route).toEqual([])
  }

  // Start and leave a practice exam. The saved lesson is replaced, so accept the confirmation.
  await page.goto('/#test')
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Start full practice exam' }).click()
  await expect(page.getByText(/· QUESTION 1/)).toBeVisible()
  await page.getByRole('button', { name: 'Save and exit' }).click()

  // Progress, the manual reader with its PDF links, and a backup export.
  await page.goto('/#progress')
  await expect(page.getByRole('region', { name: 'Practice readiness' })).toBeVisible()
  await page.goto('/#learn/manual')
  await expect(page.getByRole('link', { name: 'Open the PDF' })).toBeVisible()
  const downloading = page.waitForEvent('download')
  await page.getByRole('link', { name: 'Download the PDF' }).click()
  await downloading
  expect(await violationsOf(page)).toEqual([])

  await page.goto('/#settings')
  const backup = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Back Up Progress' }).click()
  await backup
  expect(await violationsOf(page)).toEqual([])
})
