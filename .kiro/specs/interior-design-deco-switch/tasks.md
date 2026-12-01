# Tasks — interior design deco switch

> 每条任务对应 requirements 里的一条验收标准；状态用 [TODO] / [IN_PROGRESS] / [DONE]。时间锚点（北京时间）：交稿 2026-12-05 06:00；额度申请已不用管（码已兑换，2026-12-31 过期）。

## 第一阶段：骨架与规则版（先跑通，不依赖 AI）

- [DONE] 填实 requirements.md，定 V1 切片与 Deferred 清单（2026-11-21，按 11-06 已提交的 Frankenstein 计划句展开）
- [DONE] 写 design.md（Scheme JSON 缝合线、数据模型、兜底方案）
- [DONE] 搭静态工程：Vite + Three.js，`npm run dev` 能打开空白房间（对应 Story 4 首屏）——2026-11-21 原型已搭，`npm run build` 通过，preview 200
- [DONE] 用基础几何体拼出客厅 7 类元素 + OrbitControls 视角（Story 4）
- [DONE] 实现 `Scheme` 模型 + `RoomRenderer.apply`，点卡片 1 秒内整套切换（Story 1）
- [DONE] 写 3 个内置方案进 `schemes/builtin.json`（暖日式原木 / 冷灰现代 / 复古奶油），名字配色可改（Story 2）
- [DONE] 实现 `RuleEngine.generate`（60/30/10、冷暖一致）+ `validateScheme`（Story 2、Story 3 的校验）——`npm test` 5/5 通过
- [DONE] 复古 UI 皮肤：像素风标题、粗边框卡片、方案栏 + “换回”按钮，移动端不溢出（Story 5）

## 第二阶段：接 AI 生成

- [DONE] 按 Kiro agent hooks 文档接 `AgentAdapter.generate`，一句话 → Scheme JSON（Story 3）——2026-11-21 已核实：hooks 是 IDE/CLI 会话内自动化，静态网页调不到，改走 OpenRouter 直连（`src/agent.js`，key 用户自贴、只存 localStorage），结论写进 design.md“风险与兜底”
- [DONE] 生成失败的三种降级：无额度 / 无网络 / 超时，均提示原因 + 给“切回规则方案”入口（Story 3）——`NO_KEY` / `OFFLINE` / `TIMEOUT` / `HTTP_xxx` / `BAD_JSON` / `EMPTY` 六级回落到规则变体，状态栏说清原因，“规则引擎生成”即切回入口
- [DONE] 坏 JSON 拦截测试：缺字段、非法颜色值，不得刷进 3D 视图（Story 3）——`test/agent.test.js` 15 项：解析/补齐/非法色替换/围栏剥离/空回复/超时/HTTP 拒，全过
- [DONE] MODULO 置物架整合：alu 的 `buildShelf` 最小闭环 vendored 进 `src/alu/`（MIT，2026-11-21 同步），2 跨 × 3 层贴左墙，架体金属色跟随 Scheme accent；7 类 Scheme 契约不变，置物架不参与校验
- [TODO] 若 12-03 仍未联通 agent：砍 AI 生成，交规则版 + 3D 换装（见 design.md 风险 3）——注：Kiro hooks 路径已确认不可行，改走 OpenRouter；若 12-03 前 OpenRouter 也调不通，仍按此条砍 AI

## 第三阶段：交稿

- [TODO] 自测清单：首屏 3 秒、切换 1 秒、拖动 30fps、移动端不溢出、离线规则版可用
- [TODO] 录 60–90 秒演示视频（点卡片换方案 + 一句话生成一次）
- [TODO] README 写明运行方式与演示链接；核对仓库根目录含 `/.kiro`（Story 6）
- [TODO] Devpost 草稿补完：粘贴 design.md 末尾的投稿文案草稿（先复核），挂仓库链接与演示视频
- [TODO] 2026-12-05 06:00（北京时间）前提交；提交后在 Devpost 确认状态为已交，不是草稿
