// AgentAdapter — one sentence -> Scheme JSON, via OpenRouter (direct browser call).
//
// Why not Kiro agent hooks: checked kiro.dev (2026-11-21). Kiro agent hooks are
// event-driven automations inside Kiro IDE / CLI / Web agent sessions
// (.kiro/hooks/*.json, triggers like UserPromptSubmit / PostFileSave; actions run
// a shell command in the project root or inject a prompt into the agent's
// conversation). There is no public HTTP endpoint a static webpage can call to
// invoke a Kiro agent on demand, and the Crew SDK/gateway is for apps hosted
// inside Crew, not public static sites. So the web app talks to an LLM directly
// through OpenRouter instead; Kiro credits are not consumed by the app.
// See design.md "风险与兜底" for the full conclusion.
//
// Honesty rules enforced here:
// - The UI labels a scheme "AI 生成" only when a real model response produced it.
// - Every failure (no key / offline / timeout / HTTP error / bad JSON) falls back
//   to a deterministic rule variant, labelled "规则", with the reason reported.
// - Model JSON is parsed, completed by the rule engine, then validated; a bad
//   result never reaches the 3D view.
// - The user's OpenRouter key lives only in this browser's localStorage. It is
//   never written into code, docs, or the repo. Clearing it removes it.

import { RuleEngine, completeScheme, isHexColor, validateScheme, ELEMENTS } from './scheme.js'

export const OPENROUTER_URL = 'https://openrouter.ai/api/v1/chat/completions'
export const DEFAULT_MODEL = 'openai/gpt-4o-mini'
const KEY_STORAGE = 'decoswitch.openrouter.key'
const MODEL_STORAGE = 'decoswitch.openrouter.model'

function storageGet (k) {
  try { return typeof localStorage !== 'undefined' ? localStorage.getItem(k) || '' : '' } catch { return '' }
}
function storageSet (k, v) {
  try {
    if (typeof localStorage === 'undefined') return
    if (v) localStorage.setItem(k, v); else localStorage.removeItem(k)
  } catch { /* private mode etc: key simply isn't persisted */ }
}

export function getStoredKey () { return storageGet(KEY_STORAGE) }
export function setStoredKey (key) { storageSet(KEY_STORAGE, String(key || '').trim()) }
export function getStoredModel () { return storageGet(MODEL_STORAGE) || DEFAULT_MODEL }
export function setStoredModel (model) { storageSet(MODEL_STORAGE, String(model || '').trim()) }

const SYSTEM_PROMPT = [
  'You are an interior design assistant for a 3D living-room app.',
  'Reply with ONLY a JSON object, no markdown fences, no explanation.',
  'The JSON must have exactly this shape:',
  '{"name": "short scheme name", "palette": {"dominant": "#RRGGBB", "secondary": "#RRGGBB", "accent": "#RRGGBB"},',
  ' "elements": {"wall": {"color": "#RRGGBB", "material": "matte"}, "floor": {"color": "#RRGGBB", "material": "wood"},',
  ' "sofa": {"color": "#RRGGBB", "material": "fabric"}, "curtain": {"color": "#RRGGBB", "material": "fabric"},',
  ' "rug": {"color": "#RRGGBB", "material": "fabric"}, "lamp": {"color": "#RRGGBB", "material": "metal"},',
  ' "decor": {"color": "#RRGGBB", "material": "matte"}}}',
  'Rules: follow a 60/30/10 split (dominant 60%, secondary 30%, accent 10%);',
  'keep warm/cool consistent within one scheme; accent must contrast with dominant;',
  'materials only from matte|fabric|wood|metal; every color a 6-digit hex string.'
].join('\n')

// Deterministic rule variant from a seed phrase — the fallback for every AI failure.
export function ruleFallback (prompt) {
  const seed = (prompt || '').trim() || 'warm'
  const family = /冷|灰|蓝|绿/.test(seed) ? 'cool' : /复古|奶油|旧/.test(seed) ? 'retro' : 'warm'
  const scheme = RuleEngine.generate(family)
  scheme.name = `规则 · ${seed.slice(0, 12) || family}`
  return scheme
}

export const ERROR_TEXT = {
  NO_KEY: '未填 OpenRouter key：先在下方粘贴 key（只存本机浏览器），或直接用规则引擎。',
  OFFLINE: 'AI 请求失败（网络不通或被拦截），已用规则方案兜底。',
  TIMEOUT: 'AI 请求超时（30 秒），已用规则方案兜底。',
  BAD_JSON: 'AI 返回的内容解析失败，已用规则方案兜底。',
  EMPTY: 'AI 返回的方案没有可用配色，已用规则方案兜底。'
}
export function errorText (code) {
  if (ERROR_TEXT[code]) return ERROR_TEXT[code]
  if (typeof code === 'string' && code.startsWith('HTTP_')) {
    return `AI 请求被拒（HTTP ${code.slice(5)}，可能是 key 无效或模型名不对），已用规则方案兜底。`
  }
  return `AI 请求失败（${code}），已用规则方案兜底。`
}

function stripFences (text) {
  return String(text).trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '')
}

// Parse one model reply into a Scheme.
// Returns { scheme } on success, { error: 'BAD_JSON' | 'EMPTY' } otherwise.
// Missing or illegal element colours are completed from the rule engine;
// if nothing usable survives from the model, the reply is rejected outright.
export function parseAiScheme (text, prompt) {
  let json
  try { json = JSON.parse(stripFences(text)) } catch { return { error: 'BAD_JSON' } }
  if (!json || typeof json !== 'object') return { error: 'BAD_JSON' }
  const validCount = ELEMENTS.filter((el) => isHexColor(json.elements?.[el]?.color)).length
  if (validCount === 0) return { error: 'EMPTY' }
  const scheme = completeScheme(json)
  scheme.source = 'ai'
  scheme.id = `ai-${Date.now()}`
  scheme.name = typeof json.name === 'string' && json.name.trim()
    ? json.name.trim().slice(0, 24)
    : `AI · ${(prompt || '').trim().slice(0, 12) || '方案'}`
  if (prompt) scheme.prompt = prompt
  // The shelf tint reads palette.accent; a non-hex palette must never reach apply().
  if (!scheme.palette || !['dominant', 'secondary', 'accent'].every((k) => isHexColor(scheme.palette[k]))) {
    scheme.palette = RuleEngine.generate('warm').palette
  }
  return { scheme }
}

// One sentence -> { ok: true, scheme } or { ok: false, error, fallback }.
// opts: { key, model, fetchFn, timeoutMs } — fetchFn/timeoutMs exist for tests.
export async function generateScheme (prompt, opts = {}) {
  const key = (opts.key ?? getStoredKey() ?? '').trim()
  if (!key) return { ok: false, error: 'NO_KEY', fallback: ruleFallback(prompt) }
  const model = (opts.model ?? getStoredModel() ?? DEFAULT_MODEL).trim()
  const fetchFn = opts.fetchFn ?? fetch
  const timeoutMs = opts.timeoutMs ?? 30000
  let res
  try {
    res = await fetchFn(OPENROUTER_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${key}`,
        'HTTP-Referer': typeof location !== 'undefined' ? location.origin : '',
        'X-Title': 'interior design deco switch'
      },
      body: JSON.stringify({
        model,
        messages: [
          { role: 'system', content: SYSTEM_PROMPT },
          { role: 'user', content: prompt }
        ],
        response_format: { type: 'json_object' },
        temperature: 0.7
      }),
      signal: AbortSignal.timeout(timeoutMs)
    })
  } catch (err) {
    const code = err?.name === 'AbortError' || err?.name === 'TimeoutError' ? 'TIMEOUT' : 'OFFLINE'
    return { ok: false, error: code, fallback: ruleFallback(prompt) }
  }
  if (!res.ok) return { ok: false, error: `HTTP_${res.status}`, fallback: ruleFallback(prompt) }
  let data
  try { data = await res.json() } catch { return { ok: false, error: 'BAD_JSON', fallback: ruleFallback(prompt) } }
  const text = data?.choices?.[0]?.message?.content
  if (typeof text !== 'string' || !text.trim()) {
    return { ok: false, error: 'BAD_JSON', fallback: ruleFallback(prompt) }
  }
  const parsed = parseAiScheme(text, prompt)
  if (parsed.error) return { ok: false, error: parsed.error, fallback: ruleFallback(prompt) }
  if (!validateScheme(parsed.scheme).ok) {
    return { ok: false, error: 'BAD_JSON', fallback: ruleFallback(prompt) }
  }
  return { ok: true, scheme: parsed.scheme }
}
