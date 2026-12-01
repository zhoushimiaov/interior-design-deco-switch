# interior design deco switch — Kiroween 2026

Devpost 投稿草稿名：interior design deco switch（2026-11-02 13:40 开草稿，Devpost 账号 shimiaozhou@gmail.com，尚未交完）。

## 关键时间（北京时间）

- 免费 4,000 Kiro 额度申请截止：**2026-12-02 04:00**（Resources 页，填 Kiro user ID 或 AWS account ID）
- 交稿截止：**2026-12-05 06:00**
- 入门 Build Session：2026-11-12 02:00（半夜场，看回放即可）
- 队伍：最多 3 人，也可单人

## 参赛硬性要求

- 只接受提交期内新建的项目
- 仓库根目录须含 `/.kiro` 目录（本骨架已满足）

## 骨架结构

```
.
├── README.md
├── index.html
├── src/
│   ├── main.js room.js scheme.js agent.js style.css
│   └── alu/            # MODULO 置物架 vendored（MIT，2026-11-21 同步）
├── public/schemes/builtin.json
├── test/               # node --test，24 项
└── .kiro/
    ├── steering/       # product / tech / structure（已填实）
    ├── hooks/          # test-on-save：保存 src 代码后自动跑 npm test
    └── specs/
        └── interior-design-deco-switch/
            ├── requirements.md  # 需求（EARS 格式，已填实）
            ├── design.md        # 技术设计（已填实）
            └── tasks.md         # 实施清单（第一、二阶段已做完）
```

## 下一步

1. ~~在 `.kiro/specs/interior-design-deco-switch/requirements.md` 里写清 V1 要做什么、不做什么，通过后再写 design、tasks~~ 已填实（2026-11-21，按 11-06 已提交的 Frankenstein 计划句展开）；用户 2026-11-21 14:01 说“开工”，客厅、3 个方案名和配色、V1 切片确认不改
2. **第一阶段原型已搭好（2026-11-21）**：Vite + Three.js 客厅、3 个内置方案、规则引擎、`npm test` 通过、`npm run build` 通过；本地跑 `npm run dev` 就能点卡片换方案
3. **第二阶段已做完（2026-11-21）**：① Kiro agent hooks 核实结论——hooks 是 IDE/CLI 会话内自动化，静态网页调不到，改走 **OpenRouter 直连**（`src/agent.js`，默认模型 `openai/gpt-4o-mini`，30 秒超时；失败六级回落到规则变体并说清原因；坏 JSON 绝不进 3D 视图；只在真实模型返回时标“AI 生成”）；② MODULO 参数化置物架 vendored 进 `src/alu/`（MIT，2026-11-21 同步），2 跨 × 3 层贴左墙，架体金属色跟随当前方案的 accent 色；③ 测试 24 项全过（`npm test`）、`npm run build` 通过、`vite preview` 200、builtin.json 能取到。真实浏览器 3D 帧率与首屏 3 秒在无头环境验不了，本地跑时看一眼
4. **本地跑**：`npm install`（一次）→ `npm run dev` 打开页面点卡片换方案；试 AI 生成：页面“OpenRouter API key”框里粘贴自己的 key（只存本机浏览器 localStorage，不进代码和仓库），写一句话点“AI 生成”。没 key 也能玩：点“规则引擎生成”或卡片
5. 12-05 06:00 前在 Devpost 交完（额度申请已不用管：码已兑换，2026-12-31 过期；第三阶段：自测清单、录 60–90 秒演示、补完 Devpost 草稿，见 tasks.md）

## 部署（线上体验）

纯静态站：`npm run build` 生成 `dist/`，托管到任意静态平台即可（Vercel / Cloudflare Pages / Netlify：构建命令 `npm run build`，输出目录 `dist`）。

AI 生成功能需要访问者在页面里填自己的 OpenRouter API key（只存本机浏览器 localStorage，不进代码和仓库）；没 key 也能用：点卡片换方案或点“规则引擎生成”。
