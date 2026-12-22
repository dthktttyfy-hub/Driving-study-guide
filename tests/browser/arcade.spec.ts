import { readFileSync } from 'node:fs'
import { expect, test, type Locator, type Page } from '@playwright/test'
import { dealBingo } from '../../src/arcade/logic/bingo'
import { dealChain } from '../../src/arcade/logic/chain'
import { startDetective } from '../../src/arcade/logic/detective'
import { matchScenes, startDuel } from '../../src/arcade/logic/duel'
import { dealOdd } from '../../src/arcade/logic/odd'
import { routeScenes, addStop, startRoute } from '../../src/arcade/logic/route'
import { dealSort } from '../../src/arcade/logic/sort'
import { sceneById, sceneIds } from '../../src/arcade/scenes'
import { categoryOf, meaningOf } from '../../src/arcade/sign-pools'
import { shuffled } from '../../src/study/shuffle'
import { emptyProgress, type Progress } from '../../src/state/model'
import { seedProgress } from './progress-store'

/** With Math.random fixed at 0.5, every game is dealt from this seed. */
const seed = (0.5).toString(36).slice(2)

const figures = JSON.parse(readFileSync(new URL('../../src/curriculum/manual-figures.json', import.meta.url), 'utf8')) as Record<string, { alt: string }>
const alt = (id: string) => figures[id].alt

const studied: Progress = {
  ...emptyProgress(),
  attempts: [{ sessionId: 'earlier', mode: 'game', conceptId: 'crosswalk', revision: 1, kind: 'practice', selected: 0, correct: true, at: 1 }],
}

function storedProgress(page: Page) {
  return page.evaluate(() => new Promise<unknown>((resolve, reject) => {
    const open = indexedDB.open('road-ready-sd', 1)
    open.onerror = () => reject(new Error('IndexedDB open failed'))
    open.onsuccess = () => {
      const get = open.result.transaction('progress', 'readonly').objectStore('progress').get('student')
      get.onsuccess = () => { open.result.close(); resolve(get.result) }
    }
  }))
}

const heading = (page: Page) => page.getByRole('heading', { level: 1 })
const button = (page: Page, name: string | RegExp) => page.getByRole('button', typeof name === 'string' ? { name, exact: true } : { name })
const tiles = (page: Page, group: string) => page.getByRole('group', { name: group }).getByRole('button')

async function openGame(page: Page, title: string) {
  await page.addInitScript(() => { Math.random = () => 0.5 })
  await page.goto('/#practice')
  await seedProgress(page, studied)
  await page.getByRole('link', { name: /^Practice Arcade/ }).click()
  await button(page, new RegExp('^' + title)).click()
  await expect(page.getByText(title, { exact: false }).first()).toBeVisible()
}

/** Every game must leave the saved study record exactly as it found it, and offer both ways out. */
async function exitGame(page: Page) {
  await button(page, 'All arcade games').click()
  await expect(heading(page)).toHaveText('Practice Arcade')
  await expect(heading(page)).toBeFocused()
  await button(page, 'Back to Practice').click()
  await expect(page).toHaveURL(/#practice$/)
  expect(await storedProgress(page)).toEqual(studied)
}

async function answer(page: Page, sceneId: string, correct: boolean) {
  const scene = sceneById(sceneId)
  await expect(heading(page)).toHaveText(scene.prompt)
  await page.locator('.answers').getByRole('button', { name: scene.choices[correct ? 0 : 1], exact: true }).click()
  await expect(page.locator('.feedback[tabindex="-1"]')).toBeFocused()
}

test('Sign Bingo stamps only matching signs, celebrates every line once and replays', async ({ page }) => {
  await openGame(page, 'Sign Bingo')
  const deal = dealBingo(seed)
  const board = tiles(page, 'Bingo board')
  await expect(board).toHaveCount(9)
  await board.nth(deal.board.findIndex(id => id !== deal.clues[0])).click()
  await expect(page.getByText(/Not that one/)).toBeVisible()
  await expect(page.getByText(/0 of 9 stamped/)).toBeVisible()
  let lines = 0
  for (const [turn, clue] of deal.clues.entries()) {
    await expect(page.getByText('Clue: ' + meaningOf(clue), { exact: true })).toBeVisible()
    const tile = board.nth(deal.board.indexOf(clue))
    await expect(tile.getByRole('img', { name: alt(clue) })).toBeVisible()
    await tile.click()
    await expect(tile).toHaveAttribute('aria-pressed', 'true')
    if (turn < 8 && (await page.locator('.arcade-message').textContent())!.startsWith('Bingo!')) lines++
  }
  expect(lines).toBeGreaterThan(0)
  await expect(heading(page)).toHaveText('Board full!')
  await expect(page.getByText(/9 of 9 stamped · 8 of 8 lines/)).toBeVisible()
  await button(page, 'Play again').click()
  await expect(page.getByText(/0 of 9 stamped · 0 of 8 lines/)).toBeVisible()
  await exitGame(page)
})

test('Odd Sign Out explains each category split across four rounds', async ({ page }) => {
  await openGame(page, 'Odd Sign Out')
  const rounds = dealOdd(seed)
  for (const [index, round] of rounds.entries()) {
    const slot = index === 0 ? (round.outsider + 1) % 4 : round.outsider
    await expect(tiles(page, 'Signs')).toHaveCount(4)
    await tiles(page, 'Signs').nth(slot).click()
    await expect(page.getByText(index === 0 ? 'Incorrect' : 'Correct!', { exact: false }).first()).toBeVisible()
    await expect(tiles(page, 'Signs').nth(round.outsider)).toContainText('Outsider')
    await expect(page.getByText('Three are ' + round.majority + ' signs.', { exact: false })).toBeVisible()
    await button(page, index === 3 ? 'See result' : 'Next round').click()
  }
  await expect(heading(page)).toHaveText('You found 3 of 4 outsiders')
  await button(page, 'Play again').click()
  await expect(page.getByText(/Round 1 of 4/)).toBeVisible()
  await exitGame(page)
})

test('Sign Detective pays more stars for fewer hints and reveals the intact sign', async ({ page }) => {
  await openGame(page, 'Sign Detective')
  const { cases } = startDetective(seed)
  const plan = [{ hints: 0, right: true, stars: '3 stars' }, { hints: 1, right: true, stars: '2 stars' }, { hints: 2, right: true, stars: '1 star' }, { hints: 0, right: false, stars: '0 stars' }, { hints: 0, right: true, stars: '3 stars' }]
  for (const [index, { hints, right, stars }] of plan.entries()) {
    const { target, choices } = cases[index]
    await expect(page.getByText('it is a ' + categoryOf(target) + ' sign.')).toBeVisible()
    await expect(page.getByText('Meaning hint:')).toHaveCount(0)
    for (let hint = 0; hint < hints; hint++) await button(page, /^Show a hint/).click()
    await expect(page.getByText('Meaning hint:')).toHaveCount(hints > 0 ? 1 : 0)
    await expect(page.getByText('Full hint:')).toHaveCount(hints > 1 ? 1 : 0)
    const pick = choices.indexOf(right ? target : choices.find(id => id !== target)!)
    await tiles(page, 'Suspect signs').nth(pick).click()
    await expect(page.getByText('You earned ' + stars + '.')).toBeVisible()
    await expect(page.locator('.feedback .arcade-card').getByRole('img', { name: alt(target) })).toBeVisible()
    await button(page, index === 4 ? 'See result' : 'Next case').click()
  }
  await expect(heading(page)).toHaveText('Case closed: 9 of 15 stars')
  await button(page, 'Play again').click()
  await expect(page.getByText(/Case 1 of 5/)).toBeVisible()
  await exitGame(page)
})

test('Road Rule Sort returns a mistake and files all six signs once', async ({ page }) => {
  await openGame(page, 'Road Rule Sort')
  const { queue } = dealSort(seed)
  const bin = (id: string) => button(page, categoryOf(id) === 'warning' ? 'Warning signs' : 'Regulatory signs')
  await button(page, categoryOf(queue[0]) === 'warning' ? 'Regulatory signs' : 'Warning signs').click()
  await expect(page.getByText(/Not that bin/)).toBeVisible()
  await expect(page.getByText(/0 of 6 filed/)).toBeVisible()
  for (const id of [...queue.slice(1), queue[0]]) {
    await expect(page.locator('.arcade-card').getByRole('img', { name: alt(id) })).toBeVisible()
    await bin(id).click()
  }
  await expect(heading(page)).toHaveText('All six filed!')
  await expect(page.getByText('1 mistake along the way.')).toBeVisible()
  for (const id of queue) await expect(page.locator('.arcade-chain').getByRole('img', { name: alt(id), exact: true })).toHaveCount(1)
  await button(page, 'Play again').click()
  await expect(page.getByText(/0 of 6 filed/)).toBeVisible()
  await exitGame(page)
})

test('Signal Chain grows from two to five signs with retry and a perfect replay', async ({ page }) => {
  test.slow() // two full games, about sixty taps
  await openGame(page, 'Signal Chain')
  const { palette, sequence } = dealChain(seed)
  const tap = (id: string) => tiles(page, 'Sign palette').nth(palette.indexOf(id)).click()

  async function play(missFirst: boolean) {
    for (let length = 2; length <= 5; length++) {
      await expect(page.getByRole('list', { name: 'Chain to remember' }).getByRole('img')).toHaveCount(length)
      await button(page, 'Hide and repeat').click()
      await expect(page.getByRole('list', { name: 'Chain to remember' })).toHaveCount(0)
      if (missFirst && length === 2) {
        const wrong = palette.find(id => id !== sequence[0])!
        await tap(wrong)
        await button(page, 'Undo').click()
        await tap(wrong)
        await button(page, 'Clear').click()
        await tap(wrong)
        await tap(wrong)
        await expect(page.getByText(/Not quite/)).toBeVisible()
        await button(page, 'Try again').click()
        await button(page, 'Hide and repeat').click()
      }
      for (const id of sequence.slice(0, length)) await tap(id)
      await expect(page.getByText('Correct chain!')).toBeVisible()
      await button(page, length === 5 ? 'See result' : 'Next chain').click()
    }
  }
  await play(true)
  await expect(heading(page)).toHaveText('Chain complete!')
  await expect(page.getByText('You repeated all four chains with 1 retry.')).toBeVisible()
  await button(page, 'Play again').click()
  await play(false)
  await expect(heading(page)).toHaveText('Perfect chain!')
  await exitGame(page)
})

test('Route Builder drives two chosen stops in order and stamps each one', async ({ page }) => {
  await openGame(page, 'Route Builder')
  await expect(button(page, 'Start the trip')).toBeDisabled()
  await button(page, 'Badlands weather').click()
  await button(page, 'Library trip').click()
  await expect(button(page, 'Prairie highway')).toBeDisabled()
  await button(page, /^Badlands weather/).click()
  await button(page, 'Badlands weather').click()
  await expect(page.getByRole('img', { name: 'Route map: home, then Library trip, then Badlands weather.' })).toBeVisible()
  await button(page, 'Start the trip').click()
  const scenes = routeScenes(addStop(addStop(startRoute(), 'town'), 'badlands'))
  expect(new Set(scenes).size).toBe(4)
  for (const [index, id] of scenes.entries()) {
    await answer(page, id, index !== 0)
    await expect(page.getByText('Library trip stamped!')).toHaveCount(index === 1 ? 1 : 0)
    await expect(page.getByText('Badlands weather stamped!')).toHaveCount(index === 3 ? 1 : 0)
    await button(page, index === 3 ? 'Finish the trip' : 'Drive on').click()
  }
  await expect(page.getByText('Both stops stamped. 3 of 4 correct on the first try.')).toBeVisible()
  await expect(page.getByRole('img', { name: 'Route map: home, then Library trip (stamped), then Badlands weather (stamped).' })).toBeVisible()
  await button(page, 'Play again').click()
  await expect(button(page, 'Start the trip')).toBeDisabled()
  await exitGame(page)
})

test('Prediction Duel hides prompts at the handover, ties and rematches', async ({ page }) => {
  await openGame(page, 'Prediction Duel')
  const start = startDuel(sceneIds, seed)
  const first = matchScenes(start)
  const second = matchScenes({ ...start, match: 1 })
  expect(first.filter(id => second.includes(id))).toEqual([])

  async function turn(player: number, ids: string[], correct: boolean, last: string) {
    await expect(heading(page)).toHaveText('Pass the device to Player ' + player)
    await expect(page.locator('.answers')).toHaveCount(0)
    await button(page, 'I am Player ' + player + ', show my prompts').click()
    for (const [index, id] of ids.entries()) {
      await answer(page, id, correct)
      await button(page, index === 2 ? last : 'Next prompt').click()
    }
  }
  await turn(1, first.slice(0, 3), true, 'Hand over')
  await turn(2, first.slice(3), true, 'See scores')
  await expect(heading(page)).toHaveText('It is a tie!')
  await expect(page.getByText('Player 1: 3 of 3. Player 2: 3 of 3.')).toBeVisible()
  await button(page, 'Rematch').click()
  await turn(2, second.slice(0, 3), false, 'Hand over')
  await turn(1, second.slice(3), true, 'See scores')
  await expect(heading(page)).toHaveText('Player 1 wins!')
  await expect(page.getByText('Player 1: 3 of 3. Player 2: 0 of 3.')).toBeVisible()
  await exitGame(page)
})

test('Confidence Wager locks each stake before the answer and never drops below zero', async ({ page }) => {
  await openGame(page, 'Confidence Wager')
  const scenes = shuffled(sceneIds, seed).slice(0, 5)
  const plan = [['Bold', false], ['Bold', true], ['Steady', true], ['Bold', false], ['Steady', false]] as const
  const totals = ['0 stars', '2 stars', '3 stars', '2 stars', '2 stars']
  for (const [index, [stake, correct]] of plan.entries()) {
    for (const choice of await page.locator('.answers button').all()) await expect(choice).toBeDisabled()
    await button(page, new RegExp('^' + stake)).dblclick()
    await expect(button(page, /^Steady/)).toBeDisabled()
    await expect(button(page, /^Bold/)).toBeDisabled()
    await answer(page, scenes[index], correct)
    await expect(page.getByText('Decision ' + (index + 1) + ' of 5 · ' + totals[index])).toBeVisible()
    await button(page, index === 4 ? 'See result' : 'Next decision').click()
  }
  await expect(heading(page)).toHaveText('You finished with 2 stars')
  await button(page, 'Play again').click()
  await expect(page.getByText(/Decision 1 of 5 · 0 stars/)).toBeVisible()
  await exitGame(page)
})

test('Rescue Rally queues misses with a clue and ends after three rescues or an early stop', async ({ page }) => {
  await openGame(page, 'Rescue Rally')
  const [sam, alex, jo] = shuffled(sceneIds, seed).slice(0, 3)
  const steps = [['Sam', sam, false, 0], ['Alex', alex, true, 0], ['Jo', jo, true, 0], ['Sam', sam, false, 1], ['Sam', sam, true, 1]] as const
  for (const [index, [name, id, correct, clue]] of steps.entries()) {
    await expect(page.getByText(new RegExp('Helping ' + name))).toBeVisible()
    await expect(page.getByText('Clue:')).toHaveCount(clue)
    await answer(page, id, correct)
    await expect(page.getByText(correct ? name + ' is rescued!' : name + ' moves to the back of the queue', { exact: false })).toBeVisible()
    await button(page, index === steps.length - 1 ? 'See result' : 'Next traveler').click()
  }
  await expect(heading(page)).toHaveText('Everyone rescued!')
  await expect(page.getByText('You rescued 3 of 3 travelers in 5 tries.')).toBeVisible()
  await button(page, 'Play again').click()
  await button(page, 'Stop the rally').click()
  await expect(heading(page)).toHaveText('Rally stopped')
  await expect(page.getByText('You rescued 0 of 3 travelers in 0 tries.')).toBeVisible()
  await exitGame(page)
})

test('Beat Your Ghost reveals the earlier run one decision at a time, then resets', async ({ page }) => {
  await openGame(page, 'Beat Your Ghost')
  const scenes = shuffled(sceneIds, seed).slice(0, 5)

  async function run(results: boolean[], ghost: boolean[] | null) {
    for (const [index, id] of scenes.entries()) {
      await expect(heading(page)).toHaveText(sceneById(id).prompt)
      await expect(page.getByText(/Your ghost (got|missed)/)).toHaveCount(0)
      await answer(page, id, results[index])
      if (ghost) await expect(page.getByText(ghost[index] ? 'Your ghost got this one.' : 'Your ghost missed this one.')).toBeVisible()
      await button(page, index === 4 ? 'See result' : 'Next scene').click()
    }
  }
  const mixed = [true, false, true, false, true]
  const all = [true, true, true, true, true]
  const none = [false, false, false, false, false]
  await run(mixed, null)
  await expect(heading(page)).toHaveText('Your ghost is ready')
  await button(page, 'Race your ghost').click()
  await run(all, mixed)
  await expect(heading(page)).toHaveText('You beat your ghost!')
  await expect(page.getByRole('table', { name: /Stars after each decision/ }).getByRole('row')).toHaveCount(6)
  await button(page, 'Race again').click()
  await run(none, all)
  await expect(heading(page)).toHaveText('Your ghost wins this one')
  await button(page, 'Race again').click()
  await run(none, none)
  await expect(heading(page)).toHaveText('Tied with your ghost')
  await button(page, 'Reset ghost').click()
  await expect(page.getByText(/First run · scene 1 of 5/)).toBeVisible()
  await exitGame(page)
})

test('the arcade is fully playable with the keyboard', async ({ page, browserName }) => {
  const next = process.platform === 'darwin' && browserName === 'webkit' ? 'Alt+Tab' : 'Tab'
  await page.addInitScript(() => { Math.random = () => 0.5 })
  await page.goto('/#practice/arcade')
  const tabTo = async (target: Locator) => {
    for (let press = 0; press < 40; press++) {
      if (await target.evaluate(element => element === document.activeElement)) return
      await page.keyboard.press(next)
    }
    await expect(target).toBeFocused()
  }
  // WebKit ignores Tab until something on the page has focus.
  await heading(page).focus()
  await tabTo(button(page, /^Sign Bingo/))
  await page.keyboard.press('Enter')
  await expect(heading(page)).toBeFocused()
  const deal = dealBingo(seed)
  const tile = tiles(page, 'Bingo board').nth(deal.board.indexOf(deal.clues[0]))
  await tabTo(tile)
  await page.keyboard.press('Space')
  await expect(tile).toHaveAttribute('aria-pressed', 'true')
  await expect(tile).toBeFocused()

  // Controls that run out stay focused, so the keyboard keeps its place.
  const open = async (title: string) => {
    await tabTo(button(page, 'All arcade games'))
    await page.keyboard.press('Enter')
    await tabTo(button(page, new RegExp('^' + title)))
    await page.keyboard.press('Enter')
    await expect(heading(page)).toBeFocused()
  }
  await heading(page).focus()
  await page.keyboard.press('Shift+' + next)
  await page.keyboard.press('Shift+' + next)
  await open('Sign Detective')
  const hint = button(page, /hint/)
  await tabTo(hint)
  await page.keyboard.press('Enter')
  await page.keyboard.press('Enter')
  await expect(page.getByText('Full hint:')).toBeVisible()
  await expect(hint).toBeDisabled()
  await expect(hint).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(page.getByText('worth 1 star now')).toBeVisible()
})

test('a double tap never files the next card, answers the next round or leaves the game', async ({ page, hasTouch }) => {
  const doubleTap = async (target: Locator) => {
    await page.waitForTimeout(450) // so the tap before this one is not part of the pair
    // Centered, because the bottom navigation covers the end of the screen.
    await target.evaluate(element => element.scrollIntoView({ block: 'center', behavior: 'instant' }))
    const box = (await target.boundingBox())!
    const [x, y] = [box.x + box.width / 2, box.y + box.height / 2]
    if (!hasTouch) return page.mouse.dblclick(x, y)
    await page.touchscreen.tap(x, y)
    await page.touchscreen.tap(x, y)
  }
  await openGame(page, 'Road Rule Sort')
  const { queue } = dealSort(seed)
  await doubleTap(button(page, categoryOf(queue[0]) === 'warning' ? 'Warning signs' : 'Regulatory signs'))
  await expect(page.getByText(/1 of 6 filed/)).toBeVisible()
  await expect(page.getByText(/^Filed!/)).toBeVisible()
  await expect(page.locator('.arcade-card').getByRole('img', { name: alt(queue[1]) })).toBeVisible()

  await button(page, 'All arcade games').click()
  await doubleTap(button(page, /^Beat Your Ghost/))
  await expect(page.getByText(/First run/)).toBeVisible()
  await expect(page.locator('.feedback')).toHaveCount(0)
  await button(page, 'All arcade games').click()
  await doubleTap(button(page, /^Rescue Rally/))
  await expect(page.getByText(/Helping Sam/)).toBeVisible()
  await expect(page.locator('.feedback')).toHaveCount(0)
  for (let turn = 0; turn < 2; turn++) {
    await page.locator('.answers button').last().click()
    await doubleTap(button(page, 'Next traveler'))
    await expect(page.getByText(turn ? /Helping Jo/ : /Helping Alex/)).toBeVisible()
    await expect(page.locator('.feedback')).toHaveCount(0)
  }
})

const games = ['Sign Bingo', 'Odd Sign Out', 'Sign Detective', 'Road Rule Sort', 'Signal Chain', 'Route Builder', 'Prediction Duel', 'Confidence Wager', 'Rescue Rally', 'Beat Your Ghost']

/** Page positions of every control, so a test can prove none moved after an input. */
const places = (controls: Locator) => controls.evaluateAll(elements => elements.map(element => {
  const box = element.getBoundingClientRect()
  return [Math.round(box.left), Math.round(box.top + scrollY), Math.round(box.width), Math.round(box.height)]
}))

test('every game fits 320px and keeps its controls still', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 })
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await page.addInitScript(() => { Math.random = () => 0.5 })
  const fits = async () => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320)
  const still = async (controls: Locator, act: () => Promise<void>) => {
    await page.evaluate(() => Promise.all(Array.from(document.images, image => image.decode())))
    const before = await places(controls)
    await act()
    expect(await places(controls)).toEqual(before)
    await fits()
  }
  const firstAnswer = () => page.locator('.answers button').first()

  await page.goto('/#practice/arcade')
  await fits()
  for (const title of games) {
    await button(page, new RegExp('^' + title)).click()
    await fits()
    if (title === 'Sign Bingo') {
      const board = tiles(page, 'Bingo board')
      const deal = dealBingo(seed)
      for (const clue of deal.clues) await still(board, () => board.nth(deal.board.indexOf(clue)).click())
    } else if (title === 'Odd Sign Out') {
      await still(tiles(page, 'Signs'), () => tiles(page, 'Signs').first().click())
    } else if (title === 'Sign Detective') {
      await still(tiles(page, 'Suspect signs'), () => button(page, /^Show a hint/).click())
      await still(tiles(page, 'Suspect signs'), () => tiles(page, 'Suspect signs').first().click())
    } else if (title === 'Road Rule Sort') {
      const bins = tiles(page, 'Category bins')
      for (let press = 0; press < 4; press++) await still(bins, () => bins.first().click())
    } else if (title === 'Signal Chain') {
      await button(page, 'Hide and repeat').click()
      await still(tiles(page, 'Sign palette'), () => tiles(page, 'Sign palette').first().click())
    } else if (title === 'Route Builder') {
      const stops = tiles(page, 'Stops')
      await still(stops, () => stops.nth(0).click())
      await still(stops, () => stops.nth(1).click())
      await button(page, 'Start the trip').click()
      await still(page.locator('.answers button'), () => firstAnswer().click())
    } else if (title === 'Prediction Duel') {
      await button(page, /show my prompts/).click()
      await still(page.locator('.answers button'), () => firstAnswer().click())
    } else if (title === 'Confidence Wager') {
      await still(page.locator('.arcade-choice button, .answers button'), () => button(page, /^Bold/).click())
      await still(page.locator('.arcade-choice button, .answers button'), () => firstAnswer().click())
    } else {
      await still(page.locator('.answers button'), () => firstAnswer().click())
    }
    // Reduced motion: nothing keeps animating on any game screen.
    await expect.poll(() => page.evaluate(() => document.getAnimations().filter(animation => animation.playState === 'running').length)).toBe(0)
    await button(page, 'All arcade games').click()
  }
})

test('the arcade, its signs and its scenes work offline', async ({ page, context }) => {
  await page.addInitScript(() => { Math.random = () => 0.5 })
  await page.goto('/')
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.waitForFunction(() => !!navigator.serviceWorker.controller)
  await context.setOffline(true)
  await page.goto('/#practice/arcade')
  await button(page, /^Sign Bingo/).click()
  await expect(tiles(page, 'Bingo board')).toHaveCount(9)
  await expect.poll(() => page.evaluate(() => Array.from(document.images).every(image => image.complete && image.naturalWidth > 0))).toBe(true)
  await button(page, 'All arcade games').click()
  await button(page, /^Confidence Wager/).click()
  await button(page, /^Steady/).click()
  await answer(page, shuffled(sceneIds, seed)[0], true)
  await page.locator('.feedback summary').click()
  await expect(page.locator('.feedback blockquote').first()).toBeVisible()
})
