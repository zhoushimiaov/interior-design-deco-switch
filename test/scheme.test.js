import test from 'node:test'
import assert from 'node:assert/strict'
import { RuleEngine, completeScheme, validateScheme } from '../src/scheme.js'

test('rule engine returns a complete, valid scheme', () => {
  for (const seed of ['warm', 'cool', 'retro']) {
    const scheme = RuleEngine.generate(seed)
    const check = validateScheme(scheme)
    assert.equal(check.ok, true, `${seed}: ${check.missing.join(',')}`)
    assert.equal(scheme.source, 'rule')
  }
})

test('same seed is deterministic', () => {
  assert.deepEqual(RuleEngine.generate('warm'), RuleEngine.generate('warm'))
})

test('validateScheme rejects a scheme missing elements', () => {
  const bad = { id: 'x', name: 'x', elements: { wall: { color: '#FFFFFF' } } }
  const check = validateScheme(bad)
  assert.equal(check.ok, false)
  assert.ok(check.missing.length >= 6)
})

test('validateScheme rejects a bad hex colour', () => {
  const scheme = RuleEngine.generate('warm')
  scheme.elements.sofa.color = 'red'
  assert.equal(validateScheme(scheme).ok, false)
})

test('completeScheme fills missing elements from the rule engine', () => {
  const fixed = completeScheme({ id: 'ai-1', name: 'AI 半成品', source: 'ai', elements: { wall: { color: '#112233' } } })
  assert.equal(validateScheme(fixed).ok, true)
  assert.equal(fixed.elements.wall.color, '#112233')
})
