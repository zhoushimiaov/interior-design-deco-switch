import test from 'node:test'
import assert from 'node:assert/strict'
// Vendored alu modules must import cleanly in node (import-time only defines
// functions; buildShelf itself needs a browser canvas via getBrushedTexture,
// so geometry is verified by vite build + preview, not here).
import { buildShelf, computeShelfStats } from '../src/alu/buildShelf.js'
import { normalizeConfig, DEFAULT_CONFIG } from '../src/alu/product.js'

test('vendored alu closure imports in node', () => {
  assert.equal(typeof buildShelf, 'function')
  assert.equal(typeof computeShelfStats, 'function')
  assert.equal(typeof normalizeConfig, 'function')
  assert.equal(DEFAULT_CONFIG.bays, 6)
  assert.equal(DEFAULT_CONFIG.levels, 6)
})

test('normalizeConfig shapes the small living-room shelf config', () => {
  const cfg = normalizeConfig({ bays: 2, levels: 3, series: '2040', color: 'silver' })
  assert.equal(cfg.bays, 2)
  assert.equal(cfg.levels, 3)
  assert.deepEqual(cfg.decks, ['rib', 'rib', 'rib'])
  assert.deepEqual(cfg.bayWidths, [0.57, 0.57])
  assert.equal(cfg.color, 'silver')
})

test('normalizeConfig clamps out-of-range values', () => {
  const cfg = normalizeConfig({ bays: 99, levels: 0, color: 'nope' })
  assert.equal(cfg.bays, 8)
  assert.equal(cfg.levels, 2)
  assert.equal(cfg.color, 'silver')
})

test('computeShelfStats is pure and returns finite numbers', () => {
  const cfg = normalizeConfig({ bays: 2, levels: 3 })
  const stats = computeShelfStats(cfg, {
    nPosts: 6,
    nBeamRows: 4,
    railRows: [[0.285, 0.57], [0.855, 0.57]],
    nSideBeams: 8,
    sideLen: 0.36,
    stripRows: [[0, 0.5]],
    stripLen: 0.45,
    panelRows: [],
    paneCells: [],
    paneDepth: 0.36,
    nNodes: 10,
    nBrk: 2
  })
  assert.ok(Number.isFinite(stats.weightKg) && stats.weightKg > 0)
  assert.ok(Number.isFinite(stats.partCount) && stats.partCount > 0)
  assert.ok(Array.isArray(stats.cutList) && stats.cutList.length > 0)
  assert.ok(Array.isArray(stats.hardware) && stats.hardware.length > 0)
})
