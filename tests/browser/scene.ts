import { expect } from '@playwright/test'
import type { Page } from '@playwright/test'

/**
 * Taps a button that sits below a manual figure, once every figure on the
 * screen has loaded. A figure that lands late moves the buttons down the page
 * (191 px on the four-way stop) and swallows a tap in progress. Reserving the
 * space in the app is tracked in #149.
 */
export async function tapBelowFigure (page: Page, name: string) {
  const button = page.getByRole('button', { name, exact: true })
  await expect(button).toBeVisible()
  await expect.poll(() => page.locator('img.manual-figure').evaluateAll(images =>
    images.length > 0 && images.every(image => (image as HTMLImageElement).naturalWidth > 0))).toBe(true)
  await button.click()
}
