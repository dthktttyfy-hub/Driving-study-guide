import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'

const text = readFileSync(new URL('../public/_headers', import.meta.url), 'utf8')

/** The headers of one path block, keyed by lower-case name. */
function headersFor (pattern) {
  const headers = {}
  let current = false
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue
    if (!/^\s/.test(line)) { current = line.trim() === pattern; continue }
    if (!current) continue
    const at = line.indexOf(':')
    if (at > 0) headers[line.slice(0, at).trim().toLowerCase()] = line.slice(at + 1).trim()
  }
  return headers
}

test('the hosted app policy locks framing, objects and script sources', () => {
  const headers = headersFor('/*')
  const policy = headers['content-security-policy']
  assert.ok(policy, '/* block carries a Content-Security-Policy')
  const directives = policy.split(';').map(part => part.trim())
  const directive = name => directives.find(part => part.startsWith(name + ' ')) ?? ''
  assert.equal(directive('object-src'), "object-src 'none'")
  assert.equal(directive('frame-ancestors'), "frame-ancestors 'none'")
  assert.equal(directive('base-uri'), "base-uri 'none'")
  assert.equal(directive('script-src'), "script-src 'self'", 'script-src never allows inline or eval')
  assert.ok(!policy.includes("'unsafe-inline'"), 'no unsafe-inline anywhere in the policy')
  assert.ok(!policy.includes("'unsafe-eval'"), 'no unsafe-eval anywhere in the policy')
  assert.equal(headers['x-frame-options'], 'DENY')
  assert.equal(headers['cross-origin-opener-policy'], 'same-origin')
  assert.ok(headers['permissions-policy'].includes('camera=()'), 'camera is denied')
  assert.ok(headers['permissions-policy'].includes('microphone=()'), 'microphone is denied')
  assert.ok(headers['permissions-policy'].includes('geolocation=()'), 'geolocation is denied')
})
