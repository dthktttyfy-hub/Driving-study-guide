import { expect, test } from '@playwright/test'

test('review explanations stay hidden until an answer and explain the outcome', async ({ page }) => {
  await page.goto('/#learn/knowledge-check')
  const first = page.locator('li.review-question').first()
  await expect(first.locator('.review-explanation')).toHaveCount(0)
  await expect(page.getByText('0 of 10 answered')).toBeVisible()

  await first.getByRole('button', { name: 'decrease your reaction time.' }).click()
  await expect(first.locator('.review-explanation')).toContainText('reduce judgment, vision and color distinction')
  await expect(first.locator('.review-explanation')).toContainText('they slow reaction time')
  await expect(first.getByText('The manual answers a.')).toBeVisible()
  await expect(first.getByText('You chose b: decrease your reaction time.')).toBeVisible()
  await expect(first.getByRole('link', { name: 'read the passage' })).toHaveAttribute('href', '#learn/manual/20')
})

test('the visual answers explain the divider and chevron distinctions', async ({ page }) => {
  await page.goto('/#learn/knowledge-check')
  const fourth = page.locator('li.review-question').nth(3)
  await fourth.getByRole('button').first().click()
  await expect(fourth.locator('.review-explanation')).toContainText('divider that starts near the top')
  await expect(fourth.locator('.review-explanation')).toContainText('Divided Highway Ends sign shows the divider near the bottom')
  await expect(fourth.locator('.review-explanation')).toContainText('The third sign is Lane Ends.')

  const fifth = page.locator('li.review-question').nth(4)
  await expect(fifth.locator('.review-explanation')).toHaveCount(0)
  await fifth.getByRole('button', { name: 'curvy road ahead.' }).click()
  await expect(fifth.locator('.review-explanation')).toContainText('chevron on a yellow rectangle marks a sharp curve')
  await expect(fifth.getByText('The manual answers c.')).toBeVisible()
})

test('the high-beam rule is explained with the following and poor-visibility conditions', async ({ page }) => {
  await page.goto('/#learn/knowledge-check')
  const tenth = page.locator('li.review-question').nth(9)
  await tenth.getByRole('button', { name: 'there is no oncoming traffic approaching.' }).click()
  await expect(tenth.getByText('Correct.')).toBeVisible()
  await expect(tenth.locator('.review-explanation')).toContainText('following another vehicle')
  await expect(tenth.locator('.review-explanation')).toContainText('fog, rain or snow')
})

test('the sign arcade drills the divided-highway and chevron distinctions with keyboard and touch', async ({ page }) => {
  await page.goto('/#practice/signs')
  await page.getByRole('button', { name: 'Recognize signs' }).click()
  for (const meaning of ['Make a complete stop', 'Let conflicting traffic go first', 'Crossroad ahead', 'Railroad crossing ahead', 'Vehicle traveling below 25 mph']) {
    await page.getByRole('button', { name: meaning, exact: true }).click()
    await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Next challenge', exact: true }).click()
  }

  await expect(page.getByRole('img', { name: /curving away from a black divider/ })).toBeVisible()
  await page.getByRole('button', { name: 'A divided highway ends', exact: true }).click()
  await expect(page.getByText('Incorrect', { exact: true })).toBeVisible()
  await expect(page.locator('.feedback')).toContainText('The highway ahead will be divided by a median')

  await page.getByRole('button', { name: 'Next challenge', exact: true }).click()
  const keyed = page.getByRole('button', { name: 'A sharp curve', exact: true })
  await keyed.focus()
  await page.keyboard.press('Enter')
  await expect(page.getByText('Correct!', { exact: true })).toBeVisible()
})

test('the sign matching board includes the new signs and explains a mismatch', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 })
  await page.goto('/#practice/signs')
  await page.getByRole('button', { name: 'Match signs', exact: true }).click()
  const chevron = page.getByRole('button', { name: 'Yellow rectangle with a single black chevron pointing right', exact: true })
  await expect(chevron).toBeVisible()
  await chevron.click()
  await page.getByRole('button', { name: 'A divided highway begins', exact: true }).click()
  await expect(page.getByRole('status')).toHaveText('Try another match.')
  await chevron.click()
  await page.getByRole('button', { name: 'A sharp curve', exact: true }).click()
  await expect(page.getByRole('status')).toHaveText('Match found!')
  await expect.poll(async () => page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(1)
})
