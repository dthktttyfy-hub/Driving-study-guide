import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import {
  attemptKind, attemptLevel, composeFullExam, composeSectionExam, filterAttempts, fullExamLength,
  historyStats, nextLevel, percentLabel, poolBySection, recommendSections,
} from '../src/study/exam-core.ts'
import { emptyProgress, sectionCounts } from '../src/state/model.ts'

const content = JSON.parse(readFileSync(new URL('../src/curriculum/content.json', import.meta.url), 'utf8'))
const evidence = JSON.parse(readFileSync(new URL('../src/curriculum/manual-evidence.json', import.meta.url), 'utf8'))
const sections = content.sections
const pool = content.concepts
  .filter(concept => concept.variant)
  .map((concept, index) => ({ concept, source: concept.pages, order: index }))

const attemptsFor = (items, round = 0, sessionId = 'seed-' + round) =>
  items.map((item, index) => ({ ...item, sessionId, mode: 'exam', selected: 0, correct: true, at: 1745500000000 + round * 1000 + index }))
const progressWith = (attempts = []) => ({ ...emptyProgress(), attempts })
const completion = (overrides) => ({ id: 'c' + Math.random(), mode: 'exam', at: 1745500000000, score: 20, total: 25, ...overrides })

test('the assessed pool maps every section to reviewed, manual-cited questions', () => {
  const bySection = poolBySection(pool, sections)
  let total = 0
  for (const section of sections) {
    const entries = bySection.get(section.id)
    assert(entries.length >= 2, section.id + ' needs at least two exam questions')
    for (const entry of entries) {
      assert(entry.concept.variant.prompt.trim(), entry.concept.id + ' has an exam question')
      assert.equal(entry.concept.variant.options.length, 3, entry.concept.id + ' options')
      assert.match(entry.source, /^\d+(-\d+)?(,\d+(-\d+)?)*$/, entry.concept.id + ' cites printed pages')
      assert(Array.isArray(evidence[entry.concept.id]) && evidence[entry.concept.id].length, entry.concept.id + ' has manual evidence')
    }
    total += entries.length
  }
  assert.equal(total, pool.length)
  assert(pool.length >= 25, 'the pool fills a full simulation')
})

test('a full exam is 25 unique questions with two from every section', () => {
  const { items, sectionOf } = composeFullExam(pool, progressWith(), sections)
  assert.equal(items.length, fullExamLength)
  assert.equal(sectionOf.length, items.length)
  assert.equal(new Set(items.map(item => item.conceptId)).size, items.length, 'unique objectives within a run')
  assert(items.every(item => item.kind === 'variant'))
  const counts = {}
  for (const section of sectionOf) counts[section] = (counts[section] ?? 0) + 1
  assert.deepEqual(Object.keys(counts).sort(), sections.map(section => section.id).sort(), 'all ten sections are tested')
  for (const section of sections) assert(counts[section.id] >= 2, section.id + ' has two questions')
  assert.equal(sections.filter(section => counts[section.id] === 3).length, 5, 'five rotating slots in distinct sections')
})

test('the rotating slots move to other sections on the next attempt', () => {
  const first = composeFullExam(pool, progressWith(), sections)
  const second = composeFullExam(pool, progressWith(attemptsFor(first.items, 0)), sections)
  const firstIds = new Set(first.items.map(item => item.conceptId))
  assert(second.items.some(item => !firstIds.has(item.conceptId)), 'the next attempt rotates to unseen questions')
  const third = composeFullExam(pool, progressWith([...attemptsFor(first.items, 0), ...attemptsFor(second.items, 1)]), sections)
  const seen = new Set([...first.items, ...second.items].map(item => item.conceptId))
  assert(third.items.every(item => !seen.has(item.conceptId)), 'the rotation keeps preferring unseen objectives until the pool cycles')
})

test('a section test samples up to ten distinct questions from its section', () => {
  const rules = pool.filter(entry => entry.concept.section === 'rules')
  const first = composeSectionExam(rules, progressWith())
  assert.equal(first.items.length, 10)
  assert(first.sectionOf.every(section => section === 'rules'))
  assert.equal(new Set(first.items.map(item => item.conceptId)).size, 10)
  const second = composeSectionExam(rules, progressWith(attemptsFor(first.items, 0)), 10)
  const firstIds = new Set(first.items.map(item => item.conceptId))
  assert(second.items.every(item => !firstIds.has(item.conceptId)), 'the retake rotates to unseen questions')
  const third = composeSectionExam(rules, progressWith([...attemptsFor(first.items, 0), ...attemptsFor(second.items, 1)]), 10)
  const uncovered = new Set(rules.map(entry => entry.concept.id))
  for (const item of first.items) uncovered.delete(item.conceptId)
  for (const item of second.items) uncovered.delete(item.conceptId)
  assert.equal(uncovered.size, rules.length - 20, 'three questions waited for the third attempt')
  for (const id of uncovered) assert(third.items.some(item => item.conceptId === id), 'the cycle reaches the remaining questions')
  // A smaller pool uses the whole section.
  const special = pool.filter(entry => entry.concept.section === 'special')
  assert(special.length < 10)
  const whole = composeSectionExam(special, progressWith())
  assert.equal(whole.items.length, special.length, 'a smaller pool uses the whole section')
  const retake = composeSectionExam(special, progressWith(attemptsFor(whole.items, 0)), 10)
  assert.deepEqual(retake.items.map(item => item.conceptId).sort(), whole.items.map(item => item.conceptId).sort(), 'the small pool cycles on the retake')
})

test('the generator fails loudly when the content is insufficient', () => {
  const thin = pool.filter(entry => entry.concept.section !== 'special')
  assert.throws(() => composeFullExam(thin, progressWith(), sections), /at least 2 questions in Special Driving Situations/)
  const twoPerSection = sections.flatMap(section => pool.filter(entry => entry.concept.section === section.id).slice(0, 2))
  assert.equal(twoPerSection.length, 20)
  assert.throws(() => composeFullExam(twoPerSection, progressWith(), sections), /at least 25 questions/)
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
})

test('section counts reconcile with the score', () => {
  const items = [
    { conceptId: 'a', revision: 1, kind: 'variant' },
    { conceptId: 'b', revision: 1, kind: 'variant' },
    { conceptId: 'c', revision: 1, kind: 'variant' },
    { conceptId: 'd', revision: 1, kind: 'variant' },
  ]
  const counts = sectionCounts(items, [0, 1, 0, null], ['rules', 'rules', 'safe', 'safe'])
  assert.deepEqual(counts, { rules: { correct: 1, total: 2 }, safe: { correct: 1, total: 2 } })
  const total = Object.values(counts).reduce((sum, row) => sum + row.total, 0)
  assert.equal(total, 4)
})

test('history filters full exams and sections separately and compares comparable attempts', () => {
  const completed = [
    completion({ id: 'f1', at: 1, score: 18, total: 25, scope: 'full', levelPolicy: 1, sections: {} }),
    completion({ id: 'legacy', at: 2, score: 22, total: 25, form: 'A' }),
    completion({ id: 's1', at: 3, score: 6, total: 10, scope: 'section', section: 'rules', levelPolicy: 1, sections: {} }),
    completion({ id: 'f2', at: 4, score: 20, total: 25, scope: 'full', levelPolicy: 1, sections: {} }),
    completion({ id: 's2', at: 5, score: 4, total: 10, scope: 'section', section: 'safe', levelPolicy: 1, sections: {} }),
  ]
  assert.deepEqual(filterAttempts(completed, { kind: 'full' }).map(row => row.id), ['f1', 'f2'])
  assert.deepEqual(filterAttempts(completed, { kind: 'legacy' }).map(row => row.id), ['legacy'])
  assert.deepEqual(filterAttempts(completed, { kind: 'section', section: 'rules' }).map(row => row.id), ['s1'])
  assert.deepEqual(filterAttempts(completed, { kind: 'all' }).map(row => row.id), ['f1', 'legacy', 's1', 'f2', 's2'])
  const full = historyStats(completed, { kind: 'full' })
  assert.equal(full.latest.id, 'f2')
  assert.equal(full.best.id, 'f2')
  assert(Math.abs(full.change - 8) < 1e-9, '20/25 improved on 18/25 by 8 points')
  const all = historyStats(completed)
  assert.equal(all.latest.id, 's2')
  assert.equal(all.best.id, 'legacy')
  assert(Math.abs(all.change - (4 / 10 - 20 / 25) * 100) < 1e-9)
  const single = historyStats([completed[0]])
  assert.equal(single.change, undefined)
  assert.equal(single.latest.id, 'f1')
  assert.deepEqual(historyStats([], { kind: 'full' }), { attempts: [] })
  assert.equal(attemptKind(completed[0]), 'full')
  assert.equal(attemptKind(completed[1]), 'legacy')
  assert.equal(attemptKind(completed[2]), 'section')
})
