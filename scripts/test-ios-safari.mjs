import assert from 'node:assert/strict'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { setTimeout as delay } from 'node:timers/promises'

const appium = 'http://127.0.0.1:4723'
const preview = 'http://127.0.0.1:4173'
const { IOS_SIMULATOR_UDID: udid, IOS_REPORT_DIR: reportDir, GITHUB_STEP_SUMMARY: summary } = process.env
const elementKey = 'element-6066-11e4-a52e-4f735466cecf'

async function command(method, path, body, timeout = 30_000) {
  const response = await fetch(appium + path, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
    signal: AbortSignal.timeout(timeout),
  })
  const { value } = await response.json()
  if (!response.ok || value?.error) {
    throw Object.assign(new Error(method + ' ' + path + ' failed: ' + (value?.message ?? response.status)), {
      webdriverError: value?.error,
    })
  }
  return value
}

async function waitFor(description, check, timeout = 30_000) {
  const expires = Date.now() + timeout
  do {
    try {
      const result = await check()
      if (result) return result
    } catch (error) {
      if (!['no such element', 'stale element reference'].includes(error.webdriverError)) throw error
    }
    await delay(350)
  } while (Date.now() < expires)
  throw new Error('Timed out waiting for ' + description)
}

async function verifySafari() {
  assert.ok(udid && reportDir, 'Set IOS_SIMULATOR_UDID and IOS_REPORT_DIR to run the Safari smoke test.')
  await mkdir(reportDir, { recursive: true })
  const session = await command('POST', '/session', { capabilities: { alwaysMatch: {
    platformName: 'iOS',
    browserName: 'Safari',
    'appium:automationName': 'XCUITest',
    'appium:udid': udid,
    'appium:deviceName': 'iPhone 16',
    'appium:platformVersion': '18.5',
    'appium:webkitResponseTimeout': 20_000,
    'appium:wdaLaunchTimeout': 120_000,
  } } }, 240_000)
  assert.ok(session.sessionId, 'Appium did not return a session ID.')
  const path = '/session/' + session.sessionId
  const web = (script, ...args) => command('POST', path + '/execute/sync', { script, args })
  const navigate = route => command('POST', path + '/url', { url: preview + '/#' + route })
  const hasText = (selector, expected) => () => web(
    'return Array.from(document.querySelectorAll(arguments[0])).some(node => node.innerText.includes(arguments[1]))',
    selector, expected,
  )
  const text = (selector, expected) => waitFor(expected, hasText(selector, expected))
  async function button(name) {
    const label = JSON.stringify(name)
    // Answer buttons include a separate, aria-hidden letter before the label.
    const locator = `//button[normalize-space(.)=${label} or @aria-label=${label} or span[not(@aria-hidden="true") and normalize-space(.)=${label}]]`
    // React can commit a re-render between resolving the node and clicking it, so a
    // replaced node fails the click. Retry only that race; every other error propagates.
    for (let attempt = 1; ; attempt++) {
      const element = await waitFor(name, () => command('POST', path + '/element', {
        using: 'xpath', value: locator,
      }))
      try {
        await command('POST', path + '/element/' + element[elementKey] + '/click', {})
        return
      } catch (error) {
        const stale = error.webdriverError === 'stale element reference' ||
          /stale element reference|no longer attached/i.test(error.message)
        if (!stale || attempt >= 3) throw error
      }
    }
  }

  // Appium answers 200 for a tap on a node React has already replaced, so a tap can be
  // lost with no error at all. Never trust a tap on its own: re-tap until the expected
  // state actually appears. Checks must be monotonic (a state that only moves forward),
  // so a slow render never causes an extra tap that skips a step.
  async function tapUntil(name, description, check, attempts = 4) {
    for (let attempt = 1; attempt <= attempts; attempt++) {
      // The expected state may already be on screen; only tap when it is not.
      if (attempt === 1) {
        try {
          if (await check()) return
        } catch (error) {
          if (!['no such element', 'stale element reference'].includes(error.webdriverError)) throw error
        }
      }
      await button(name)
      try {
        return await waitFor(description, check, attempt === attempts ? 30_000 : 5_000)
      } catch (error) {
        if (attempt === attempts || !error.message.startsWith('Timed out waiting')) throw error
      }
    }
  }

  try {
    await navigate('today')
    await text('h1', 'Road Ready SD')
    const platform = await web('return { ua: navigator.userAgent, secure: isSecureContext }')
    assert.match(platform.ua, /iPhone.*AppleWebKit.*Safari/)
    assert.equal(platform.secure, true, 'The simulator must use a secure context for Service Workers and IndexedDB-backed activity flows.')
    console.log(platform.ua)
    await waitFor('three illustrated Today cards', () => web(
      'return [...document.querySelectorAll(".today-art svg")].map(svg => svg.dataset.art).join(",") === "daily,lesson,route"',
    ))

    await navigate('practice/cards')
    await button('Review flashcards')
    await waitFor('answer hidden before reveal', () => web(
      'return document.querySelector(".recall-back")?.inert === true',
    ))
    await button('Reveal answer')
    await waitFor('flashcard answer focused and visible', () => web(
      'const back = document.querySelector(".recall-back"); return back && document.activeElement === back && getComputedStyle(back).opacity === "1"',
    ))
    await text('.recall-back strong', 'At least four seconds')
    await command('POST', path + '/refresh', {})
    await button('Resume flashcards')
    await waitFor('answer restored without animation', () => web(
      'const card = document.querySelector(".recall-card"); return card?.dataset.flipped === "true" && card.dataset.motion === "instant"',
    ))
    await button('Next card')
    await text('.recall-front h1', 'Which beams help limit glare in fog?')

    await navigate('settings')
    await text('h1', 'Settings')
    await text('[role="status"]', 'Ready for offline study on this installation.')
    await waitFor('installed service worker control', () => web('return !!navigator.serviceWorker.controller'))
    const metadata = await readFile('dist/build-info.json', 'utf8').catch(error => {
      if (error.code !== 'ENOENT') throw error
      return null
    })
    if (metadata) {
      const { version, buildId } = JSON.parse(metadata)
      await text('[aria-labelledby="about-build"]', 'Version v' + version)
      await text('[aria-labelledby="about-build"]', buildId)
    }

    await navigate('practice/story')
    await text('h1', 'The South Dakota route')
    await button('Start trip')
    await button('Tap Empty parked car')
    await text('.feedback h2', metadata ? 'Incorrect' : 'Look at the driving clue again')
    await button('Try again')
    await button('Tap Person stepping out between the parked cars')
    await text('.feedback h2', 'Correct!')
    await command('POST', path + '/refresh', {})
    await text('.feedback h2', 'Correct!')
    const manualDetails = '.feedback .manual-source details'
    // Content inside a closed <details> is not rendered, so innerText is empty and images
    // never load. A React commit can close it again after the tap, so every read re-opens
    // it instead of opening once and trusting that state to survive.
    const inDisclosure = (description, expression, ...args) => waitFor(description, () => web(
      'const source = document.querySelector(arguments[0]); if (!source) return false; if (!source.open) source.querySelector("summary").click(); ' + expression,
      manualDetails, ...args,
    ))
    await inDisclosure(
      'manual passage text',
      'const quote = source.querySelector("blockquote"); return !!quote && quote.innerText.includes(arguments[1])',
      'Always be prepared to yield to pedestrians',
    )
    await inDisclosure(
      'manual figure loaded',
      'const image = source.querySelector("figure img"); return !!image && image.complete && image.naturalWidth > 0',
    )

    await button('Next decision')
    await button('The car on the right')
    await text('.feedback h2', 'Correct!')
    await button('Next decision')
    await button('Tap Child walking behind the car')
    await button('Finish trip')
    await button('Add route patch')
    await text('h1', 'Library route patch')
    await button('Skip reveal')
    await text('h1', 'The South Dakota route')
    await text('li', 'Library route patch')
    await text('p', 'Available now')

    await navigate('learn/manual/35')
    await text('h1', 'Read the full manual')
    await text('.manual-page', 'Yield Sign')
    await navigate('today')
    await button('Start studying')
    await text('h1', 'STOP')
    await button('Next concept')
    await text('h1', 'YIELD')
    await button('Save and exit')
    await command('POST', path + '/refresh', {})
    await button('Resume activity')
    await text('h1', 'YIELD')
    // Back-to-back taps on the same label is exactly where a lost tap hides: the card
    // re-renders, the second tap lands on the detached node, and the run stalls one
    // concept behind. Wait for the counter to move instead of tapping twice blind.
    await tapUntil('Next concept', 'the lesson to leave concept 2', () => web(
      'return !Array.from(document.querySelectorAll(".lesson-card .source")).some(node => node.innerText.includes("Concept 2 of 4"))',
    ))
    await tapUntil('Next concept', 'the group check button', () => web(
      'return Array.from(document.querySelectorAll("button")).some(node => node.innerText.includes("Start the group check"))',
    ))
    await button('Start the group check (4 questions)')
    await text('.session-top', 'Check 1 of 4')
    await button('Stop completely and yield before proceeding')
    await text('.feedback h2', 'Correct!')

    console.log('iOS Safari passed: secure context, service worker, Today artwork, flashcard reveal and resume, answer feedback, manual passage and figure, persistence after reload, route unlock and grouped lesson resume.')
    if (summary) await writeFile(summary, 'Road Ready SD passed the iPhone 16 Safari smoke test on iOS 18.5.\n', { flag: 'a' })
  } finally {
    try {
      const png = await command('GET', path + '/screenshot')
      await writeFile(join(reportDir, 'safari.png'), Buffer.from(png, 'base64'))
    } catch (error) { console.warn('Safari screenshot unavailable:', error.message) }
    await command('DELETE', path).catch(error => console.warn('Safari session cleanup failed:', error.message))
  }
}

await verifySafari()
