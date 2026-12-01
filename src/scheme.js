// Scheme JSON — the single seam between RuleEngine, LLM agent and renderer.
// Pure JS, no browser / Three.js imports, so it can be unit-tested with node.
// See .kiro/specs/interior-design-deco-switch/design.md for the data model.

export const ELEMENTS = ['wall', 'floor', 'sofa', 'curtain', 'rug', 'lamp', 'decor']
export const MATERIALS = ['matte', 'fabric', 'wood', 'metal']

const HEX = /^#[0-9a-fA-F]{6}$/

export function isHexColor (c) { return HEX.test(c || '') }

// Deterministic palettes the rule engine draws from (60/30/10, warm/cool kept consistent).
const RULE_PALETTES = {
  warm: [
    { accent: '#C96F4A', dominant: '#E8DCC8', secondary: '#A67C52' },
    { accent: '#B4552D', dominant: '#EFE3CE', secondary: '#8C6D4F' },
    { accent: '#D98E4A', dominant: '#F0E6D2', secondary: '#9C7B54' }
  ],
  cool: [
    { accent: '#E8B93C', dominant: '#DDE3E6', secondary: '#5A6B7A' },
    { accent: '#4A90A4', dominant: '#E4E9EC', secondary: '#6B7B84' },
    { accent: '#7FB069', dominant: '#E6EBE4', secondary: '#5F7263' }
  ],
  retro: [
    { accent: '#2E5E4E', dominant: '#F3E9D2', secondary: '#7A6A53' },
    { accent: '#A64B2A', dominant: '#F5EEDC', secondary: '#6E5B3E' },
    { accent: '#3E6B8A', dominant: '#EFE7D3', secondary: '#8A6F4D' }
  ]
}

function hashSeed (seed) {
  let h = 0
  for (const ch of String(seed)) h = (h * 31 + ch.charCodeAt(0)) >>> 0
  return h
}

// Map a 60/30/10 palette onto the 7 room elements. Warm/cool stays consistent
// within one scheme; decor (accent) always contrasts with the dominant wall colour.
function paletteToElements (palette) {
  return {
    wall: { color: palette.dominant, material: 'matte' },
    floor: { color: palette.secondary, material: 'wood' },
    sofa: { color: shade(palette.dominant, palette.secondary), material: 'fabric' },
    curtain: { color: palette.dominant, material: 'fabric' },
    rug: { color: shade(palette.secondary, palette.dominant), material: 'fabric' },
    lamp: { color: palette.accent, material: 'metal' },
    decor: { color: palette.accent, material: 'matte' }
  }
}

// Midpoint blend of two hex colours — used only to derive sofa/rug tones
// from the same palette, so a rule scheme never invents an off-palette colour.
export function shade (a, b) {
  const pa = parseInt(a.slice(1), 16)
  const pb = parseInt(b.slice(1), 16)
  const mix = (shift) => Math.round((((pa >> shift) & 255) + ((pb >> shift) & 255)) / 2)
  const r = mix(16); const g = mix(8); const bl = mix(0)
  return '#' + [r, g, bl].map((v) => v.toString(16).padStart(2, '0')).join('')
}

export function validateScheme (json) {
  const missing = []
  if (!json || typeof json !== 'object') return { ok: false, missing: ['<not an object>'] }
  if (!json.id || typeof json.id !== 'string') missing.push('id')
  if (!json.name || typeof json.name !== 'string') missing.push('name')
  if (!json.elements || typeof json.elements !== 'object') return { ok: false, missing: ['elements'] }
  for (const el of ELEMENTS) {
    const item = json.elements[el]
    if (!item) { missing.push(`elements.${el}`); continue }
    if (!HEX.test(item.color || '')) missing.push(`elements.${el}.color`)
    if (item.material && !MATERIALS.includes(item.material)) missing.push(`elements.${el}.material`)
  }
  return { ok: missing.length === 0, missing }
}

// Fill missing elements from the rule engine instead of shipping a half scheme.
export function completeScheme (json, seed = 'warm') {
  const fallback = RuleEngine.generate(seed)
  const elements = {}
  for (const el of ELEMENTS) {
    const item = json?.elements?.[el]
    elements[el] = item && HEX.test(item.color || '')
      ? { color: item.color, material: MATERIALS.includes(item.material) ? item.material : fallback.elements[el].material }
      : fallback.elements[el]
  }
  return {
    id: json?.id || `rule-${Date.now()}`,
    name: json?.name || fallback.name,
    source: json?.source === 'ai' ? 'ai' : 'rule',
    palette: json?.palette || fallback.palette,
    elements,
    ...(json?.prompt ? { prompt: json.prompt } : {})
  }
}

export const RuleEngine = {
  generate (seed = 'warm') {
    const family = RULE_PALETTES[seed] ? seed : 'warm'
    const list = RULE_PALETTES[family]
    const palette = list[hashSeed(seed + family) % list.length]
    const id = `rule-${family}-${hashSeed(seed) % 1000}`
    return {
      id,
      name: { warm: '暖系规则', cool: '冷系规则', retro: '复古规则' }[family] + ' · ' + id.slice(-3),
      source: 'rule',
      palette,
      elements: paletteToElements(palette)
    }
  }
}
