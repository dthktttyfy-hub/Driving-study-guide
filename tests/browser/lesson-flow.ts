import { expect, type Page } from '@playwright/test'

/**
 * Learn now teaches a whole group before checking it. This walks the teaching
 * cards of the current group and stops at its first question.
 */
export async function startGroupCheck(page: Page) {
  const advance = page.getByRole('button', { name: /^(Next concept|Start the group check)/ })
  for (let step = 0; step < 12; step++) {
    await expect(advance).toBeEnabled()
    const label = (await advance.textContent()) ?? ''
    await advance.click()
    if (label.startsWith('Start the group check')) return
  }
  throw new Error('The lesson never reached its group check')
}
