import assert from 'node:assert/strict'
import test from 'node:test'
import { decodeBackup, encodeBackup, restoreCompatible } from '../src/state/backup.ts'
import { breakdownFor } from '../src/study/exam-core.ts'
import { emptyProgress, levelPolicy, submitExam } from '../src/state/model.ts'

const at = 1745500000000
const sections = ['license', 'fitness', 'before', 'basic', 'rules', 'general', 'safe', 'emergencies', 'sharing', 'special']

function examRun (id, { scope = 'full', section, size = 25, correct = 20, kinds, sectionOf = sections.flatMap(name => [name, name]).concat(sections.slice(0, 5)) } = {}) {
  const items = Array.from({ length: size }, (_, index) => ({
    conceptId: `${scope}-${section ?? 'all'}-${index}`, revision: 1,
    kind: kinds ? kinds[index % kinds.length] : 'variant',
  }))
  return {
    id, mode: 'exam', title: scope === 'section' ? 'Section test: ' + section : 'Full practice exam',
    cursor: 0, scope, ...(section ? { section } : {}), items, sectionOf: sectionOf.slice(0, size),
    answers: items.map((_, index) => index < correct ? 0 : 1),
  }
}

const attemptRows = run => run.items.map((item, index) => ({
  ...item, sessionId: run.id, mode: 'exam', selected: run.answers[index], correct: run.answers[index] === 0, at,
}))

function examHistory (run) {
  return { ...emptyProgress(), attempts: attemptRows(run), completed: [{ ...completionFor(run) }] }
}

function completionFor (run, overrides = {}) {
  const score = run.answers.filter(answer => answer === 0).length
  const counts = {}
  run.sectionOf.slice(0, run.items.length).forEach((section, index) => {
    counts[section] = counts[section] ?? { correct: 0, total: 0 }
    counts[section].total += 1
    if (run.answers[index] === 0) counts[section].correct += 1
  })
  return {
    id: run.id, mode: 'exam', at, score, total: run.items.length,
    scope: run.scope, ...(run.section ? { section: run.section } : {}), levelPolicy, sections: counts, ...overrides,
  }
}

const roundTrip = value => decodeBackup(encodeBackup(value, 6, at), 6).progress

test('a submitted full exam stores one immutable summary with section counts', () => {
  const run = examRun('full-1', { correct: 18 })
  const after = submitExam({ ...emptyProgress(), run }, 'full-1', at)
  assert.equal(after.completed.length, 1)
  const completion = after.completed[0]
  assert.equal(completion.scope, 'full')
  assert.equal(completion.score, 18)
  assert.equal(completion.total, 25)
  assert.equal(completion.levelPolicy, levelPolicy)
  assert.equal(Object.keys(completion.sections).length, 10, 'all ten sections are covered')
  const totals = Object.values(completion.sections).reduce((sum, row) => sum + row.total, 0)
  const correct = Object.values(completion.sections).reduce((sum, row) => sum + row.correct, 0)
  assert.equal(totals, 25, 'section totals reconcile with the score')
  assert.equal(correct, 18)
  assert.equal(after.run, null)
  // A repeated submit is a no-op, never a duplicate summary.
  const again = submitExam(after, 'full-1', at + 1)
  assert.equal(again, after)
  assert.equal(again.completed.length, 1)
})

test('a section test stores its section and a smaller summary', () => {
  const run = examRun('section-1', { scope: 'section', section: 'rules', size: 10, correct: 9, sectionOf: Array(10).fill('rules') })
  const after = submitExam({ ...emptyProgress(), run }, 'section-1', at)
  const completion = after.completed[0]
  assert.equal(completion.scope, 'section')
  assert.equal(completion.section, 'rules')
  assert.equal(completion.total, 10)
  assert.deepEqual(completion.sections, { rules: { correct: 9, total: 10 } })
})

test('the new summaries and paused runs survive a backup round trip', () => {
  const finished = submitExam({ ...emptyProgress(), run: examRun('full-2', { correct: 21 }) }, 'full-2', at)
  const paused = { ...finished, run: { ...examRun('section-2', { scope: 'section', section: 'safe', size: 10, sectionOf: Array(10).fill('safe') }), cursor: 1, answers: [0, null, null, null, null, null, null, null, null, null] } }
  const restored = roundTrip(paused)
  assert.deepEqual(restored, paused)
})

test('a generated run mixes practice and variant items through submit and restore', () => {
  const kinds = Array.from({ length: 25 }, (_, index) => index % 2 ? 'practice' : 'variant')
  const run = examRun('mixed-1', { kinds, correct: 20 })
  const after = submitExam({ ...emptyProgress(), run }, 'mixed-1', at)
  const completion = after.completed[0]
  assert.equal(completion.score, 20)
  assert.equal(completion.total, 25)
  const totals = Object.values(completion.sections).reduce((sum, row) => sum + row.total, 0)
  assert.equal(totals, 25, 'every item is counted in a section')
  assert.deepEqual(after.attempts.map(row => row.kind), run.items.map(item => item.kind), 'the practice and variant kinds are stored')
  const restored = roundTrip(after)
  assert.deepEqual(restored, after, 'practice-kind exam items pass the backup invariants')
})

test('a generated section test with practice items stores and reconciles its score', () => {
  const run = examRun('section-mixed', {
    scope: 'section', section: 'rules', size: 10, correct: 7,
    kinds: Array(10).fill('practice'), sectionOf: Array(10).fill('rules'),
  })
  const after = submitExam({ ...emptyProgress(), run }, 'section-mixed', at)
  assert.deepEqual(after.completed[0].sections, { rules: { correct: 7, total: 10 } })
  assert.deepEqual(roundTrip(after), after)
})

test('a v0.9.0 legacy backup with partial history still validates and keeps its forms', () => {
  const run = { ...examRun('legacy-run'), form: 'A' }
  delete run.scope
  delete run.sectionOf
  const legacy = {
    ...emptyProgress(),
    attempts: attemptRows(run),
    completed: [{ id: 'legacy-run', mode: 'exam', at, score: 20, total: 25, form: 'A' }],
    run: { ...run, id: 'legacy-paused', cursor: 2, answers: run.answers.map((answer, index) => index < 2 ? answer : null) },
  }
  const restored = roundTrip(legacy)
  assert.equal(restored.completed[0].form, 'A')
  assert.equal(restored.completed[0].scope, undefined)
  assert.equal(restored.run.form, 'A')
  assert.deepEqual(restored.run.answers.slice(0, 2), run.answers.slice(0, 2), 'the saved partial answers survive')
  assert(restored.run.answers.slice(2).every(answer => answer === null), 'unanswered questions stay unanswered')
  const paused = restoreCompatible(restored, () => 1)
  assert.equal(paused.pausedActivityUpdated, false)

  // A paused exam may jump between questions, so a gap is fine, but an answer
  // outside the three choices is corrupt.
  const jumped = { ...legacy, run: { ...legacy.run, answers: [0, null, 0, ...Array(22).fill(null)] } }
  assert.deepEqual(roundTrip(jumped), jumped, 'a paused exam may answer out of order')
  const invalid = { ...legacy, run: { ...legacy.run, answers: [0, 3, ...Array(23).fill(null)] } }
  assert.throws(() => roundTrip(invalid), /damaged/)
})

test('damaged or half-written exam summaries are rejected before a restore', () => {
  const run = examRun('full-3')
  const progress = submitExam({ ...emptyProgress(), run }, 'full-3', at)
  const completion = progress.completed[0]
  const reject = overrides => assert.throws(() => roundTrip({ ...progress, completed: [{ ...completion, ...overrides }] }), /damaged/)
  reject({ scope: 'full', total: 24 })
  reject({ scope: 'full', sections: undefined })
  reject({ sections: { rules: { correct: 20, total: 25 } } })
  reject({ levelPolicy: 99 })
  reject({ section: 'rules' })
  reject({ scope: 'section' })
  const sectionRun = examRun('section-3', { scope: 'section', section: 'rules', size: 10, sectionOf: Array(10).fill('rules') })
  const sectionProgress = submitExam({ ...emptyProgress(), run: sectionRun }, 'section-3', at)
  assert.throws(() => roundTrip({ ...sectionProgress, completed: [{ ...sectionProgress.completed[0], scope: 'section', section: undefined }] }), /damaged/)
  assert.throws(() => roundTrip({ ...sectionProgress, completed: [{ ...sectionProgress.completed[0], scope: 'section', total: 11 }] }), /damaged/)
  assert.throws(() => roundTrip({ ...sectionProgress, completed: [{ ...sectionProgress.completed[0], section: 'safe' }] }), /damaged/)
})

test('a recall item or a practice item in a legacy form is rejected on restore', () => {
  const recall = examRun('recall-1')
  recall.items[0] = { ...recall.items[0], kind: 'recall' }
  assert.throws(() => roundTrip({ ...emptyProgress(), run: recall }), /damaged/)

  const legacy = { ...examRun('legacy-practice'), form: 'A' }
  delete legacy.scope
  delete legacy.sectionOf
  legacy.items[10] = { ...legacy.items[10], kind: 'practice' }
  assert.throws(() => roundTrip({ ...emptyProgress(), run: legacy }), /damaged/, 'fixed forms stay reserved variants')
})

test('a paused exam that cannot be reconstructed is rejected on restore', () => {
  const run = examRun('full-4')
  const base = { ...emptyProgress(), run }
  const roundTripOf = value => decodeBackup(encodeBackup(value, 6, at), 6).progress
  assert.deepEqual(roundTripOf(base), base)
  assert.throws(() => roundTripOf({ ...base, run: { ...run, items: run.items.slice(0, 24), sectionOf: run.sectionOf.slice(0, 24), answers: run.answers.slice(0, 24) } }), /damaged/)
  assert.throws(() => roundTripOf({ ...base, run: { ...run, items: run.items.map((item, index) => index === 1 ? { ...item, conceptId: run.items[0].conceptId } : item) } }), /damaged/)
  assert.throws(() => roundTripOf({ ...base, run: { ...run, sectionOf: Array(25).fill('rules') } }), /damaged/)
  const section = examRun('section-4', { scope: 'section', section: 'rules', size: 10, sectionOf: Array(10).fill('rules') })
  assert.throws(() => roundTripOf({ ...emptyProgress(), run: { ...section, scope: 'full' } }), /damaged/)
  assert.throws(() => roundTripOf({ ...emptyProgress(), run: { ...section, section: 'safe' } }), /damaged/)
})

test('a legacy summary without stored counts derives its breakdown from the answers', () => {
  const run = { ...examRun('legacy-2'), form: 'B' }
  delete run.scope
  delete run.sectionOf
  const attempts = attemptRows(run)
  const legacy = { id: 'legacy-2', mode: 'exam', at, score: 20, total: 25, form: 'B' }
  const sectionOf = id => id.startsWith('full-all') ? sections[Number(id.split('-').pop()) % sections.length] : undefined
  const counts = breakdownFor(legacy, attempts, sectionOf)
  assert(counts)
  assert.equal(Object.values(counts).reduce((sum, row) => sum + row.total, 0), 25)
  assert.equal(breakdownFor(legacy, [], sectionOf), undefined, 'missing detail is reported instead of invented')
  assert.equal(breakdownFor(legacy, attempts, id => id === attempts[0].conceptId ? undefined : sectionOf(id)), undefined)
  assert.deepEqual(breakdownFor({ id: 'x', sections: { rules: { correct: 1, total: 2 } } }, [], () => undefined), { rules: { correct: 1, total: 2 } })
})
