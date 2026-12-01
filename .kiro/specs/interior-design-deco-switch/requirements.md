# Requirements — interior design deco switch

> 来源：2026-11-06 Credits Request Form 已提交的计划句（用户点头后提交）——Frankenstein 赛道，把 3D room renderer、legacy rule engine for decor palettes、modern LLM agent 缝合成一个应用，一键生成并切换整套 decor schemes；WebGL、Kiro agent hooks、retro UI skin。以下把这句话展开成 V1 需求，超出 V1 的进 Deferred；具体措辞、房间类型、配色方案由用户复核后可改。

## V1 切片（一句话）

一个单房间 Web 应用：WebGL 渲染一个可换装的客厅，用户点一下，整套软装方案（墙色、沙发、窗帘、地毯、灯、饰品配色）一次性换掉；方案要么来自内置规则引擎，要么由 LLM agent 现场生成。

## User Story 1 — 一键换整套方案

- 作为室内设计师，我想要点一下就换掉整个房间的软装方案，以便快速给客户试不同的风格方向。

### Acceptance Criteria

- WHEN 用户点击任一方案卡片 THE SYSTEM SHALL 在 1 秒内把墙色、地面、沙发、窗帘、地毯、灯具、饰品的配色与材质一次性切换完毕，无逐件闪烁。
- WHEN 方案切换完成 THE SYSTEM SHALL 在 3D 视图中实时呈现新方案，用户无需刷新页面。
- WHEN 用户点击“换回” THE SYSTEM SHALL 恢复到上一个方案。

## User Story 2 — 规则引擎兜底（legacy rule engine）

- 作为用户，我想要即使不用 AI 也能拿到配色不出错的方案，以便离线或没额度时照常用。

### Acceptance Criteria

- WHEN 用户选择规则引擎方案 THE SYSTEM SHALL 按确定性规则生成方案：主色 60% / 辅色 30% / 点缀 10%，同组配色冷暖一致，点缀色与主色对比度足够区分。
- WHEN 规则引擎生成方案 THE SYSTEM SHALL 输出与 LLM 方案完全相同的 Scheme JSON 结构（见 design.md），两种来源可互换。
- WHEN 规则库中没有某件家具的配色规则 THE SYSTEM SHALL 用该家具材质的默认色兜底，不报错、不留空白。

## User Story 3 — LLM agent 现场生成方案（modern LLM agent）

- 作为用户，我想要用一句话（比如“暖一点的日式原木风”）让 agent 生成一整套方案，以便不用自己一件件挑。

### Acceptance Criteria

- WHEN 用户输入一句自然语言描述并提交 THE SYSTEM SHALL 调用 Kiro agent hooks 生成一份完整 Scheme JSON（覆盖 Story 1 列出的全部 7 类元素），缺项时由规则引擎补齐，不交半成品。
- WHEN agent 返回的 JSON 字段不合法或缺失 THE SYSTEM SHALL 拒绝该次生成并提示用户重试，不把坏方案刷进 3D 视图。
- WHEN 生成失败（无额度、无网络、超时） THE SYSTEM SHALL 明确提示原因，并提供“一键切回规则方案”的入口。

## User Story 4 — 3D 房间渲染（3D room renderer）

- 作为用户，我想要在一个 3D 客厅里直接看到方案效果，以便判断配色搭不搭。

### Acceptance Criteria

- WHEN 页面加载 THE SYSTEM SHALL 用 WebGL（Three.js）渲染一个带沙发、茶几、地毯、窗帘、落地灯、墙面、地板的单房间，首屏 3 秒内可见。
- WHEN 用户拖动 THE SYSTEM SHALL 支持旋转视角与缩放，帧率不跌出可接受范围（目标 30fps 以上）。
- WHEN 房间中某件家具在当前方案里没有对应模型 THE SYSTEM SHALL 只换它的颜色/材质，不移除该家具。

## User Story 5 — 复古界面（retro UI skin）

- 作为用户，我想要界面一眼看得出是复古风，以便和普通装修工具区分开。

### Acceptance Criteria

- WHEN 页面渲染 THE SYSTEM SHALL 全站使用同一套复古视觉：像素/CRT 质感标题、粗边框卡片、有限配色板，方案卡片与按钮风格一致。
- WHEN 用户在移动端打开 THE SYSTEM SHALL 保持方案卡片可点、3D 视图可拖，不出现横向溢出。

## User Story 6 — 交稿就绪

- 作为参赛者，我想要仓库与 Devpost 草稿在截止前对得上，以便 2026-12-05 06:00（北京时间）前交完。

### Acceptance Criteria

- WHEN 交稿时 THE SYSTEM SHALL 满足：仓库根目录含 `/.kiro`、项目为提交期内新建、README 写明运行方式与演示链接。
- WHEN 用户在 Devpost 填写 THE SYSTEM SHALL 提供可直接粘贴的项目简介（见 design.md 末尾的投稿文案草稿）。

## Out of Scope（明确不做，进 Deferred）

- 多房间、户型导入、上传自家照片生成 3D 房间
- 购买链接、真实商品库、价格
- 账号、登录、云端保存方案
- LLM 流式逐件生成（V1 只做整套一次生成）
