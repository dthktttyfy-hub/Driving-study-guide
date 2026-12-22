import { expect, test } from '@playwright/test'

test('hazard figures and the water hotspot all grade their decision', async ({ page }) => {
  await page.goto('/#practice/hazards')

  const crosswalk = page.locator('.scene-figure').getByRole('img', { name: /Three overhead views of a car approaching a pedestrian crossing/ })
  await expect(crosswalk).toBeVisible()
  await expect(crosswalk).toHaveAttribute('src', /manual\/crosswalk\.png$/)
  await expect.poll(() => crosswalk.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  await page.getByRole('button', { name: 'Stop and let the pedestrian cross', exact: true }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  await expect(page.locator('.feedback')).toContainText('South Dakota Driver’s License Manual, pp. 31,37,61')

  await page.getByRole('button', { name: 'Next challenge', exact: true }).click()
  await page.getByRole('button', { name: 'Tap Water pooled across your lane', exact: true }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Next challenge', exact: true }).click()
  const bus = page.locator('.scene-figure').getByRole('img', { name: /Two views of a school bus/ })
  await expect(bus).toBeVisible()
  await expect(bus).toHaveAttribute('src', /manual\/school-bus\.png$/)
  await page.getByRole('button', { name: 'After the red lights stop flashing and the stop arm is no longer visible', exact: true }).click()
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
  await expect(page.locator('.feedback')).toContainText('South Dakota Driver’s License Manual, p. 43')
})

test('the note-only bus answer is a retry, not credit', async ({ page }) => {
  await page.goto('/#practice/hazards')
  await page.getByRole('button', { name: 'Stop and let the pedestrian cross', exact: true }).click()
  await page.getByRole('button', { name: 'Next challenge', exact: true }).click()
  await page.getByRole('button', { name: 'Tap Water pooled across your lane', exact: true }).click()
  await page.getByRole('button', { name: 'Next challenge', exact: true }).click()
  await page.getByRole('button', { name: 'As soon as the children step off the bus', exact: true }).click()
  await expect(page.getByText('Incorrect', { exact: true })).toBeVisible()
  await expect(page.locator('.feedback')).toContainText('stop arm is no longer visible')
})
