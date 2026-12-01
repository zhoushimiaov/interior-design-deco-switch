import { createRoom } from './room.js'
import { RuleEngine, completeScheme, validateScheme } from './scheme.js'
import {
  generateScheme, ruleFallback, errorText,
  getStoredKey, setStoredKey, getStoredModel, setStoredModel, DEFAULT_MODEL
} from './agent.js'
import './style.css'

const view = document.getElementById('view')
const cardsEl = document.getElementById('scheme-cards')
const statusEl = document.getElementById('status')
const revertBtn = document.getElementById('revert')
const promptInput = document.getElementById('prompt')
const aiBtn = document.getElementById('ai-generate')
const keyInput = document.getElementById('or-key')
const modelInput = document.getElementById('or-model')

// OpenRouter key/model: pasted by the user, kept only in this browser's
// localStorage — never in code, docs, or the repo.
keyInput.value = getStoredKey()
modelInput.value = getStoredModel()
keyInput.addEventListener('change', () => { setStoredKey(keyInput.value); setStatus(keyInput.value.trim() ? 'OpenRouter key 已保存到本机浏览器（可随时删掉）。' : 'OpenRouter key 已清除，AI 生成将用规则方案兜底。') })
modelInput.addEventListener('change', () => setStoredModel(modelInput.value))

const room = createRoom(view)
let builtin = []
let current = null
const history = []

function setStatus (text) { statusEl.textContent = text }

function switchScheme (scheme, label) {
  const check = validateScheme(scheme)
  if (!check.ok) { setStatus('方案无效，未切换：缺 ' + check.missing.join('、')); return }
  if (current) history.push(current)
  current = scheme
  room.apply(scheme)
  document.querySelectorAll('.scheme-card').forEach((el) =>
    el.classList.toggle('active', el.dataset.id === scheme.id))
  setStatus(`已切换：${scheme.name}（${scheme.source === 'ai' ? 'AI 生成' : '规则引擎'}）${label || ''}`)
  revertBtn.disabled = history.length === 0
}

async function loadBuiltin () {
  const res = await fetch('./schemes/builtin.json')
  const data = await res.json()
  builtin = data.schemes
  for (const scheme of builtin) {
    const card = document.createElement('button')
    card.className = 'scheme-card'
    card.dataset.id = scheme.id
    card.innerHTML = `<span class="swatches">${[scheme.palette.dominant, scheme.palette.secondary, scheme.palette.accent].map((c) => `<i style="background:${c}"></i>`).join('')}</span><span class="card-name">${scheme.name}</span><span class="card-src">规则 · 60/30/10</span>`
    card.addEventListener('click', () => switchScheme(scheme))
    cardsEl.appendChild(card)
  }
  switchScheme(builtin[0])
  setStatus('已加载 3 个内置方案，点卡片一键换整套软装。')
}

revertBtn.addEventListener('click', () => {
  const prev = history.pop()
  if (!prev) return
  const cur = current
  current = prev
  room.apply(prev)
  document.querySelectorAll('.scheme-card').forEach((el) =>
    el.classList.toggle('active', el.dataset.id === prev.id))
  setStatus(`已换回：${prev.name}`)
  revertBtn.disabled = history.length === 0
  void cur
})

// Rule-generated variant: one click, a deterministic scheme from a seed word.
document.getElementById('rule-generate').addEventListener('click', () => {
  const scheme = ruleFallback(promptInput.value)
  switchScheme(scheme, '（规则引擎按种子生成）')
})

// AI generation: OpenRouter direct call (see src/agent.js). Kiro agent hooks
// cannot be called from a static webpage — design.md "风险与兜底" has the
// verified conclusion. Only a real model reply is labelled "AI 生成"; every
// failure falls back to a rule variant and says why.
aiBtn.addEventListener('click', async () => {
  const prompt = promptInput.value.trim()
  if (!prompt) { setStatus('先写一句话，比如“暖一点的日式原木风”，再点 AI 生成。'); return }
  aiBtn.disabled = true
  setStatus('AI 生成中……（OpenRouter）')
  const result = await generateScheme(prompt, {
    key: keyInput.value.trim(),
    model: modelInput.value.trim() || DEFAULT_MODEL
  })
  aiBtn.disabled = false
  if (result.ok) {
    switchScheme(result.scheme)
  } else {
    switchScheme(result.fallback)
    setStatus(`AI 生成失败：${errorText(result.error)} 已切回规则方案；再点“规则引擎生成”可换一个。`)
  }
})

loadBuiltin().catch((err) => setStatus('内置方案加载失败：' + err.message))
