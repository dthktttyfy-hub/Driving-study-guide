import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { performance } from 'node:perf_hooks'
import test from 'node:test'
import {
  attemptKind, attemptLevel, buildPool, composeFullExam, composeSectionExam, filterAttempts, fullExamLength,
  historyStats, nextLevel, percentLabel, poolBySection, recommendSections, rotatingSlots, sectionsPerFullExam,
} from '../src/study/exam-core.ts'
import { indexPlacements, selectFigures } from '../src/curriculum/placements.ts'
import { emptyProgress, sectionCounts } from '../src/state/model.ts'

const content = JSON.parse(readFileSync(new URL('../src/curriculum/content.json', import.meta.url), 'utf8'))
const evidence = JSON.parse(readFileSync(new URL('../src/curriculum/manual-evidence.json', import.meta.url), 'utf8'))
const placements = JSON.parse(readFileSync(new URL('../src/curriculum/manual-placements.json', import.meta.url), 'utf8')).placements
const figures = JSON.parse(readFileSync(new URL('../src/curriculum/manual-figures.json', import.meta.url), 'utf8'))
const printedReview = JSON.parse(readFileSync(new URL('../src/curriculum/knowledge-check.json', import.meta.url), 'utf8'))
const sections = content.sections
// The same mapping the app uses: every objective is scored by its reserved
// variant or its source-backed practice question.
const pool = buildPool(content.concepts, sections)
const byId = new Map(pool.map(entry => [entry.concept.id, entry]))

const attemptsFor = (items, round = 0, sessionId = 'seed-' + round) =>
  items.map((item, index) => ({ ...item, sessionId, mode: 'exam', selected: 0, correct: true, at: 1745500000000 + round * 1000 + index }))
const progressWith = (attempts = []) => ({ ...emptyProgress(), attempts })
const completion = (overrides) => ({ id: 'c' + Math.random(), mode: 'exam', at: 1745500000000, score: 20, total: 25, ...overrides })

test('the pool maps every curriculum objective, not only the reserved variants', () => {
  const expected = {
    license: { total: 22, variant: 21 }, fitness: { total: 14, variant: 10 }, before: { total: 21, variant: 13 },
    basic: { total: 11, variant: 10 }, rules: { total: 89, variant: 18 }, general: { total: 37, variant: 18 },
    safe: { total: 23, variant: 17 }, emergencies: { total: 16, variant: 13 }, sharing: { total: 28, variant: 15 },
    special: { total: 12, variant: 7 },
  }
  assert.equal(pool.length, content.concepts.length, 'every concept is a pool objective')
  assert.equal(pool.length, 273)
  assert.equal(pool.filter(entry => entry.kind === 'variant').length, 142, 'the reserved variants')
  assert.equal(pool.filter(entry => entry.kind === 'practice').length, 131, 'the source-backed practice items')
  assert.deepEqual(pool.filter(entry => entry.concept.variant && entry.kind === 'practice').map(entry => entry.concept.id).sort(),
    ['divided-highway-begins', 'guide-signs', 'night-beams', 'rr-sign', 'sharp-curve-sign', 'warn-sign'])
  const bySection = poolBySection(pool, sections)
  for (const section of sections) {
    const entries = bySection.get(section.id)
    assert.equal(entries.length, expected[section.id].total, section.id + ' objective count')
    assert.equal(entries.filter(entry => entry.kind === 'variant').length, expected[section.id].variant, section.id + ' variant count')
    for (const entry of entries) {
      const question = entry.kind === 'variant' ? entry.concept.variant : entry.concept.practice
      assert(question.prompt.trim(), entry.concept.id + ' has a prompt')
      assert.equal(question.options.length, 3, entry.concept.id + ' options')
      assert.match(entry.source, /^\d+(-\d+)?(,\d+(-\d+)?)*$/, entry.concept.id + ' cites printed pages')
      assert(Array.isArray(evidence[entry.concept.id]) && evidence[entry.concept.id].length, entry.concept.id + ' has manual evidence')
    }
  }
  // A concept outside the printed sections fails the mapping instead of vanishing.
  assert.throws(() => buildPool([{ id: 'x', revision: 1, section: 'unknown', pages: '1' }], sections), /unknown section unknown/)
})

test('instructional figures reach a scored exam, a verified equivalent or the original printed review', () => {
  const index = indexPlacements(placements)
  const notRouted = []
  let checked = 0
  for (const placement of placements) {
    if (placement.status !== 'instructional' || !placement.concept || !placement.asset) continue
    checked++
    const entry = byId.get(placement.concept)
    assert(entry, placement.id + ' maps to a pool objective')
    const selected = selectFigures(index, figures, placement.concept, entry.kind)
    const figure = figures[placement.asset]
    if (!selected.includes(placement.asset) || !figure || (figure.review && !figure.question)) {
      notRouted.push(placement.id)
    }
    if (placement.item === 'review') {
      const question = printedReview.questions.find(row => row.n === placement.question)
      assert(question?.concepts.includes(placement.concept), placement.id)
      assert([...(question.optionFigures ?? []), question.figure?.file].includes(placement.asset + '.png'), placement.id)
    }
  }
  assert.equal(checked, 141, 'instructional placements')
  assert.deepEqual(notRouted, ['31.2', '68.1', '68.2'])
  // The audited equivalent keeps both figures: practice beside its practice
  // item, and the four-way-vertical beside the scored variant.
  assert(selectFigures(index, figures, 'equal-arrival', 'practice').includes('equal-arrival'))
  assert(selectFigures(index, figures, 'equal-arrival', 'variant').includes('four-way-vertical'))
  for (const id of ['divided-highway-begins', 'sharp-curve-sign']) {
    assert.equal(byId.get(id).kind, 'practice', id + ' asks the learner to interpret its sign')
    assert(selectFigures(index, figures, id, 'practice').includes(id))
  }
})

test('a figure-dependent scored item routes its crop for interpretation', () => {
  const index = indexPlacements(placements)
  const entry = byId.get('downhill-parking')
  assert.equal(entry.kind, 'practice', 'the objective has no reserved variant')
  const questionFigures = selectFigures(index, figures, entry.concept.id, entry.kind).filter(id => figures[id].question)
  assert(questionFigures.length, 'the scored item shows an unannotated figure beside the question')
  assert(questionFigures.every(id => figures[id].question))
  assert(!entry.concept.variant, 'the review resolves the practice item, not a variant')
})

test('a full exam is 25 unique questions with two from every section', () => {
  const { items, sectionOf } = composeFullExam(pool, progressWith(), sections)
  assert.equal(items.length, fullExamLength)
  assert.equal(sectionOf.length, items.length)
  assert.equal(new Set(items.map(item => item.conceptId)).size, items.length, 'unique objectives within a run')
  for (const item of items) {
    const entry = byId.get(item.conceptId)
    assert.equal(item.kind, entry.kind, item.conceptId + ' is scored by its own item')
  }
  const counts = {}
  for (const section of sectionOf) counts[section] = (counts[section] ?? 0) + 1
  assert.deepEqual(Object.keys(counts).sort(), sections.map(section => section.id).sort(), 'all ten sections are tested')
  for (const section of sections) assert(counts[section.id] >= 2, section.id + ' has two questions')
  assert.equal(sections.filter(section => counts[section.id] === 3).length, 5, 'five rotating slots in distinct sections')
})

test('the rotating slots prefer unseen objectives and the pool cycles every one', () => {
  const first = composeFullExam(pool, progressWith(), sections)
  const second = composeFullExam(pool, progressWith(attemptsFor(first.items, 0)), sections)
  const firstIds = new Set(first.items.map(item => item.conceptId))
  assert(second.items.some(item => !firstIds.has(item.conceptId)), 'the next attempt rotates to unseen questions')
  assert(second.items.every(item => !firstIds.has(item.conceptId)), 'the whole second attempt prefers unseen objectives')

  // Everyone has seen the first two attempts here, so the third must still prefer the unseen pool.
  const third = composeFullExam(pool, progressWith([...attemptsFor(first.items, 0), ...attemptsFor(second.items, 1)]), sections)
  const seen = new Set([...first.items, ...second.items].map(item => item.conceptId))
  assert(third.items.every(item => !seen.has(item.conceptId)), 'the rotation keeps preferring unseen objectives until the pool cycles')

  // Draw exams until the whole real pool has appeared once. Dense sections
  // (rules, 89 objectives) take the longest at up to three slots per exam.
  let attempts = []
  const covered = new Set()
  let runs = 0
  while (covered.size < pool.length && runs < 40) {
    const exam = composeFullExam(pool, progressWith(attempts), sections)
    assert.equal(new Set(exam.items.map(item => item.conceptId)).size, 25)
    for (const item of exam.items) covered.add(item.conceptId)
    attempts = attempts.concat(attemptsFor(exam.items, runs))
    runs++
  }
  assert.equal(covered.size, pool.length, 'every objective appears in a full exam within the cycle')
  assert(runs <= 32, 'the full 273-objective pool cycles within thirty-two attempts')
})

test('a section test samples up to ten distinct objectives from its section', () => {
  const rules = pool.filter(entry => entry.concept.section === 'rules')
  const first = composeSectionExam(rules, progressWith())
  assert.equal(first.items.length, 10)
  assert(first.sectionOf.every(section => section === 'rules'))
  assert.equal(new Set(first.items.map(item => item.conceptId)).size, 10)
  const second = composeSectionExam(rules, progressWith(attemptsFor(first.items, 0)), 10)
  const firstIds = new Set(first.items.map(item => item.conceptId))
  assert(second.items.every(item => !firstIds.has(item.conceptId)), 'the retake rotates to unseen questions')
  const third = composeSectionExam(rules, progressWith([...attemptsFor(first.items, 0), ...attemptsFor(second.items, 1)]), 10)
  const seen = new Set([...first.items, ...second.items].map(item => item.conceptId))
  assert(third.items.every(item => !seen.has(item.conceptId)), 'the third attempt still prefers the unseen rules objectives')

  // Every section is large enough to fill a ten-question test.
  for (const section of sections) {
    const entries = pool.filter(entry => entry.concept.section === section.id)
    assert(entries.length >= 10, section.id + ' fills a ten-question test')
  }

  // A smaller pool uses the whole section and cycles it on the retake.
  const small = rules.slice(0, 6)
  const whole = composeSectionExam(small, progressWith())
  assert.equal(whole.items.length, 6, 'a smaller pool uses the whole section')
  const retake = composeSectionExam(small, progressWith(attemptsFor(whole.items, 0)), 10)
  assert.deepEqual(retake.items.map(item => item.conceptId).sort(), whole.items.map(item => item.conceptId).sort(), 'the small pool cycles on the retake')
})

test('the generator fails loudly when the content is insufficient', () => {
  const thin = pool.filter(entry => entry.concept.section !== 'special')
  assert.throws(() => composeFullExam(thin, progressWith(), sections), /at least 2 questions in Special Driving Situations/)
  const twoPerSection = sections.flatMap(section => pool.filter(entry => entry.concept.section === section.id).slice(0, 2))
  assert.equal(twoPerSection.length, 20)
  assert.throws(() => composeFullExam(twoPerSection, progressWith(), sections), /at least 25 questions/)
  // 26 questions with two in every section, but only one section can supply a
  // rotating slot: the full exam cannot reach 25 unique questions.
  const lopsided = sections.flatMap((section, index) => pool.filter(entry => entry.concept.section === section.id).slice(0, index === sections.length - 1 ? 8 : 2))
  assert.equal(lopsided.length, 26)
  assert.throws(() => composeFullExam(lopsided, progressWith(), sections), /rotating slots/)
  assert.throws(() => composeSectionExam([], progressWith()), /no questions/)
})

test('levels follow the exact fraction at every boundary', () => {
  const level = (score, total) => attemptLevel(score, total).label
  assert.equal(level(0, 25), 'Explorer')
  assert.equal(level(14, 25), 'Explorer')
  assert.equal(level(15, 25), 'Building Skills')
  assert.equal(level(19, 25), 'Building Skills')
  assert.equal(level(20, 25), 'Proficient')
  assert.equal(level(24, 25), 'Proficient')
  assert.equal(level(25, 25), 'Master')
  assert.equal(level(2, 3), 'Building Skills')
  assert.equal(level(1, 2), 'Explorer')
  assert.equal(level(4, 5), 'Proficient')
  assert.equal(level(1, 1), 'Master')
  assert.equal(level(0, 0), 'Explorer')
})

test('the next level is shown in correct answers', () => {
  assert.deepEqual(nextLevel(19, 25), { needed: 1, label: 'Proficient' })
  assert.deepEqual(nextLevel(14, 25), { needed: 1, label: 'Building Skills' })
  assert.deepEqual(nextLevel(10, 25), { needed: 5, label: 'Building Skills' })
  assert.deepEqual(nextLevel(0, 25), { needed: 15, label: 'Building Skills' })
  assert.deepEqual(nextLevel(24, 25), { needed: 1, label: 'Master' })
  assert.deepEqual(nextLevel(3, 5), { needed: 1, label: 'Proficient' })
  assert.equal(nextLevel(25, 25), undefined)
})

test('percent labels round to one decimal but never round the level', () => {
  assert.equal(percentLabel(19, 25), '76%')
  assert.equal(percentLabel(2, 3), '66.7%')
  assert.equal(percentLabel(1, 3), '33.3%')
  assert.equal(percentLabel(0, 7), '0%')
  assert.equal(percentLabel(7, 7), '100%')
})

test('recommendations rank the weakest sections and cap at three', () => {
  const counts = {
    rules: { correct: 1, total: 2 },
    safe: { correct: 1, total: 2 },
    sharing: { correct: 0, total: 2 },
    license: { correct: 2, total: 2 },
    general: { correct: 1, total: 2 },
  }
  const recommended = recommendSections(counts, sections)
  assert.equal(recommended.length, 3)
  assert.deepEqual(recommended.map(row => row.section.id), ['sharing', 'rules', 'general'], 'accuracy, then misses, then printed order')
  assert.deepEqual(recommended[0], { section: sections.find(section => section.id === 'sharing'), correct: 0, total: 2, accuracy: 0 })
  assert.deepEqual(recommendSections({ license: { correct: 2, total: 2 } }, sections), [], 'a perfect attempt recommends nothing')
  const tie = recommendSections({ special: { correct: 1, total: 2 }, license: { correct: 1, total: 2 } }, sections)
  assert.deepEqual(tie.map(row => row.section.id), ['license', 'special'], 'ties break in printed order')
  // An imperfect section test recommends its own section first, so its link must reopen it.
  const own = recommendSections({ rules: { correct: 3, total: 10 } }, sections)
  assert.deepEqual(own.map(row => row.section.id), ['rules'])
  assert.deepEqual(own[0], { section: sections.find(section => section.id === 'rules'), correct: 3, total: 10, accuracy: 0.3 })
})

test('section counts reconcile with the score', () => {
  const items = [
    { conceptId: 'a', revision: 1, kind: 'practice' },
    { conceptId: 'b', revision: 1, kind: 'practice' },
    { conceptId: 'c', revision: 1, kind: 'variant' },
    { conceptId: 'd', revision: 1, kind: 'variant' },
  ]
  const counts = sectionCounts(items, [0, 1, 0, null], ['rules', 'rules', 'safe', 'safe'])
  assert.deepEqual(counts, { rules: { correct: 1, total: 2 }, safe: { correct: 1, total: 2 } })
  const total = Object.values(counts).reduce((sum, row) => sum + row.total, 0)
  assert.equal(total, 4)
})

test('history filters separate scopes and compares only comparable attempts', () => {
  const completed = [
    completion({ id: 'f1', at: 1, score: 18, total: 25, scope: 'full', levelPolicy: 1, sections: {} }),
    completion({ id: 'legacyA', at: 2, score: 22, total: 25, form: 'A' }),
    completion({ id: 's1', at: 3, score: 6, total: 10, scope: 'section', section: 'rules', levelPolicy: 1, sections: {} }),
    completion({ id: 'f2', at: 4, score: 20, total: 25, scope: 'full', levelPolicy: 1, sections: {} }),
    completion({ id: 'safe1', at: 5, score: 4, total: 10, scope: 'section', section: 'safe', levelPolicy: 1, sections: {} }),
    completion({ id: 'legacyB', at: 6, score: 24, total: 25, form: 'B' }),
    completion({ id: 'safe2', at: 7, score: 8, total: 10, scope: 'section', section: 'safe', levelPolicy: 1, sections: {} }),
  ]
  assert.deepEqual(filterAttempts(completed, { kind: 'full' }).map(row => row.id), ['f1', 'f2'])
  assert.deepEqual(filterAttempts(completed, { kind: 'legacy' }).map(row => row.id), ['legacyA', 'legacyB'])
  assert.deepEqual(filterAttempts(completed, { kind: 'section', section: 'rules' }).map(row => row.id), ['s1'])
  assert.deepEqual(filterAttempts(completed, { kind: 'all' }).map(row => row.id), ['f1', 'legacyA', 's1', 'f2', 'safe1', 'legacyB', 'safe2'])

  // Full exams compare with the preceding full exam, not with a section test.
  const full = historyStats(completed, { kind: 'full' })
  assert.equal(full.latest.id, 'f2')
  assert.equal(full.best.id, 'f2')
  assert.equal(full.changeFrom.id, 'f1')
  assert(Math.abs(full.change - 8) < 1e-9, '20/25 improved on 18/25 by 8 points')

  // All tests: the latest attempt compares with the previous comparable scope.
  const all = historyStats(completed)
  assert.equal(all.latest.id, 'safe2')
  assert.equal(all.changeFrom.id, 'safe1')
  assert(Math.abs(all.change - (8 / 10 - 4 / 10) * 100) < 1e-9)
  assert.equal(all.best.id, 'legacyB')

  // Cross-scope neighbours never contribute a change.
  const noComparable = historyStats(completed.slice(0, 5))
  assert.equal(noComparable.latest.id, 'safe1')
  assert.equal(noComparable.change, undefined)

  // Two different fixed forms are not the same test.
  const legacy = historyStats(completed, { kind: 'legacy' })
  assert.equal(legacy.latest.id, 'legacyB')
  assert.equal(legacy.change, undefined)

  const rules = historyStats(completed, { kind: 'section', section: 'rules' })
  assert.equal(rules.latest.id, 's1')
  assert.equal(rules.change, undefined)

  // Test history is exam history: lessons, quizzes and games never appear.
  const mixed = [...completed, completion({ id: 'lesson', mode: 'lesson', at: 8, score: 3, total: 4 }), completion({ id: 'game', mode: 'game', at: 9, score: 1, total: 5 })]
  const examOnly = historyStats(mixed)
  assert.equal(examOnly.attempts.length, 7)
  assert(!examOnly.attempts.some(row => row.id === 'lesson' || row.id === 'game'))
  assert.equal(examOnly.latest.id, 'safe2')
  assert.equal(historyStats(mixed, { kind: 'all' }).attempts.every(row => row.mode === 'exam'), true)

  const single = historyStats([completed[0]])
  assert.equal(single.change, undefined)
  assert.equal(single.latest.id, 'f1')
  assert.deepEqual(historyStats([], { kind: 'full' }), { attempts: [] })
  assert.equal(attemptKind(completed[0]), 'full')
  assert.equal(attemptKind(completed[1]), 'legacy')
  assert.equal(attemptKind(completed[2]), 'section')
})

/* ---------------------------------------------------------------------------
 * The pre-refactor composition, copied from the v0.10.0 implementation
 * (commit 738a0c3), kept here as the equivalence oracle for the single-pass
 * exposure map.
 * ------------------------------------------------------------------------- */
function referenceExposure (progress, conceptId) {
  return progress.attempts.filter(attempt => attempt.mode === 'exam' && attempt.conceptId === conceptId).length
}

function referenceSectionExposure (progress, entries) {
  const ids = new Set(entries.map(entry => entry.concept.id))
  return progress.attempts.filter(attempt => attempt.mode === 'exam' && ids.has(attempt.conceptId)).length
}

function referenceLeastSeen (entries, progress, count) {
  return [...entries]
    .sort((left, right) => referenceExposure(progress, left.concept.id) - referenceExposure(progress, right.concept.id) || left.order - right.order)
    .slice(0, count)
}

const referenceItem = entry => ({ conceptId: entry.concept.id, revision: entry.concept.revision, kind: entry.kind })

function referenceFullExam (pool, progress, sections) {
  const bySection = poolBySection(pool, sections)
  const picks = []
  const rotating = []
  for (const section of sections) {
    const entries = bySection.get(section.id)
    const chosen = referenceLeastSeen(entries, progress, sectionsPerFullExam + 1)
    picks.push(...chosen.slice(0, sectionsPerFullExam))
    if (chosen[sectionsPerFullExam]) rotating.push({ entry: chosen[sectionsPerFullExam], sectionEntries: entries })
  }
  rotating.sort((left, right) =>
    referenceExposure(progress, left.entry.concept.id) - referenceExposure(progress, right.entry.concept.id) ||
    referenceSectionExposure(progress, left.sectionEntries) - referenceSectionExposure(progress, right.sectionEntries) ||
    left.entry.order - right.entry.order)
  picks.push(...rotating.slice(0, rotatingSlots).map(slot => slot.entry))
  return { items: picks.map(referenceItem), sectionOf: picks.map(entry => entry.concept.section) }
}

function referenceSectionExam (entries, progress, limit = 10) {
  const picks = referenceLeastSeen(entries, progress, Math.min(limit, entries.length))
  return { items: picks.map(referenceItem), sectionOf: picks.map(entry => entry.concept.section) }
}

const mulberry32 = seed => () => {
  let t = (seed += 0x6D2B79F5)
  t = Math.imul(t ^ (t >>> 15), t | 1)
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const syntheticModes = ['lesson', 'quiz', 'review', 'diagnostic', 'recall', 'game', 'exam', 'exam']

/** A deterministic mixed history of the given size. */
function syntheticAttempts (size, seed) {
  const rand = mulberry32(seed)
  return Array.from({ length: size }, (_, index) => {
    const entry = pool[Math.floor(rand() * pool.length)]
    const conceptId = rand() < 0.05 ? 'retired-' + Math.floor(rand() * 5) : entry.concept.id
    return {
      conceptId, revision: entry.concept.revision, kind: 'practice',
      sessionId: 's' + Math.floor(rand() * 10), mode: syntheticModes[Math.floor(rand() * syntheticModes.length)],
      selected: 0, correct: true, at: 1745500000000 + index,
    }
  })
}

test('the single-pass exposure map composes the same exams as the pre-refactor code', () => {
  const sizes = [0, 1, 50, 2000]
  for (let seed = 1; seed <= 20; seed++) {
    const progress = progressWith(syntheticAttempts(sizes[seed % sizes.length], seed))
    assert.deepEqual(composeFullExam(pool, progress, sections), referenceFullExam(pool, progress, sections), 'full exam seed ' + seed)
    const sectionEntries = pool.filter(entry => entry.concept.section === sections[seed % sections.length].id)
    assert.deepEqual(composeSectionExam(sectionEntries, progress), referenceSectionExam(sectionEntries, progress), 'section exam seed ' + seed)
  }
})

test('a committed history composes a full exam quickly', () => {
  const progress = progressWith(syntheticAttempts(30_000, 42))
  composeFullExam(pool, progress, sections)
  const started = performance.now()
  composeFullExam(pool, progress, sections)
  const elapsed = performance.now() - started
  assert.ok(elapsed < 60, `composeFullExam took ${elapsed.toFixed(1)} ms with 30,000 stored attempts`)
})
