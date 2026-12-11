import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const text = JSON.parse(readFileSync(new URL('../src/curriculum/manual-text.json', import.meta.url), 'utf8'))

const lines = page => text.pages.find(entry => entry.page === page).lines
const tables = page => lines(page).filter(line => typeof line === 'object' && line.table)
const table = (page, caption) => {
  const found = tables(page).find(entry => entry.caption === caption)
  assert(found, 'page ' + page + ' has the table "' + caption + '"')
  return found
}
/** The value printed on the same row as a label. A row shift makes this fail. */
const value = (entry, label) => {
  const row = entry.rows.find(cells => cells[0] === label)
  assert(row, 'the table "' + entry.caption + '" has a row for ' + label)
  return row[1]
}

test('page 14 pairs each suspension with the printed period', () => {
  const suspension = table(14, 'Periods of Suspension')
  assert.deepEqual(suspension.headers, ['Suspension', 'Period'])
  assert.deepEqual(suspension.rows.map(row => row[0]), ['First Suspension', 'Second Suspension', 'Subsequent Suspension'])
  assert.equal(value(suspension, 'First Suspension'), '60 days')
  assert.equal(value(suspension, 'Second Suspension'), '6 months')
  assert.equal(value(suspension, 'Subsequent Suspension'), '1 year')
  // The heading must not carry a period of its own.
  assert(lines(14).every(line => typeof line === 'object' || !line.startsWith('Periods of Suspension:')))
})

test('page 14 pairs each conviction with the printed points', () => {
  const points = table(14, 'Points are assessed as follows')
  assert.deepEqual(points.headers, ['Conviction', 'Points'])
  const expected = {
    'Driving While Intoxicated (DWI/DUI)': '10*',
    'Reckless Driving': '8',
    'Eluding/Attempting to Elude': '6',
    'Drag Racing': '6',
    'Failure to Yield Right-of-Way': '4',
    'Improper Passing': '4',
    'Driving on the Wrong Side of the Roadway': '4',
    'Stop Sign/Light Violation': '3',
    'Other Moving Violation': '2',
  }
  assert.equal(points.rows.length, Object.keys(expected).length)
  for (const [conviction, score] of Object.entries(expected)) assert.equal(value(points, conviction), score)
})

test('a value that shifts one row up or down no longer pairs with its label', () => {
  const suspension = table(14, 'Periods of Suspension')
  // The stored bug shifted only the right-hand column against its labels.
  const shifted = { ...suspension, rows: suspension.rows.map((row, index) => [row[0], suspension.rows[(index + 1) % suspension.rows.length][1]]) }
  assert.notEqual(value(shifted, 'First Suspension'), '60 days')
  assert.equal(value(shifted, 'First Suspension'), '6 months')
  // Even though every original word is still present, the pairing is gone.
  const flat = shifted.rows.flat().join(' ')
  for (const word of ['First Suspension', '60 days', '6 months', '1 year']) assert(flat.includes(word))
})

test('page 13 keeps the registration month chart as printed rows', () => {
  const chart = table(13, 'Registration renewal months by last-name initial')
  const pairs = new Map()
  for (const row of chart.rows) {
    if (row[0]) pairs.set(row[0], row[1])
    if (row[2]) pairs.set(row[2], row[3])
  }
  assert.equal(pairs.get('January'), 'A, B')
  assert.equal(pairs.get('February'), 'C, D, E')
  assert.equal(pairs.get('March'), 'F, G, J')
  assert.equal(pairs.get('May'), 'H, I, O')
  assert.equal(pairs.get('November'), 'T, U, V, W, X, Y, Z')
})

test('page 6 keeps the document requirement lists as two printed columns', () => {
  const identity = table(6, 'One document proving date of birth, identity and lawful status or presence')
  assert.equal(identity.rows[0][0], 'Valid, unexpired U.S. Passport or U.S. Passport Card')
  assert.equal(identity.rows[0][1], 'Unexpired Employment Authorization Card (Form I-766)')
  assert(identity.rows.some(row => row[1] === 'Refugee Travel Document (I-571)'))
  const ssn = table(6, 'One document proving your Social Security number')
  assert.equal(ssn.rows[0][0], 'Social Security Card')
  const address = table(6, 'Two documents proving physical address in South Dakota')
  assert.equal(address.rows[0][0], 'Utility bill')
  assert.equal(address.rows[0][1], 'Bank statement')
})
