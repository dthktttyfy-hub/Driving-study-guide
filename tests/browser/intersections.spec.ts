import { expect, test, type Page } from '@playwright/test'

test('shows the right-of-way outcome with reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#practice/intersections')
  await page.getByRole('button', { name: 'The car on your right' }).click()
  await expect(page.getByRole('img', { name: /Top-down four-way stop/ })).toHaveAttribute('data-play', 'true')
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Next challenge' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('You want to turn left on steady green. What do you do?')
})

async function reachRoundabout(page: Page) {
  await page.goto('/#practice/intersections')
  await page.getByRole('button', { name: 'The car on your right' }).click()
  await page.getByRole('button', { name: 'Next challenge' }).click()
  await page.getByRole('button', { name: 'Let the oncoming car clear, then turn when safe' }).click()
  await page.getByRole('button', { name: 'Next challenge' }).click()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('When can your car enter the roundabout?')
}

async function circulatingPosition(page: Page) {
  return page.locator('.junction-round').evaluate(car => {
    const svg = car.closest('svg')!
    const matrix = svg.getCTM()!.inverse().multiply((car.parentElement as unknown as SVGGraphicsElement).getCTM()!)
    return { x: matrix.e, y: matrix.f }
  })
}

test('starts roundabout motion when a delayed answer reveals feedback', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await reachRoundabout(page)
  // Exceed the full animation duration before answering: the SVG timeline is old.
  await page.waitForTimeout(2200)
  const start = await circulatingPosition(page)
  await page.getByRole('button', { name: 'After the circulating car passes and there is a safe gap' }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  await page.waitForTimeout(400)
  const intermediate = await circulatingPosition(page)
  expect(intermediate.x).toBeGreaterThan(start.x + 5)
  // The car must still be on its path, short of the final x position.
  expect(intermediate.x).toBeLessThan(240)
  await expect.poll(async () => (await circulatingPosition(page)).x).toBeCloseTo(245, 0)
  await expect(page.locator('.feedback .source')).toBeVisible()
})

test('keeps the roundabout stationary with reduced motion and cited feedback', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await reachRoundabout(page)
  await page.waitForTimeout(2200)
  const start = await circulatingPosition(page)
  await page.getByRole('button', { name: 'After the circulating car passes and there is a safe gap' }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  expect(await circulatingPosition(page)).toEqual(start)
  await page.waitForTimeout(1700)
  expect(await circulatingPosition(page)).toEqual(start)
  await expect(page.locator('animateMotion')).toHaveCount(0)
  await expect(page.locator('.feedback .source')).toBeVisible()
})
