# Tech — interior design deco switch

> 已按 design.md 填实（2026-11-21）。

## 语言与框架

- TypeScript + Vite（静态站，无后端）；Three.js（WebGL 房间渲染，OrbitControls 视角）。

## 关键依赖

- `three`：房间与家具全部用基础几何体拼，不加载外部模型文件。
- Kiro agent hooks：只负责“一句话 → Scheme JSON”，返回后先校验再渲染；接不通时降级为规则版（见 design.md 风险与兜底）。
- 配色规则引擎：纯函数，无网络依赖，可单元测试。

## 约定

- 唯一事实来源是 `Scheme` JSON（见 design.md 数据模型）；渲染器、规则引擎、LLM 三方只通过它对话。
- 颜色一律 hex 字符串；材质只用 `matte | fabric | wood | metal` 四档。
- 命名：`Scheme` / `RuleEngine` / `AgentAdapter` / `RoomRenderer` / `validateScheme`；任务状态用 [TODO] / [IN_PROGRESS] / [DONE]。
