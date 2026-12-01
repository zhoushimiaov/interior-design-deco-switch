# Design — interior design deco switch

> 对应 requirements.md 的 V1 切片。技术选型以“单人两周能做完”为标准：无后端、静态部署；Kiro agent hooks 的调用问题已核实（见“风险与兜底”第 1 条：静态网页调不到，改走 OpenRouter 直连）。

## 架构概览

```
┌─────────────────────────────────────────────────┐
│  浏览器（静态页面，可直接部署到 Pages/任意静态托管） │
│                                                 │
│  Retro UI（HTML/CSS/JS，像素风皮肤）              │
│   ├─ 方案卡片栏：3 个内置方案 + 1 个“AI 生成”入口  │
│   ├─ 一句话输入框 → Agent 适配器                  │
│   └─ 3D 视图（Three.js WebGL 画布，轨道视角）      │
│                                                 │
│  Scheme JSON ── 唯一事实来源，规则引擎与 LLM 共用   │
│   ├─ RuleEngine：确定性配色规则（60/30/10、冷暖）  │
│   └─ AgentAdapter：OpenRouter 直连 → Scheme JSON   │
│      （key 由用户在浏览器里粘贴，只存 localStorage）│
│                                                 │
│  RoomRenderer：按 Scheme JSON 给 7 类元素上色/换材质│
│  + MODULO 置物架（vendored，见 src/alu/）：架体金属 │
│    色跟随当前 Scheme 的 accent 色，不参与 7 类校验  │
└─────────────────────────────────────────────────┘
```

三块“不兼容”的东西缝合点只有一处：Scheme JSON。渲染器不关心方案是谁生成的，规则引擎和 LLM 都只负责产出同一份 JSON——这就是 Frankenstein 的缝合线。

## 数据模型

```ts
// 一份方案 = 一个 Scheme，覆盖 requirements Story 1 的 7 类元素
interface Scheme {
  id: string;            // 如 "warm-japandi" / "rule-02" / "ai-<时间戳>"
  name: string;          // 展示名，如“暖日式原木”
  source: "rule" | "ai"; // 来源，UI 上可标出来
  palette: {             // 60/30/10
    dominant: string;    // 主色，如墙面
    secondary: string;   // 辅色，如沙发、地毯
    accent: string;      // 点缀，如抱枕、饰品
  };
  elements: {
    wall:       { color: string; material?: string };
    floor:      { color: string; material?: string };
    sofa:       { color: string; material?: string };
    curtain:    { color: string; material?: string };
    rug:        { color: string; material?: string };
    lamp:       { color: string; material?: string };
    decor:      { color: string; material?: string }; // 抱枕/摆件等小件
  };
  prompt?: string;       // AI 生成时保留用户原话，便于复现
}
```

- 内置方案 3 个：暖日式原木、冷灰现代、复古奶油——名字与配色用户可改，写死在 `schemes/builtin.json`。
- 颜色一律 hex 字符串；材质只用 `matte | fabric | wood | metal` 四档，避免贴图依赖。

## 接口与组件交互

| 调用 | 输入 | 输出 | 备注 |
|---|---|---|---|
| `RuleEngine.generate(seed)` | 风格种子（如 "warm"） | `Scheme` | 纯函数，无网络，可单元测试 |
| `AgentAdapter.generate(prompt)` | 一句话描述 | `Scheme` | OpenRouter 直连（见下节）；返回后先校验、补齐再交渲染 |
| `validateScheme(json)` | 任意 JSON | 通过/失败 + 缺失字段清单 | 7 类元素缺一不可，缺项由规则引擎补齐 |
| `RoomRenderer.apply(scheme)` | `Scheme` | 无 | 遍历 7 类元素改 color/material；失败时保持旧方案 |
| `UI.switchScheme(id)` | 方案 id | 无 | 切换后记一条历史，支持“换回” |

切换流程：用户点卡片/提交一句话 → 产出 Scheme → `validateScheme` → 通过才 `apply`，不通过则提示、不动当前视图。

## 房间模型（V1 只做一间客厅）

- 固定模型：沙发、茶几、地毯、窗帘、落地灯、两面墙、地板——全部用 Three.js 基础几何体拼，不加载外部模型文件，保证首屏快、部署零依赖。
- 视角：轨道控制器（OrbitControls），拖动旋转、滚轮缩放；默认机位为客厅斜 45°。
- **MODULO 置物架**：`src/alu/` 里 vendored 的 alu-extrusion-configurator 参数化置物架 builder（`buildShelf`，MIT，2026-11-21 同步），2 跨 × 3 层、1.14 m 宽 × 1.40 m 高，贴左墙放，不挡沙发与窗帘。架体金属色跟随当前 Scheme 的 accent 色；它不是 7 类 Scheme 元素之一，不参与 `validateScheme` 校验，`builtin.json` 结构不变。

## AgentAdapter（OpenRouter 直连，2026-11-21 接通）

- 调用：浏览器直接 POST `https://openrouter.ai/api/v1/chat/completions`（OpenAI 兼容格式，`response_format: {type: "json_object"}`，默认模型 `openai/gpt-4o-mini`，可在页面上改），30 秒超时。
- Key：用户在页面密码框里粘贴，只存本机 `localStorage`（`decoswitch.openrouter.key`），不进代码、不进文档、不进仓库；删掉输入框内容即清除。不填 key 点 AI 生成会提示并用规则方案兜底。
- 流程：模型返回 → `parseAiScheme`（去 markdown 围栏 → JSON.parse → `completeScheme` 补缺项/非法色 → 非 hex 的 palette 整体换规则 palette）→ `validateScheme` 通过才 `apply`，`source` 标 `"ai"`。
- 失败分级（见 `src/agent.js` 的 `ERROR_TEXT`）：`NO_KEY` / `OFFLINE`（网络异常）/ `TIMEOUT`（30 秒）/ `HTTP_xxx` / `BAD_JSON`（解析失败）/ `EMPTY`（模型没返回可用配色）——一律回落到按种子生成的规则变体，并在状态栏说清原因；“规则引擎生成”按钮就是一键切回规则方案的入口。
- 诚实标注：UI 只在真实模型返回时标“AI 生成”，其余一律标规则来源；坏 JSON 绝不刷进 3D 视图。

## 安全与边界

- 不收集用户输入以外的任何数据；一句话描述只发给 agent，不存服务器（本应用无服务器）。
- agent 返回内容只当作数据解析，不执行其中任何代码或指令。
- 无登录、无支付、无外部图片/模型加载；离线时规则方案与 3D 视图照常用，只有 AI 生成不可用。

## 风险与兜底

1. **Kiro agent hooks 不能从静态网页调用——已核实（2026-11-21 查 kiro.dev 官方文档）**：Kiro agent hooks 是 IDE / CLI / Web 会话内的事件驱动自动化（`.kiro/hooks/*.json`，触发器如 `UserPromptSubmit` / `PostFileSave`，动作是在项目根目录跑一条 shell 命令或向 agent 对话里注入一段提示词）。官方没有提供静态网页可调用的公开 HTTP 端点；Kiro Crew 的 SDK / Gateway（`@kirocrew/app-sdk`、localhost:5476）只服务 Crew 内托管的应用，不服务公开静态站；网上流传的 Kiro2api 之类是第三方逆向桥接，本项目不用。结论：**本应用的 LLM agent 改走 OpenRouter 直连**（用户自备 key，见上节），不消耗 Kiro credits；Kiro hooks 在本仓库只用于开发期自动化（`.kiro/hooks/test-on-save.json`：保存 src 代码后自动跑 `npm test`）。投稿文案如实写 OpenRouter 直连，不谎称接通了 Kiro hooks。
2. **额度**：4,000 Kiro credits 已兑换（2026-11-08），2026-12-31 过期；开发期省着用，规则方案先行，AI 生成只在联调与录演示时用。
3. **时间**：12-05 06:00 交稿；若 12-03 仍未联通 agent，砍 AI 生成、交规则版 + 3D 换装，不拖到最后一夜。

## 投稿文案草稿（Devpost 可直接粘贴，用户复核后改）

> interior design deco switch — 一键换掉整套软装方案。Frankenstein 式缝合：Three.js 房间渲染器 + 老派确定性配色规则引擎 + 现代 LLM agent，三者只通过一份 Scheme JSON 对话。点一张方案卡，或说一句“暖一点的日式原木风”，墙、沙发、窗帘、地毯、灯与饰品一次性全换；客厅里还放了一台真实的 MODULO 铝型材参数化置物架，架体金属色跟着方案走。LLM 经 OpenRouter 直连（用户自备 key），没网、没额度时规则引擎兜底，照样出方案。
