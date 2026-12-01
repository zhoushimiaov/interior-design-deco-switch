# Kiroween 2026 — Devpost 投稿文案草稿（待复核，未提交）

> 状态：草稿，2026-11-21 晚备好。底本是 `.kiro/specs/interior-design-deco-switch/design.md` 末尾的投稿文案草稿，按已建成的实物逐项核对过、扩成 Devpost 全字段。交稿截止 **2026-12-05 06:00（北京时间）**；Devpost 草稿名 interior design deco switch，账号 shimiaozhou@gmail.com。
>
> 诚实口径（已核实，不可改口）：Kiro agent hooks 没有网页可调的公开接口（2026-11-21 查 kiro.dev），所以网页端的 LLM 走 **OpenRouter 直连**，不消耗 Kiro credits；Kiro 在本项目里用于开发期——`.kiro/` steering、specs 和保存代码自动跑测试的 hooks。文案里不写“接通了 Kiro hooks”。另注意：`requirements.md` Story 3 里还写着“调用 Kiro agent hooks”，那是旧措辞，投稿时以这份草稿为准。

## 已核实、可直接用的事实

- Vite + Three.js 静态站，客厅 7 类元素（墙、地面、沙发、窗帘、地毯、灯、饰品），点卡片 1 秒内整套换方案；3 个内置方案：暖日式原木 / 冷灰现代 / 复古奶油；规则引擎按 60/30/10 出方案，冷暖一致。
- 一句话生成：页面贴自己的 OpenRouter key（只存本机 localStorage，不进代码和仓库），默认模型 `openai/gpt-4o-mini`，30 秒超时；模型返回先校验、补齐、非法色替换，通过才进 3D 视图；没 key、离线、超时、401、坏 JSON、空回复六种情况自动回落到规则变体并在状态栏说清原因；只有真实模型返回时才标“AI 生成”。
- 客厅左墙有一台真的 MODULO 参数化置物架（`src/alu/` vendored，MIT，2026-11-21 同步）：2040 型材、2 跨 × 3 层、1.14 m 宽 × 1.40 m 高，架体金属色跟随当前方案的 accent 色。
- 测试 24/24 通过，build 2.33 秒一次过；仓库里没有真实 key，尚未提交（git 已初始化，未 commit、无 remote）。
- 4,000 Kiro credits 已兑换，2026-12-31 过期；12-03 是检查点——到时 OpenRouter 还调不通就砍 AI、交规则版。

## Devpost 字段草稿（英文，投稿页直接粘贴）

**Title:** interior design deco switch

**Tagline:** One click swaps the whole living-room decor scheme — rule engine or LLM, your call.

**What it does:**
Interior designers try whole decor directions on a client in seconds, not one cushion at a time. This is a single-room WebGL app: a 3D living room where one click swaps the entire scheme — wall, floor, sofa, curtain, rug, lamp and decor — in under a second. Three built-in schemes ship with it (warm Japandi wood, cool grey modern, retro cream), or you type one sentence — "warmer Japandi, light wood" — and an LLM agent generates a full scheme on the spot. A real parametric MODULO aluminium-extrusion shelf (2040 profile, 2 spans × 3 tiers) stands against the left wall, its metal finish following each scheme's accent colour. A "switch back" button undoes any swap.

**How we built it (Frankenstein):**
Three pieces stitched through a single Scheme JSON — the seam is the whole design. A Three.js room renderer (basic geometry only, no external models, so first paint stays fast), a legacy-style deterministic rule engine (60/30/10 palette, warm/cool consistent, offline-safe), and a modern LLM agent. Kiro held the project together in development: `.kiro/` steering, specs and a test-on-save hook. One honest detour: Kiro agent hooks have no public web API for a static page (checked against kiro.dev), so the in-page agent calls the LLM via OpenRouter directly, with the user's own key pasted in the browser and stored only in localStorage. Every model reply is validated, completed and colour-checked before it touches the 3D view; bad JSON never reaches the room, and only a real model reply is ever labelled "AI generated". 24/24 tests pass; build takes 2.33 s.

**Challenges we ran into:**
The big one was the hooks assumption: the plan said "wire Kiro agent hooks into the page", and the docs say hooks are IDE/CLI event automation with no web endpoint. Rather than faking it, we re-routed to OpenRouter direct and rewrote the submission copy to say so. The other challenge was trust: an LLM can return a half scheme or an illegal colour, so the adapter completes missing fields, replaces illegal colours with a rule palette, and falls back to a rule variant with the reason named in the status bar across six failure modes (no key, offline, timeout, 401, bad JSON, empty reply).

**Accomplishments that we're proud of:**
Whole-scheme swaps in under a second with zero flicker; a rule engine that works fully offline; a real parametric shelf from the author's own MODULO configurator living inside the room; and a failure path that never lies about where a scheme came from.

**What we learned:**
A static page cannot call IDE automation, no matter how good the plan sentence sounds — check the API surface before building on it. And for AI-generated interiors, validation is the product: the JSON contract matters more than the model.

**What's next for interior design deco switch:**
More rooms (bedroom, kitchen), saved user schemes, and a shareable link per scheme.

**Built with:** Vite, Three.js, OpenRouter, Kiro (.kiro specs / steering / dev hooks), MODULO alu-extrusion-configurator

## 交稿前还缺的东西（tasks.md 第三阶段，TODO）

1. 本地自测清单：首屏 3 秒、切换 1 秒、拖动 30fps、移动端不溢出、离线规则版可用——须 shimiao 本地 `npm run dev` 跑过才算。
2. 录 60–90 秒演示视频：点卡片换方案 + 一句话生成一次。
3. 仓库链接：本地 git 已初始化但未 commit、无 remote，须建 GitHub 仓库并推上去，确认根目录含 `/.kiro`。
4. 截图 2–3 张（换方案前后 + AI 生成一次）。
5. 12-05 06:00 前在 Devpost 提交，提交后确认状态为已交、不是草稿。
