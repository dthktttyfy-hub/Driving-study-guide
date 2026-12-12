import { expect, test } from '@playwright/test'

const stopChoice = 'The car on your right'

test('the four-way stop figure is the first presentation and returns with the review', async ({ page }) => {
  await page.goto('/#practice/intersections')
  const figure = page.locator('.scene-figure').getByRole('img', { name: /Overhead four-way stop/ })
  await expect(figure).toBeVisible()
  await expect(figure).toHaveAttribute('src', /manual\/equal-arrival\.png$/)
  await expect.poll(() => figure.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)

  await page.getByRole('button', { name: stopChoice, exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
  await expect(figure).toBeVisible()
  await expect(page.locator('.feedback')).toContainText('South Dakota Driver’s License Manual, p. 31')
})

test('the roundabout figure shows the entry decision and the unlabeled manual crop', async ({ page }) => {
  await page.goto('/#practice/intersections')
  await page.getByRole('button', { name: stopChoice, exact: true }).click()
  await page.getByRole('button', { name: 'Next challenge', exact: true }).click()
  await page.getByRole('button', { name: 'Let the oncoming car clear, then turn when safe', exact: true }).click()
  await page.getByRole('button', { name: 'Next challenge', exact: true }).click()

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('A car is already circulating as you wait at the roundabout entry. When may your car enter?')
  const figure = page.locator('.scene-figure').getByRole('img', { name: /Overhead view of a roundabout with yield markings/ })
  await expect(figure).toBeVisible()
  await expect(figure).toHaveAttribute('src', /manual\/roundabout-entry\.jpg$/)
  await expect.poll(() => figure.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)

  await page.getByRole('button', { name: 'After the circulating car passes and there is a safe gap', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
  await expect(page.locator('.feedback')).toContainText('South Dakota Driver’s License Manual, pp. 39-40')
})

test('the turn-left scene keeps its app-drawn simulation with no manual figure', async ({ page }) => {
  await page.goto('/#practice/intersections')
  await page.getByRole('button', { name: stopChoice, exact: true }).click()
  await page.getByRole('button', { name: 'Next challenge', exact: true }).click()

  await expect(page.getByRole('heading', { level: 1 })).toHaveText('You want to turn left on steady green. What do you do?')
  await expect(page.locator('.scene-figure')).toHaveCount(0)
  await expect(page.getByRole('img', { name: /left turn/ })).toBeVisible()
})

test('the cited scenes keep their figures offline on a phone-width reload', async ({ page, context }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await page.goto('/#practice/intersections')
  const figure = page.locator('.scene-figure img').first()
  await expect.poll(() => figure.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)

  await context.setOffline(true)
  await page.reload()
  const offline = page.locator('.scene-figure img').first()
  await expect.poll(() => offline.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  await expect.poll(async () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1)
  await context.setOffline(false)
})

test('reduced motion leaves the manual figure still and the walkthrough as steps', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#practice/intersections')
  const figure = page.locator('.scene-figure img').first()
  await expect(figure).toBeVisible()
  await page.getByRole('button', { name: stopChoice, exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Correct!', exact: true })).toBeVisible()
  await expect(figure).toBeVisible()

  // The supplemental walkthrough offers still steps and the same captions.
  const demo = page.locator('[data-demo="crossroads"]')
  await expect(demo).toBeVisible()
  await expect(demo.locator('.demo-stepcount')).toHaveText('Step 1 of 6')
  await expect(page.getByRole('button', { name: 'Play the demonstration', exact: true })).toHaveCount(0)
  await demo.getByRole('button', { name: 'Next step', exact: true }).click()
  await expect(demo.locator('.demo-stepcount')).toHaveText('Step 2 of 6')
  await expect(demo.locator('[data-role="learner"]')).toHaveAttribute('data-y', '277.0')
})
