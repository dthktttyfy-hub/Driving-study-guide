import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { bingoLines, dealBingo, pickTile } from '../src/arcade/logic/bingo.ts'
import { dealOdd } from '../src/arcade/logic/odd.ts'
import { dealCases, guess, nextCase, startDetective, takeHint } from '../src/arcade/logic/detective.ts'
import { dealSort, fileCard } from '../src/arcade/logic/sort.ts'
import { chainLength, clearEntry, continueChain, dealChain, hideChain, tapSign, undoTap } from '../src/arcade/logic/chain.ts'
import {
  addStop, answerStop, removeStop, routeScenes, routeStops, stampedStops, startRoute,
} from '../src/arcade/logic/route.ts'
import {
  advanceDuel, answerDuel, currentPlayer, duelScores, matchScenes, ready, rematch, startDuel,
} from '../src/arcade/logic/duel.ts'
import { answerWager, decisions as wagerDecisions, lockStake, nextWager, startWager } from '../src/arcade/logic/wager.ts'
import { answerRally, continueRally, startRally } from '../src/arcade/logic/rally.ts'
import {
  answerGhost, cumulative, decisions as ghostDecisions, raceGhost, raceResult, resetGhost, startGhost,
} from '../src/arcade/logic/ghost.ts'
import {
  categoryOf, clashes, meaningPool, oddWarningSigns, regulatorySigns, warningSigns,
} from '../src/arcade/sign-pools.ts'

const evidence = JSON.parse(readFileSync(new URL('../src/curriculum/manual-evidence.json', import.meta.url), 'utf8'))
const figures = JSON.parse(readFileSync(new URL('../src/curriculum/manual-figures.json', import.meta.url), 'utf8'))

test('bingo lines are three rows, three columns and both diagonals', () => {
  assert.deepEqual(bingoLines, [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6],
  ])
})

test('bingo deals nine distinct, clash-free signs and repeats its clue order', () => {
  const state = dealBingo('bingo-deal')
  assert.deepEqual(dealBingo('bingo-deal'), state)
  assert.equal(state.board.length, 9)
  assert.equal(new Set(state.board).size, 9)
  assert.deepEqual([...state.clues].sort(), [...state.board].sort())
  for (const id of state.board) assert.ok(meaningPool.includes(id))
  for (let first = 0; first < state.board.length; first++) {
    for (let second = first + 1; second < state.board.length; second++) {
      assert.equal(clashes(state.board[first], state.board[second]), false)
    }
  }
})

test('bingo marks wrong picks, stamps matches and resets the warning after a match', () => {
  const state = dealBingo('bingo-picks')
  assert.strictEqual(pickTile(state, -1), state)
  assert.strictEqual(pickTile(state, 9), state)
  const wrongTile = state.board.findIndex(id => id !== state.clues[0])
  const wrong = pickTile(state, wrongTile)
  assert.notStrictEqual(wrong, state)
  assert.equal(wrong.wrong, wrongTile)
  assert.deepEqual(wrong.stamped, [])

  const tile = state.board.findIndex(id => id === state.clues[0])
  const stamped = pickTile(wrong, tile)
  assert.deepEqual(stamped.stamped, [tile])
  assert.equal(stamped.wrong, null)
  assert.strictEqual(pickTile(stamped, tile), stamped)
})

test('bingo counts both diagonals once and ignores a finished board', () => {
  const board = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i']
  let state = { board, clues: ['a', 'e', 'i', 'c', 'g', 'b', 'd', 'f', 'h'], stamped: [], lines: [], wrong: null }
  for (const clue of state.clues.slice(0, 3)) state = pickTile(state, board.indexOf(clue))
  assert.deepEqual(state.lines, [6])
  for (const clue of state.clues.slice(3, 5)) state = pickTile(state, board.indexOf(clue))
  assert.deepEqual(state.lines, [6, 7])
  for (const clue of state.clues.slice(5)) state = pickTile(state, board.indexOf(clue))
  assert.deepEqual([...state.lines].sort((a, b) => a - b), [0, 1, 2, 3, 4, 5, 6, 7])
  assert.equal(new Set(state.lines).size, 8)
  assert.strictEqual(pickTile(state, 0), state)
})

test('odd rounds cover every outsider slot and never repeat a sign', () => {
  const outsiders = new Set()
  for (let round = 0; round < 200; round++) {
    const state = dealOdd('odd-' + round)
    assert.equal(state.length, 4)
    assert.deepEqual(state.map(round => round.outsider).sort((a, b) => a - b), [0, 1, 2, 3])
    for (const result of state) outsiders.add(result.outsider)
    const signs = state.flatMap(result => result.signs)
    assert.equal(signs.length, 16)
    assert.equal(new Set(signs).size, 16)
    assert.equal(state.filter(result => result.majority === 'warning').length, 2)
    assert.equal(state.filter(result => result.majority === 'regulatory').length, 2)

    for (const result of state) {
      assert.equal(result.signs.length, 4)
      assert.equal(result.signs.filter(id => categoryOf(id) === result.majority).length, 3)
      assert.notEqual(categoryOf(result.signs[result.outsider]), result.majority)
      for (const id of result.signs) {
        if (categoryOf(id) === 'warning') assert.ok(oddWarningSigns.includes(id))
        else assert.ok(regulatorySigns.includes(id))
      }
    }
  }
  assert.deepEqual([...outsiders].sort((a, b) => a - b), [0, 1, 2, 3])
  assert.deepEqual(dealOdd('odd-repeat'), dealOdd('odd-repeat'))
})

test('detective cases hold distinct targets, both categories and clash-free choices', () => {
  const cases = dealCases('detective-deal')
  assert.equal(cases.length, 5)
  assert.equal(new Set(cases.map(item => item.target)).size, 5)
  const categories = cases.map(item => categoryOf(item.target))
  assert.ok(categories.includes('warning'))
  assert.ok(categories.includes('regulatory'))

  for (const item of cases) {
    assert.equal(item.choices.length, 3)
    assert.equal(new Set(item.choices).size, 3)
    assert.ok(item.choices.includes(item.target))
    const targetCategory = categoryOf(item.target)
    assert.equal(item.choices.filter(id => categoryOf(id) === targetCategory).length, 2)
    for (let first = 0; first < item.choices.length; first++) {
      for (let second = first + 1; second < item.choices.length; second++) {
        assert.equal(clashes(item.choices[first], item.choices[second]), false)
      }
    }
  }
  assert.deepEqual(dealCases('detective-deal'), cases)
})

test('detective never deals the same sign twice in a case', () => {
  for (let game = 0; game < 500; game++) {
    for (const item of dealCases('detective-' + game)) assert.equal(new Set(item.choices).size, 3, 'game ' + game)
  }
})

test('detective uses every hint level, scores once and advances between cases', () => {
  for (const hints of [0, 1, 2]) {
    let state = startDetective('detective-stars')
    for (let hint = 0; hint < hints; hint++) state = takeHint(state)
    assert.equal(state.hints, hints)
    state = guess(state, state.cases[0].target)
    assert.deepEqual(state.stars, [3 - hints])
  }

  let state = startDetective('detective-hints')
  state = takeHint(state)
  state = takeHint(state)
  assert.equal(state.hints, 2)
  assert.strictEqual(takeHint(state), state)
  const answered = guess(state, state.cases[0].target)
  assert.strictEqual(guess(answered, state.cases[0].target), answered)
  assert.strictEqual(takeHint(answered), answered)
  const early = startDetective('detective-early')
  assert.strictEqual(nextCase(early), early)

  let wrong = startDetective('detective-wrong')
  const miss = wrong.cases[0].choices.find(id => id !== wrong.cases[0].target)
  wrong = guess(wrong, miss)
  assert.deepEqual(wrong.stars, [0])
  const foreign = startDetective('detective-foreign')
  assert.strictEqual(guess(foreign, 'not-a-sign'), foreign)

  let advanced = startDetective('detective-next')
  advanced = guess(advanced, advanced.cases[0].target)
  advanced = nextCase(advanced)
  assert.equal(advanced.index, 1)
  assert.equal(advanced.hints, 0)
  assert.equal(advanced.answer, null)
  assert.deepEqual(advanced.stars, [3])

  let finished = startDetective('detective-finish')
  while (finished.index < finished.cases.length) {
    finished = guess(finished, finished.cases[finished.index].target)
    finished = nextCase(finished)
  }
  assert.equal(finished.index, finished.cases.length)
  assert.deepEqual(finished.stars, [3, 3, 3, 3, 3])
  assert.strictEqual(nextCase(finished), finished)
  assert.strictEqual(guess(finished, 'not-a-sign'), finished)
})

test('sort deals six cards as three of each category', () => {
  const state = dealSort('sort-deal')
  assert.deepEqual(dealSort('sort-deal'), state)
  assert.equal(state.queue.length, 6)
  assert.equal(new Set(state.queue).size, 6)
  assert.equal(state.queue.filter(id => categoryOf(id) === 'warning').length, 3)
  assert.equal(state.queue.filter(id => categoryOf(id) === 'regulatory').length, 3)
})

test('sort files a card once and returns a mistake to the back', () => {
  const state = dealSort('sort-picks')
  const head = state.queue[0]
  const good = fileCard(state, categoryOf(head))
  assert.deepEqual(good.filed, [head])
  assert.deepEqual(good.queue, state.queue.slice(1))
  assert.deepEqual(good.last, { id: head, correct: true })
  assert.equal(good.misses, 0)

  const wrongBin = categoryOf(head) === 'warning' ? 'regulatory' : 'warning'
  const miss = fileCard(state, wrongBin)
  assert.deepEqual(miss.filed, [])
  assert.deepEqual(miss.queue, [...state.queue.slice(1), head])
  assert.deepEqual(miss.last, { id: head, correct: false })
  assert.equal(miss.misses, 1)
})

test('sort eventually files all six cards exactly once after mistakes', () => {
  let state = dealSort('sort-mistakes')
  const source = [...state.queue]
  state = fileCard(state, categoryOf(state.queue[0]) === 'warning' ? 'regulatory' : 'warning')
  assert.equal(state.misses, 1)
  assert.equal(state.queue[0], source[1])
  while (state.queue.length > 0) state = fileCard(state, categoryOf(state.queue[0]))
  assert.equal(state.filed.length, 6)
  assert.equal(new Set(state.filed).size, 6)
  assert.deepEqual([...state.filed].sort(), [...source].sort())
  assert.strictEqual(fileCard(state, 'warning'), state)
})

test('chain deals a repeated, clash-free sequence without three in a row', () => {
  const state = dealChain('chain-deal')
  assert.deepEqual(dealChain('chain-deal'), state)
  assert.equal(state.palette.length, 4)
  assert.equal(new Set(state.palette).size, 4)
  for (let first = 0; first < state.palette.length; first++) {
    for (let second = first + 1; second < state.palette.length; second++) {
      assert.equal(clashes(state.palette[first], state.palette[second]), false)
    }
  }
  assert.equal(state.sequence.length, 5)
  assert.ok(state.sequence.every(id => state.palette.includes(id)))
  assert.ok(new Set(state.sequence).size < state.sequence.length)
  for (let index = 2; index < state.sequence.length; index++) {
    assert.equal(
      state.sequence[index] === state.sequence[index - 1] && state.sequence[index - 1] === state.sequence[index - 2],
      false,
    )
  }
  for (let round = 0; round < 4; round++) assert.equal(chainLength({ ...state, round }), round + 2)
})

test('chain watches, repeats, undoes, retries and completes a perfect run', () => {
  const state = dealChain('chain-play')
  const repeat = hideChain(state)
  assert.equal(repeat.phase, 'repeat')
  assert.deepEqual(repeat.entry, [])
  assert.strictEqual(hideChain(repeat), repeat)
  assert.strictEqual(tapSign(state, state.palette[0]), state)
  assert.strictEqual(tapSign(repeat, 'not-a-sign'), repeat)

  let retries = repeat
  for (let attempt = 1; attempt <= 2; attempt++) {
    retries = tapSign(retries, retries.sequence[0])
    const bad = retries.palette.find(id => id !== retries.sequence[1])
    retries = tapSign(retries, bad)
    assert.equal(retries.phase, 'wrong')
    assert.equal(retries.retries, attempt)
    retries = continueChain(retries)
    assert.equal(retries.phase, 'watch')
    assert.equal(retries.round, 0)
    assert.deepEqual(retries.entry, [])
    retries = hideChain(retries)
  }

  const partial = tapSign(repeat, repeat.palette[0])
  assert.deepEqual(undoTap(partial).entry, [])
  assert.deepEqual(clearEntry(partial).entry, [])
  assert.strictEqual(undoTap(repeat), repeat)
  assert.strictEqual(clearEntry(repeat), repeat)

  let perfect = dealChain('chain-perfect')
  for (let round = 0; round < 4; round++) {
    assert.equal(perfect.round, round)
    assert.equal(perfect.phase, 'watch')
    perfect = hideChain(perfect)
    for (const id of perfect.sequence.slice(0, chainLength(perfect))) perfect = tapSign(perfect, id)
    assert.equal(perfect.phase, 'right')
    assert.equal(perfect.retries, 0)
    perfect = continueChain(perfect)
  }
  assert.equal(perfect.phase, 'done')
  assert.strictEqual(continueChain(perfect), perfect)
})

test('route stops have the expected trips and answer in stop order', () => {
  assert.deepEqual(routeStops.map(stop => stop.id), ['town', 'prairie', 'badlands'])
  assert.deepEqual(routeStops.map(stop => stop.scenes), [
    ['library-crosswalk', 'library-backup'],
    ['prairie-deer', 'prairie-pass'],
    ['badlands-fog', 'badlands-wet'],
  ])
  assert.deepEqual(startRoute(), { stops: [], answers: [] })
})

test('route takes at most two distinct stops before answering and keeps scene order', () => {
  let state = startRoute()
  state = addStop(state, 'town')
  assert.deepEqual(routeScenes(state), [])
  assert.strictEqual(addStop(state, 'unknown'), state)
  state = addStop(state, 'town')
  state = addStop(state, 'prairie')
  assert.deepEqual(state.stops, ['town', 'prairie'])
  assert.strictEqual(addStop(state, 'badlands'), state)
  assert.deepEqual(routeScenes(state), ['library-crosswalk', 'library-backup', 'prairie-deer', 'prairie-pass'])
  assert.equal(new Set(routeScenes(state)).size, routeScenes(state).length)

  const reversed = addStop(addStop(startRoute(), 'prairie'), 'town')
  assert.deepEqual(routeScenes(reversed), ['prairie-deer', 'prairie-pass', 'library-crosswalk', 'library-backup'])
  assert.deepEqual(removeStop(state, 'town').stops, ['prairie'])
  assert.deepEqual(routeScenes(removeStop(state, 'town')), [])
  assert.strictEqual(removeStop(state, 'badlands'), state)
})

test('route answers only the current scene, stamps each completed stop and locks the route', () => {
  let state = addStop(addStop(startRoute(), 'town'), 'prairie')
  assert.strictEqual(answerStop(state, 0, 1), state)
  const empty = startRoute()
  assert.strictEqual(answerStop(empty, 0, 0), empty)

  state = answerStop(state, 1, 0)
  state = answerStop(state, 0, 1)
  assert.deepEqual(state.answers, [1, 0])
  assert.deepEqual(stampedStops(state), ['town'])
  state = answerStop(state, 2, 2)
  state = answerStop(state, 3, 3)
  assert.deepEqual(stampedStops(state), ['town', 'prairie'])
  assert.strictEqual(answerStop(state, 0, 4), state)
  assert.strictEqual(removeStop(state, 'town'), state)
  assert.strictEqual(addStop(state, 'badlands'), state)
})

const duelScenes = ['scene-0', 'scene-1', 'scene-2', 'scene-3', 'scene-4', 'scene-5', 'scene-6', 'scene-7']

const playDuel = (start, choices) => {
  let state = start
  for (const choice of choices) {
    if (state.phase === 'handoff') state = ready(state)
    state = answerDuel(state, choice)
    state = advanceDuel(state)
  }
  return state
}

test('duel shuffles all scenes, wraps its six-scene matches and names the current player', () => {
  const state = startDuel(duelScenes, 'duel-start')
  assert.deepEqual([...state.order].sort(), [...duelScenes].sort())
  assert.equal(state.phase, 'handoff')
  assert.equal(state.step, 0)
  assert.deepEqual(state.answers, [])
  assert.deepEqual(matchScenes(state), state.order.slice(0, 6))

  const short = startDuel(['a', 'b', 'c', 'd'], 'duel-wrap')
  assert.deepEqual(matchScenes(short), [...short.order, short.order[0], short.order[1]])

  let turn = ready(state)
  for (let decision = 0; decision < 3; decision++) {
    assert.equal(currentPlayer(turn), state.starter)
    turn = advanceDuel(answerDuel(turn, 1))
  }
  assert.equal(turn.phase, 'handoff')
  assert.equal(turn.step, 3)
  assert.notEqual(currentPlayer(turn), state.starter)
  turn = ready(turn)
  assert.equal(currentPlayer(turn), state.starter === 0 ? 1 : 0)
})

test('duel ignores wrong-phase actions and isolates a tie, win, loss and rematch', () => {
  const fresh = startDuel(duelScenes, 'duel-guards')
  assert.strictEqual(answerDuel(fresh, 0), fresh)
  assert.strictEqual(advanceDuel(fresh), fresh)
  const answering = ready(fresh)
  assert.strictEqual(ready(answering), answering)
  const feedback = answerDuel(answering, 0)
  assert.strictEqual(answerDuel(feedback, 1), feedback)
  assert.strictEqual(rematch(fresh), fresh)

  const tie = playDuel(startDuel(duelScenes, 'duel-tie'), [0, 1, 1, 0, 1, 1])
  assert.equal(tie.phase, 'done')
  assert.equal(tie.step, 5)
  assert.deepEqual(duelScores(tie), [1, 1])

  const winStart = startDuel(duelScenes, 'duel-win')
  const win = playDuel(winStart, [0, 0, 0, 1, 1, 1])
  assert.equal(win.phase, 'done')
  const winScores = duelScores(win)
  assert.equal(winScores[winStart.starter], 3)
  assert.equal(winScores[winStart.starter === 0 ? 1 : 0], 0)

  const lossStart = startDuel(duelScenes, 'duel-loss')
  const loss = playDuel(lossStart, [1, 1, 1, 0, 0, 0])
  const lossScores = duelScores(loss)
  assert.equal(lossScores[lossStart.starter], 0)
  assert.equal(lossScores[lossStart.starter === 0 ? 1 : 0], 3)

  const rematched = rematch(win)
  assert.equal(rematched.match, win.match + 1)
  assert.equal(rematched.starter, winStart.starter === 0 ? 1 : 0)
  assert.equal(rematched.phase, 'handoff')
  assert.equal(rematched.step, 0)
  assert.deepEqual(rematched.answers, [])
  assert.deepEqual(duelScores(rematched), [0, 0])
  assert.deepEqual(
    matchScenes(rematched),
    Array.from({ length: 6 }, (_, index) => rematched.order[(rematched.match * 6 + index) % rematched.order.length]),
  )
})

test('duel gives each player prompts new to them for four matches in a row', () => {
  const twelve = Array.from({ length: 12 }, (_, index) => 'scene-' + index)
  let state = startDuel(twelve, 'duel-unseen')
  const seen = [new Set(), new Set()]
  for (let match = 0; match < 4; match++) {
    const scenes = matchScenes(state)
    assert.equal(new Set(scenes).size, 6)
    scenes.forEach((id, index) => {
      const player = currentPlayer({ ...state, step: index })
      assert.equal(seen[player].has(id), false, 'match ' + match)
      seen[player].add(id)
    })
    state = rematch(playDuel(state, [0, 0, 0, 0, 0, 0]))
  }
  assert.deepEqual(seen.map(ids => ids.size), [12, 12])
})

test('wager locks once, doubles bold stakes, floors stars and ignores repeats', () => {
  const start = startWager()
  assert.deepEqual(start, { index: 0, stake: null, answer: null, stars: 0 })
  assert.equal(wagerDecisions, 5)
  assert.strictEqual(answerWager(start, 0), start)

  const steady = lockStake(start, 'steady')
  assert.strictEqual(lockStake(steady, 'bold'), steady)
  assert.equal(answerWager(steady, 0).stars, 1)
  assert.equal(answerWager(steady, 1).stars, 0)

  const bold = lockStake(start, 'bold')
  assert.equal(answerWager(bold, 0).stars, 2)
  assert.equal(answerWager(bold, 1).stars, 0)

  const earned = nextWager(answerWager(lockStake(start, 'steady'), 0))
  assert.equal(earned.stars, 1)
  assert.equal(answerWager(lockStake(earned, 'bold'), 1).stars, 0)

  const answered = answerWager(bold, 0)
  assert.strictEqual(answerWager(answered, 0), answered)
  assert.strictEqual(nextWager(start), start)
  const next = nextWager(answered)
  assert.equal(next.index, 1)
  assert.equal(next.stake, null)
  assert.equal(next.answer, null)
  assert.strictEqual(nextWager(next), next)

  let finished = startWager()
  for (let round = 0; round < wagerDecisions; round++) {
    finished = nextWager(answerWager(lockStake(finished, 'steady'), 0))
  }
  assert.equal(finished.index, 5)
  assert.equal(finished.stars, 5)
  assert.strictEqual(lockStake(finished, 'bold'), finished)
  assert.strictEqual(answerWager(finished, 0), finished)
  assert.strictEqual(nextWager(finished), finished)
})

test('rally counts repeated misses, keeps the same traveler moving and answers once', () => {
  let state = startRally()
  assert.deepEqual(state, { queue: [0, 1, 2], misses: [0, 0, 0], rescued: [], attempts: 0, last: null })
  state = answerRally(state, 1)
  assert.deepEqual(state.queue, [1, 2, 0])
  assert.deepEqual(state.misses, [1, 0, 0])
  assert.deepEqual(state.rescued, [])
  assert.equal(state.attempts, 1)
  assert.deepEqual(state.last, { traveler: 0, correct: false })
  assert.strictEqual(answerRally(state, 0), state)
  state = continueRally(state)
  assert.equal(state.last, null)
  assert.strictEqual(continueRally(state), state)

  let repeated = startRally()
  for (let miss = 0; miss < 3; miss++) {
    repeated = answerRally(repeated, 1)
    repeated = continueRally(repeated)
  }
  assert.deepEqual(repeated.misses, [1, 1, 1])
  assert.deepEqual(repeated.queue, [0, 1, 2])
  repeated = answerRally(repeated, 1)
  assert.equal(repeated.misses[0], 2)
  assert.equal(repeated.attempts, 4)
})

test('rally rescues exactly three travelers and then ignores more answers', () => {
  let state = startRally()
  while (state.queue.length > 0) {
    state = answerRally(state, 0)
    assert.equal(state.last.correct, true)
    state = continueRally(state)
  }
  assert.deepEqual(state.rescued, [0, 1, 2])
  assert.deepEqual(state.misses, [0, 0, 0])
  assert.equal(state.attempts, 3)
  assert.strictEqual(answerRally(state, 0), state)
})

const runGhost = choices => {
  let state = startGhost()
  choices.forEach((choice, index) => { state = answerGhost(state, choice, index) })
  return state
}

test('ghost records a five-decision run and races only after it is full', () => {
  assert.equal(ghostDecisions, 5)
  const fresh = startGhost()
  assert.deepEqual(fresh, { run: [], previous: null })
  assert.strictEqual(answerGhost(fresh, 0, 1), fresh)
  const full = runGhost([0, 1, 0, 0, 0])
  assert.deepEqual(full.run, [0, 1, 0, 0, 0])
  assert.strictEqual(answerGhost(full, 0, 5), full)
  assert.strictEqual(raceGhost(fresh), fresh)
  const raced = raceGhost(full)
  assert.deepEqual(raced.previous, full.run)
  assert.deepEqual(raced.run, [])
  assert.strictEqual(raceGhost(raced), raced)
  assert.deepEqual(cumulative([0, 1, 0, 0]), [1, 1, 2, 3])
  assert.deepEqual(cumulative([]), [])
})

test('ghost reports tie, win, loss, and reset clears both runs', () => {
  const tie = raceGhost(runGhost([0, 1, 0, 1, 0]))
  assert.equal(raceResult(tie), null)
  const tied = runGhost([0, 1, 0, 1, 0])
  assert.equal(raceResult({ ...tie, run: tied.run }), 'tie')

  const won = runGhost([0, 0, 0, 0, 1])
  assert.equal(raceResult({ ...tie, run: won.run }), 'win')
  const lost = runGhost([0, 0, 1, 1, 1])
  assert.equal(raceResult({ ...tie, run: lost.run }), 'loss')

  assert.equal(raceResult({ ...runGhost([0, 0, 0, 0, 0]), previous: null }), null)
  assert.deepEqual(resetGhost(), { run: [], previous: null })
})

test('sign pools match the manual evidence and figure descriptions', () => {
  for (const id of warningSigns) {
    assert.ok((evidence[id] ?? []).some(entry => entry.section === 'Warning Signs'), id)
    // The school crossing sign is the manual's five-sided (pentagon) sign, not a diamond.
    assert.match(figures[id].alt, id === 'school-crossing-sign' ? /yellow-green five-sided/i : /yellow(-green)? diamond/i, id)
  }
  for (const id of regulatorySigns) {
    assert.ok((evidence[id] ?? []).some(entry => entry.section === 'Regulatory Signs'), id)
    assert.match(figures[id].alt, /^(Vertical )?white/i, id)
  }
  for (const id of oddWarningSigns) {
    assert.doesNotMatch(figures[id].alt, /Fluorescent/i, id)
  }
})
