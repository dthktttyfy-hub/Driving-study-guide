import { expect, test } from '@playwright/test'
import type { Locator } from '@playwright/test'

function transformAngle(locator: Locator) {
  return locator.evaluate(node => {
    const transform = getComputedStyle(node).transform
    if (transform === 'none') return 0
    const matrix = new DOMMatrixReadOnly(transform)
    return Math.round(Math.abs(Math.atan2(matrix.m13, matrix.m11) * 180 / Math.PI))
  })
}

test('keeps the answer inert until a learner reveal and focuses the cited answer', async ({ page, browserName }) => {
  await page.goto('/#practice/cards')
  await page.getByRole('button', { name: 'Review flashcards', exact: true }).click()
  const card = page.locator('.recall-card')
  const back = card.locator('.recall-back')
  await expect(card).toHaveAttribute('data-flipped', 'false')
  await expect(card).toHaveAttribute('data-motion', 'instant')
  await expect(back).toHaveAttribute('inert', '')
  await expect(back).toHaveAttribute('aria-hidden', 'true')

  const tab = process.platform === 'darwin' && browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
  await page.getByRole('button', { name: 'Back', exact: true }).focus()
  await page.keyboard.press(tab)
  await page.keyboard.press(tab)
  await expect(page.getByRole('button', { name: 'Reveal answer', exact: true })).toBeFocused()

  await page.getByRole('button', { name: 'Reveal answer', exact: true }).click()
  const front = card.locator('.recall-front')
  await expect.poll(() => front.evaluate(node => node.getAnimations().some(animation => animation.playState === 'running'))).toBe(true)
  await expect(card).toHaveAttribute('data-flipped', 'true')
  await expect(card).toHaveAttribute('data-motion', 'full')
  await expect.poll(() => transformAngle(front)).toBe(180)
  await expect.poll(() => transformAngle(back)).toBe(0)
  expect(await back.evaluate(node => node.hasAttribute('inert'))).toBe(false)
  expect(await back.evaluate(node => node.hasAttribute('aria-hidden'))).toBe(false)
  await expect(back).toBeFocused()
  await expect(back).toHaveAccessibleName('Answer')
  await expect(back.getByText('At least four seconds', { exact: true })).toBeVisible()
  await expect(back.getByText('South Dakota Driver’s License Manual, p. 51')).toBeVisible()
  await back.getByText('Read the manual passage', { exact: true }).click()
  await expect(back.getByRole('link', { name: /Providing an Adequate Following Distance/ })).toBeVisible()
})

test('reduced motion reveals the answer without a flip transition', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#practice/cards')
  await page.getByRole('button', { name: 'Review flashcards', exact: true }).click()
  const card = page.locator('.recall-card')
  await expect(card).toHaveAttribute('data-motion', 'instant')
  await page.getByRole('button', { name: 'Reveal answer', exact: true }).click()
  await expect(card).toHaveAttribute('data-flipped', 'true')
  await expect(card).toHaveAttribute('data-motion', 'instant')
  await expect(card.locator('.recall-back')).toHaveCSS('transition-property', 'none')
  const faces = card.locator('.recall-face')
  expect(await faces.evaluateAll(nodes => nodes.some(node => node.getAnimations().some(animation => animation.playState === 'running')))).toBe(false)
  await expect(card.locator('.recall-back').getByText('At least four seconds', { exact: true })).toBeVisible()
})

test('resumes the answer side instantly and returns to the question without animating', async ({ page }) => {
  await page.goto('/#practice/cards')
  await page.getByRole('button', { name: 'Review flashcards', exact: true }).click()
  await page.getByRole('button', { name: 'Reveal answer', exact: true }).click()
  await expect(page.locator('.recall-card')).toHaveAttribute('data-motion', 'full')

  await page.getByRole('button', { name: 'Back', exact: true }).click()
  await page.getByRole('button', { name: 'Resume flashcards', exact: true }).click()
  let card = page.locator('.recall-card')
  await expect(card).toHaveAttribute('data-flipped', 'true')
  await expect(card).toHaveAttribute('data-motion', 'instant')
  await expect(card.locator('.recall-back')).toHaveCSS('transition-property', 'none')
  await expect(card.locator('.recall-back').getByText('At least four seconds', { exact: true })).toBeVisible()

  await page.reload()
  await page.getByRole('button', { name: 'Resume flashcards', exact: true }).click()
  card = page.locator('.recall-card')
  await expect(card).toHaveAttribute('data-flipped', 'true')
  await expect(card).toHaveAttribute('data-motion', 'instant')
  await expect(card.locator('.recall-back').getByText('At least four seconds', { exact: true })).toBeVisible()

  await page.getByRole('button', { name: 'Next card', exact: true }).click()
  await expect(card).toHaveAttribute('data-flipped', 'false')
  await expect(card).toHaveAttribute('data-motion', 'instant')
  await expect(card.locator('.recall-back')).toHaveAttribute('inert', '')
  await expect(card.locator('.recall-back')).toHaveAttribute('aria-hidden', 'true')
  await expect(card.getByRole('heading', { level: 1 })).toHaveText('Which beams help limit glare in fog?')
  await expect(card.locator('.recall-front')).toBeFocused()
  await expect(card.locator('.recall-front')).toHaveAccessibleName('Question')
})

test('an open manual passage does not overflow the page at phone width', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/#practice/cards')
  await page.getByRole('button', { name: 'Review flashcards', exact: true }).click()
  await page.getByRole('button', { name: 'Reveal answer', exact: true }).click()
  const back = page.locator('.recall-back')
  await back.getByText('Read the manual passage', { exact: true }).click()
  await expect(back.getByRole('link', { name: /Providing an Adequate Following Distance/ })).toBeVisible()
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(1)
})