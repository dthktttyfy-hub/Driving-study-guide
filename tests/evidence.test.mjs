import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const read = name => JSON.parse(readFileSync(new URL('../src/curriculum/' + name, import.meta.url), 'utf8'))
const evidence = read('manual-evidence.json')
const content = read('content.json')
const source = readFileSync(new URL('../src/curriculum/manual-source.txt', import.meta.url), 'utf8')
const normalize = value => value.toLowerCase()
  .replace(/ﬁ/g, 'fi').replace(/ﬂ/g, 'fl').replace(/ﬀ/g, 'ff').replace(/ﬃ/g, 'ffi').replace(/ﬄ/g, 'ffl')
  .replace(/[^a-z0-9]/g, '')
// The derivative carries a marker per printed page (#139); the marker text is
// stripped, so a quotation must occur on the page its passage cites.
const pages = new Map()
{
  const parts = source.split(/^===== PAGE (\d+) =====\n/gm)
  for (let index = 1; index < parts.length; index += 2) pages.set(Number(parts[index]), normalize(parts[index + 1]))
}

test('the text derivative is the pinned PDF extraction and keeps its recorded hashes', () => {
  assert.equal(pages.size, 72, 'one page marker per printed page')
  const pdf = readFileSync(new URL('../public/manual/driver-license-manual-2025-english.pdf', import.meta.url))
  assert.equal(createHash('sha256').update(pdf).digest('hex'), content.source.sha256, 'the bundled PDF matches the pinned hash')
  assert.equal(createHash('sha256').update(Buffer.from(source, 'utf8')).digest('hex'), content.source.textSha256, 'the derivative matches its recorded hash')
  assert.equal(content.source.filename, 'driver-license-manual-2025-english.pdf')
})

test('every quote excerpt occurs on the page its passage cites', () => {
  let quotes = 0
  for (const [id, passages] of Object.entries(evidence)) {
    for (const { page, excerpts } of passages) {
      const text = pages.get(page)
      assert(text, id + ' cites page ' + page + ' that has a marker')
      for (const excerpt of excerpts) {
        if (typeof excerpt !== 'string') continue
        quotes++
        assert(text.includes(normalize(excerpt)), id + ' printed quote on cited p. ' + page + ': ' + excerpt.slice(0, 60))
      }
    }
  }
  assert(quotes >= 400, 'the bank still holds the printed quotations')
})

test('a changed number or a negation breaks the printed-quote check', () => {
  const page = pages.get(14)
  const real = 'Any operator who accumulates 15 points in any 12 consecutive months, or 22 points in any 24 consecutive months, is subject to a driver license suspension.'
  assert(page.includes(normalize(real)), 'the real passage matches its cited page')
  assert(!page.includes(normalize(real.replace('15 points', '25 points'))), 'a changed number fails on the page')
  assert(!page.includes(normalize(real.replace('is subject to', 'is not subject to'))), 'a negation fails on the page')
})

test('image-only sign lettering is a labelled transcription, not a quotation', () => {
  const excerpt = evidence['left-turn-yield-sign'][0].excerpts[0]
  assert.equal(excerpt.kind, 'transcription')
  assert.equal(excerpt.text, 'Left Turn Yield on Green')
  const quoted = [...pages.values()].join('')
  assert(!quoted.includes(normalize('Left Turn Yield on Green')), 'the lettering is not in the PDF text layer')
  const doNotPass = evidence['do-not-pass-sign'][0].excerpts.find(entry => typeof entry === 'object' && entry.kind === 'transcription')
  assert(doNotPass, 'the Do Not Pass lettering is a transcription')
  assert.equal(doNotPass.text, 'DO NOT PASS')
})

test('every excerpt is either a printed quote or a labelled transcription or explanation', () => {
  const kinds = { quote: 0, transcription: 0, explanation: 0 }
  for (const passages of Object.values(evidence)) {
    for (const { excerpts } of passages) {
      for (const excerpt of excerpts) {
        if (typeof excerpt === 'string') { kinds.quote++; continue }
        assert(['transcription', 'explanation'].includes(excerpt.kind))
        assert(excerpt.text.trim())
        kinds[excerpt.kind]++
      }
    }
  }
  assert.equal(kinds.quote + kinds.transcription + kinds.explanation > 400, true)
  assert(kinds.transcription >= 2)
})

test('a corrected law passage carries a dated official source beside it', () => {
  const passage = evidence['school-bus'][0]
  assert.match(passage.source, /^https:\/\/sdlegislature\.gov\//)
  assert.match(passage.updated, /^\d{4}-\d{2}-\d{2}$/)
})

test('the bus passages keep the printed p. 43 quotation with a dated clarification', () => {
  for (const id of ['school-bus', 'school-bus-barrier', 'school-bus-amber']) {
    const passage = evidence[id][0]
    assert.equal(passage.page, 43, id + ' cites p. 43')
    assert.match(passage.source, /32-32-6/, id + ' cites the statute')
    assert.match(passage.updated, /^\d{4}-\d{2}-\d{2}$/, id + ' dates the check')
    assert(passage.excerpts.some(excerpt => typeof excerpt === 'object' && excerpt.kind === 'explanation'), id + ' carries the dated clarification')
  }
  const printed = evidence['school-bus'][0].excerpts[0]
  assert(printed.startsWith('You must always stop for a school bus that has its red lights flashing'), 'the printed quotation is unchanged')
})

test('the school-bus card itself limits the oncoming exception by lane count, not by barrier', () => {
  const [passage] = evidence['school-bus']
  assert.equal(passage.excerpts[0], 'You must always stop for a school bus that has its red lights flashing or its stop arm extended at all times unless the roadway is separated by a physical barrier. After the school bus’s red lights have stopped flashing and the stop arm is no longer visible, proceed slowly watching for children.', 'the printed p. 43 quotation is kept verbatim')
  const explanation = passage.excerpts.find(excerpt => typeof excerpt === 'object' && excerpt.kind === 'explanation')
  assert(explanation, 'the school-bus card carries its own clarification')
  assert.match(explanation.text, /^SDCL 32-32-6 as amended in 2025:/)
  const duty = explanation.text.match(/[^.]*from behind[^.]*\./)
  assert(duty, 'the same-direction duty names the driver approaching from behind')
  assert.match(duty[0], /red lights are flashing/, 'the red-signal condition is stated in the same sentence as the same-direction duty')
  assert.doesNotMatch(explanation.text, /must always stop/, 'the explanation does not repeat the unconditional claim')
  assert.match(explanation.text, /Oncoming drivers .* only on a highway providing two or more lanes of travel in each direction/)
  assert.match(explanation.text, /physical barrier alone does not create this exception/)
  assert.match(explanation.text, /at least 15 feet from the school bus/)
  assert.match(explanation.text, /lane designated only for turning is not a lane of travel/)
  assert.equal(passage.source, 'https://sdlegislature.gov/Statutes/32-32-6')
})
