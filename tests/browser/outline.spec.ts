import { expect, test } from '@playwright/test'

test('Learn lists all ten printed chapters with their named subsections', async ({ page }) => {
  await page.goto('/#learn')
  const chapters = page.locator('section.route-stop.chapter')
  await expect(chapters).toHaveCount(10)
  await expect(chapters.nth(0).getByRole('heading', { level: 2 })).toHaveText('The Driver’s License')
  await expect(chapters.nth(9).getByRole('heading', { level: 2 })).toHaveText('Special Driving Situations')

  // Subsection names printed in the manual's contents are findable on an iPhone-sized screen.
  for (const name of ['Intersections', 'Changing Lanes', 'Pedestrians']) {
    const subsection = page.getByRole('heading', { level: 3, name, exact: true })
    await subsection.scrollIntoViewIfNeeded()
    await expect(subsection).toBeVisible()
  }
  const changingLanes = page.locator('li.subsection-row').filter({ has: page.getByRole('heading', { level: 3, name: 'Changing Lanes', exact: true }) })
  await expect(changingLanes.getByText('General Driving · printed p. 45')).toBeVisible()

  const overflow = await page.evaluate(() => document.scrollingElement!.scrollWidth - window.innerWidth)
  expect(overflow).toBeLessThanOrEqual(1)
})

test('a subsection lesson shows its chapter, subsection and progress', async ({ page }) => {
  await page.goto('/#learn')
  const subsection = page.locator('li.subsection-row').filter({ has: page.getByRole('heading', { level: 3, name: 'Changing Lanes', exact: true }) })
  await subsection.getByRole('button', { name: 'Study', exact: true }).click()

  await expect(page.getByText('General Driving').first()).toBeVisible()
  await expect(page.getByText('General Driving · Changing Lanes')).toBeVisible()
  await expect(page.getByText('Lesson 1 of 3')).toBeVisible()
  await expect(page.getByText('Concept 1 of 3 · printed p. 45')).toBeVisible()
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Check the blind spot')

  await page.getByRole('button', { name: 'Save and exit' }).click()
  await page.getByRole('link', { name: 'Today', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Resume activity' })).toBeVisible()
  await page.reload()
  await page.getByRole('button', { name: 'Resume activity' }).click()
  await expect(page.getByText('General Driving · Changing Lanes')).toBeVisible()
  await expect(page.getByText('Concept 1 of 3 · printed p. 45')).toBeVisible()
})

test('the manual review on page 68 is the final Learn entry and marks answers', async ({ page }) => {
  await page.goto('/#learn')
  await page.getByRole('link', { name: /Test Your Knowledge/ }).click()
  await expect(page.getByRole('heading', { level: 1, name: 'Test Your Knowledge' })).toBeVisible()
  await expect(page.getByText('0 of 10 answered')).toBeVisible()

  const first = page.locator('li.review-question').first()
  await expect(first.getByRole('heading', { level: 2 })).toHaveText('Alcohol and other impairing drugs:')
  await first.getByRole('button', { name: /reduce your judgment/ }).click()
  await expect(first.getByText('Correct.')).toBeVisible()
  await expect(page.getByText('1 of 10 answered')).toBeVisible()

  const fourth = page.locator('li.review-question').nth(3)
  const signOptions = fourth.getByRole('button')
  await expect(fourth.getByRole('img')).toHaveCount(3)
  for (const img of await fourth.getByRole('img').all()) {
    await expect.poll(() => img.evaluate(node => (node as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  }
  await signOptions.first().click()
  await expect(fourth.getByText('Correct.')).toBeVisible()

  const fifth = page.locator('li.review-question').nth(4)
  await expect(fifth.getByRole('img', { name: /black chevron/ })).toBeVisible()
  await fifth.getByRole('button', { name: 'sharp curve ahead.' }).click()
  await expect(fifth.getByText('Correct.')).toBeVisible()
  await expect(page.getByText('3 of 10 answered')).toBeVisible()

  // The sixth question is answered with the manual's printed key, c (White).
  const sixth = page.locator('li.review-question').nth(5)
  await sixth.getByRole('button', { name: 'White.', exact: true }).click()
  await expect(sixth.getByText('Correct.')).toBeVisible()
  await page.getByText('Show the printed answer key').click()
  await expect(page.getByText('1. a; 2. c; 3. b; 4. a; 5. c; 6. c; 7. a; 8. a; 9. a; 10. c')).toBeVisible()
})
