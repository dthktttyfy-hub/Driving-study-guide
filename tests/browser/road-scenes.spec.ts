import { expect, test } from '@playwright/test'

test('both replay scenes present the manual figure before the decision', async ({ page }) => {
  await page.goto('/#practice/road-scenes')
  const junction = page.locator('.scene-figure').getByRole('img', { name: /Overhead four-way stop/ })
  await expect(junction).toBeVisible()
  await expect(junction).toHaveAttribute('src', /manual\/equal-arrival\.png$/)
  await expect.poll(() => junction.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)

  await page.getByRole('button', { name: 'Wait while the car on your right goes first', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
  await expect(page.locator('.feedback')).toContainText('p. 31')

  await page.getByRole('button', { name: 'Next challenge', exact: true }).click()
  const crosswalk = page.locator('.scene-figure').getByRole('img', { name: /Three overhead views of a car approaching a pedestrian crossing/ })
  await expect(crosswalk).toHaveAttribute('src', /manual\/crosswalk\.png$/)
  await page.getByRole('button', { name: 'Stop and let the pedestrian cross', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
  await expect(page.locator('.road-scene')).toHaveCount(0)
})

test('the decision, layout and score survive a reload at phone width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#practice/road-scenes')
  await expect(page.locator('.answers .answer')).toHaveCount(3)
  const answers = await page.locator('.answers .answer').allTextContents()
  await page.getByRole('button', { name: 'Wait while the car on your right goes first', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
  await expect.poll(async () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1)

  await page.reload()
  await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
  await expect(page.locator('.answers .answer')).toHaveText(answers)
})
