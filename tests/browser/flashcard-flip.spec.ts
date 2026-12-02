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

function transitionFor(locator: Locator, property: string) {
  return locator.evaluate((node, target) => {
    const style = getComputedStyle(node)
    const properties = style.transitionProperty.split(',').map(value => value.trim())
    const index = properties.indexOf(target)
    if (index === -1) return null
    const seconds = (value: string | undefined) => {
      if (!value) return Number.NaN
      const amount = Number.parseFloat(value)
      return value.endsWith('ms') ? amount / 1000 : amount
    }
    return {
      duration: seconds(style.transitionDuration.split(',')[index]),
      delay: seconds(style.transitionDelay.split(',')[index]),
    }
  }, property)
}

test('keeps the answer inert until a learner reveal and focuses the cited answer', async ({ page, browserName }) => {
  await page.goto('/#practice/cards')
  await page.getByRole('button', { name: 'Review flashcards', exact: true }).click()
  const card = page.locator('.recall-card')
  const front = card.locator('.recall-front')
  const back = card.locator('.recall-back')
  await expect(card).toHaveAttribute('data-flipped', 'false')
  await expect(card).toHaveAttribute('data-motion', 'instant')
  await expect(front).toBeVisible()
  await expect(back).toBeHidden()
  await expect(back).toHaveAttribute('inert', '')
  await expect(back).toHaveAttribute('aria-hidden', 'true')

  const tab = process.platform === 'darwin' && browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
  await page.getByRole('button', { name: 'Back', exact: true }).focus()
  await page.keyboard.press(tab)
  await page.keyboard.press(tab)
  await expect(page.getByRole('button', { name: 'Reveal answer', exact: true })).toBeFocused()

  const top = (locator: Locator) => locator.evaluate(node => node.getBoundingClientRect().top + window.scrollY)
  const beforeReveal = await top(page.getByRole('button', { name: 'Reveal answer', exact: true }))
  await page.getByRole('button', { name: 'Reveal answer', exact: true }).click()
  await expect.poll(() => front.evaluate(node => node.getAnimations().some(animation => animation.playState === 'running'))).toBe(true)
  await expect(card).toHaveAttribute('data-flipped', 'true')
  await expect(card).toHaveAttribute('data-motion', 'full')
  await expect.poll(() => transformAngle(front)).toBe(180)
  await expect.poll(() => transformAngle(back)).toBe(0)
  expect(await transitionFor(front, 'visibility')).toEqual({ duration: 0, delay: 0.26 })
  // The incoming face stays focusable while it is held back from painting.
  expect(await transitionFor(back, 'opacity')).toEqual({ duration: 0, delay: 0.26 })
  await expect(front).toBeHidden()
  await expect(back).toBeVisible()
  expect(await back.evaluate(node => node.hasAttribute('inert'))).toBe(false)
  expect(await back.evaluate(node => node.hasAttribute('aria-hidden'))).toBe(false)
  await expect(back).toBeFocused()
  await expect(back).toHaveAccessibleName('Answer')
  expect(await top(page.getByRole('button', { name: 'Next card', exact: true }))).toBeCloseTo(beforeReveal, 0)
  await expect(card.locator('[aria-live="polite"]')).toHaveText('Answer: At least four seconds')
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
test('manual passages close between cards and when starting the deck over', async ({ page }) => {
  await page.goto('/#practice/cards')
  await page.getByRole('button', { name: 'Review flashcards', exact: true }).click()
  const reveal = page.getByRole('button', { name: 'Reveal answer', exact: true })
  const passage = page.locator('.recall-back details')
  const summary = page.getByText('Read the manual passage', { exact: true })
  await reveal.click()
  await summary.click()
  await expect(passage).toHaveJSProperty('open', true)
  await page.getByRole('button', { name: 'Next card', exact: true }).click()
  await reveal.click()
  await expect(passage).toHaveJSProperty('open', false)
  await summary.click()
  await expect(passage).toHaveJSProperty('open', true)
  page.once('dialog', dialog => dialog.accept())
  await page.getByRole('button', { name: 'Start over', exact: true }).click()
  await expect(page.getByRole('heading', { level: 1 })).toContainText('gap')
  await expect(page.locator('.recall-card')).toHaveAttribute('data-motion', 'instant')
  await reveal.click()
  await expect(passage).toHaveJSProperty('open', false)
})

test('Today art and a saved flashcard deck work through an offline relaunch', async ({ page, context }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.goto('/')
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await page.goto('/#practice/cards')
  await page.getByRole('button', { name: 'Review flashcards', exact: true }).click()
  const reveal = page.getByRole('button', { name: 'Reveal answer', exact: true })
  const next = page.getByRole('button', { name: 'Next card', exact: true })
  await reveal.click()
  await expect(next).toBeEnabled()

  await context.setOffline(true)
  await page.reload()
  await page.getByRole('button', { name: 'Resume flashcards', exact: true }).click()
  const card = page.locator('.recall-card')
  await expect(card).toHaveAttribute('data-motion', 'instant')
  await expect(card.getByText('At least four seconds', { exact: true })).toBeVisible()
  await card.getByText('Read the manual passage', { exact: true }).click()
  await expect(card.locator('blockquote').first()).toBeVisible()

  for (let index = 0; index < 5; index++) {
    await next.click()
    await reveal.click()
  }
  await page.getByRole('button', { name: 'Finish deck', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Deck complete', exact: true })).toBeFocused()
  await expect(page.getByText('You reviewed 6 driving concepts.')).toBeVisible()
  await page.goto('/#today')
  const art = page.locator('.today-art svg')
  await expect(art).toHaveCount(3)
  for (const banner of await art.all()) await expect(banner).toBeVisible()
  await page.getByRole('link', { name: 'View study route' }).click()
  await expect(page.getByRole('heading', { name: 'Learn', exact: true })).toBeVisible()
})
