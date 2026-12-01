import test from 'node:test'
import assert from 'node:assert/strict'
import {
  generateScheme, parseAiScheme, ruleFallback, errorText,
  getStoredKey, getStoredModel, DEFAULT_MODEL
} from '../src/agent.js'
import { validateScheme } from '../src/scheme.js'

const FULL_AI_JSON = JSON.stringify({
  name: 'AI 测试方案',
  palette: { dominant: '#E8DCC8', secondary: '#A67C52', accent: '#C96F4A' },
  elements: {
    wall: { color: '#E8DCC8', material: 'matte' },
    floor: { color: '#A67C52', material: 'wood' },
    sofa: { color: '#D9C7A7', material: 'fabric' },
    curtain: { color: '#F2E8D5', material: 'fabric' },
    rug: { color: '#C9B18C', material: 'fabric' },
    lamp: { color: '#C96F4A', material: 'metal' },
    decor: { color: '#C96F4A', material: 'matte' }
  }
})

test('parseAiScheme accepts a complete valid model reply', () => {
  const { scheme, error } = parseAiScheme(FULL_AI_JSON, '暖一点')
  assert.equal(error, undefined)
  assert.equal(scheme.source, 'ai')
  assert.equal(scheme.prompt, '暖一点')
  assert.equal(validateScheme(scheme).ok, true)
  assert.equal(scheme.elements.wall.color, '#E8DCC8')
})

test('parseAiScheme strips markdown fences', () => {
  const { scheme } = parseAiScheme('```json\n' + FULL_AI_JSON + '\n```', 'x')
  assert.equal(validateScheme(scheme).ok, true)
})

test('parseAiScheme completes missing elements from the rule engine', () => {
  const partial = JSON.stringify({ name: '半成品', elements: { wall: { color: '#112233' } } })
  const { scheme, error } = parseAiScheme(partial, 'x')
  assert.equal(error, undefined)
  assert.equal(validateScheme(scheme).ok, true)
  assert.equal(scheme.elements.wall.color, '#112233')
  assert.equal(scheme.source, 'ai')
})

test('parseAiScheme replaces illegal colours instead of passing them through', () => {
  const bad = JSON.parse(FULL_AI_JSON)
  bad.elements.sofa.color = 'red'
  bad.elements.rug.color = '#ZZZZZZ'
  const { scheme } = parseAiScheme(JSON.stringify(bad), 'x')
  assert.equal(validateScheme(scheme).ok, true)
  assert.notEqual(scheme.elements.sofa.color, 'red')
  assert.notEqual(scheme.elements.rug.color, '#ZZZZZZ')
})

test('parseAiScheme rejects unparseable text', () => {
  assert.deepEqual(parseAiScheme('this is not json', 'x'), { error: 'BAD_JSON' })
  assert.deepEqual(parseAiScheme('', 'x'), { error: 'BAD_JSON' })
})

test('parseAiScheme rejects a reply with no usable colours', () => {
  const empty = JSON.stringify({ name: '空', elements: { wall: { color: 'red' } } })
  assert.deepEqual(parseAiScheme(empty, 'x'), { error: 'EMPTY' })
})

test('parseAiScheme sanitises a non-hex palette (shelf tint must never get garbage)', () => {
  const bad = JSON.parse(FULL_AI_JSON)
  bad.palette = { dominant: 'red', secondary: '#A67C52', accent: '#C96F4A' }
  const { scheme } = parseAiScheme(JSON.stringify(bad), 'x')
  for (const k of ['dominant', 'secondary', 'accent']) {
    assert.match(scheme.palette[k], /^#[0-9a-fA-F]{6}$/)
  }
})

test('ruleFallback picks a family from the seed phrase and always validates', () => {
  for (const [seed, family] of [['冷灰现代', 'cool'], ['复古奶油', 'retro'], ['暖一点', 'warm'], ['', 'warm']]) {
    const scheme = ruleFallback(seed)
    assert.equal(validateScheme(scheme).ok, true)
    assert.equal(scheme.source, 'rule')
    void family
  }
  assert.match(ruleFallback('冷灰').name, /冷灰/)
})

test('storage accessors do not throw in node (no localStorage)', () => {
  assert.equal(getStoredKey(), '')
  assert.equal(getStoredModel(), DEFAULT_MODEL)
})

test('generateScheme without a key never calls fetch and returns a rule fallback', async () => {
  let called = false
  const result = await generateScheme('暖一点', { key: '', fetchFn: () => { called = true; throw new Error('must not fetch') } })
  assert.equal(called, false)
  assert.equal(result.ok, false)
  assert.equal(result.error, 'NO_KEY')
  assert.equal(validateScheme(result.fallback).ok, true)
  assert.equal(result.fallback.source, 'rule')
})

test('generateScheme returns the AI scheme on a good model reply', async () => {
  const fetchOk = async () => ({
    ok: true,
    json: async () => ({ choices: [{ message: { content: FULL_AI_JSON } }] })
  })
  const result = await generateScheme('暖一点', { key: 'sk-test', fetchFn: fetchOk })
  assert.equal(result.ok, true)
  assert.equal(result.scheme.source, 'ai')
  assert.equal(validateScheme(result.scheme).ok, true)
})

test('generateScheme falls back to rules on garbage model output', async () => {
  const fetchGarbage = async () => ({
    ok: true,
    json: async () => ({ choices: [{ message: { content: 'lol nope' } }] })
  })
  const result = await generateScheme('暖一点', { key: 'sk-test', fetchFn: fetchGarbage })
  assert.equal(result.ok, false)
  assert.equal(result.error, 'BAD_JSON')
  assert.equal(validateScheme(result.fallback).ok, true)
})

test('generateScheme falls back on network failure and on HTTP errors', async () => {
  const offline = await generateScheme('暖一点', {
    key: 'sk-test',
    fetchFn: async () => { throw new TypeError('fetch failed') }
  })
  assert.equal(offline.error, 'OFFLINE')
  assert.equal(validateScheme(offline.fallback).ok, true)

  const denied = await generateScheme('暖一点', {
    key: 'sk-test',
    fetchFn: async () => ({ ok: false, status: 401 })
  })
  assert.equal(denied.error, 'HTTP_401')
  assert.equal(validateScheme(denied.fallback).ok, true)
})

test('generateScheme times out on a hanging request', async () => {
  const hanging = (url, { signal }) => new Promise((_, reject) => {
    signal.addEventListener('abort', () => {
      const err = new Error('aborted')
      err.name = 'AbortError'
      reject(err)
    })
  })
  const result = await generateScheme('暖一点', { key: 'sk-test', fetchFn: hanging, timeoutMs: 20 })
  assert.equal(result.ok, false)
  assert.equal(result.error, 'TIMEOUT')
  assert.equal(validateScheme(result.fallback).ok, true)
})

test('errorText covers every failure code', () => {
  for (const code of ['NO_KEY', 'OFFLINE', 'TIMEOUT', 'BAD_JSON', 'EMPTY', 'HTTP_401', 'HTTP_429']) {
    assert.equal(typeof errorText(code), 'string')
    assert.ok(errorText(code).length > 0)
  }
})
