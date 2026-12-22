# 高考物理满分宝典

> 把会做的全做对，把难的拆成会做的。

面向新高考物理（100 分制）的纯静态训练网站。它把「诊断漏洞 → 补齐概念 → 专项训练 → 错题复习 → 仿真模考 → 学习报告」串成一个可以每天执行的闭环：不堆资料，而是帮助学生找到丢分位置，并把该拿的分一分不丢。

- 在线地址（部署到 GitHub Pages 后）：`https://<你的用户名>.github.io/gaokao-physics-baodian/`
- 技术形态：Astro 静态输出 + React 交互岛，无后端、无数据库、无外部字体或 CDN；学习数据只保存在本机浏览器。
- 所有题目均为原创精编，不冒充历年真题；所有公式与结论以教材通用表述为准。

## 功能总览

| 页面 | 路径 | 说明 |
| --- | --- | --- |
| 首页 | `/` | 方法总览、今日任务入口、规范答卷示例、路线与八大模块入口 |
| 满分诊断 | `/diagnose/` | 16 道客观题覆盖八大模块，自动生成模块表现、层级表现与 14 天修复计划 |
| 满分路线 | `/path/` | 三阶起点路线、满分五关、考场时间策略 |
| 知识地图 | `/map/` | 八大模块总览、覆盖矩阵、16 节微课与训练入口、四张训练处方 |
| 微课详情 | `/lesson/<slug>/` | 16 节 MDX 微课：核心重构、母题精讲、易错警报、当堂检测（4 题） |
| 专项训练 | `/practice/` | 按模块 / 难度 / 题型自由组题，即时判分，解答题按评分点自评 |
| 仿真模考 | `/mock/` | 200 套原创 100 分 / 75 分钟仿真卷（每套 15 题）：试卷库搜索与筛选、计时、自由手写草稿纸、暂存恢复、到点自动交卷、解答题自评、成绩报告 |
| 错题本 | `/review/` | 自动归档未拿满分的题；1 / 3 / 7 / 21 / 45 天间隔复习、错因归类、重做与掌握度分级 |
| 公式速查 | `/formulas/` | 59 条公式与结论：适用条件、一句话理解、易错提醒；支持关键词搜索与模块筛选 |
| 学习报告 | `/progress/` | 学习统计、模块掌握度、14 天热力、模考记录、目标切换、JSON 备份导出 / 导入 / 清空 |
| 全站搜索 | `/search/` | 构建时生成静态索引，纯前端中文关键词检索，支持按微课 / 公式 / 题目 / 页面筛选 |
| 关于与说明 | `/about/` | 方法边界、隐私说明、FAQ |

内容规模：**8 大模块 · 16 节微课 · 1500 道原创题 · 59 条公式 · 16 题诊断 · 200 套 15 题仿真卷**。

## 技术栈

- [Astro](https://astro.build/) 7.5.1：静态站点生成、内容集合、MDX 集成
- React 19：训练、诊断、模考、错题本、公式速查、搜索、学习报告等交互岛
- MDX + `remark-math` + `rehype-katex`：微课正文数学公式静态渲染；题库 / 公式 / 首页公式在构建时预渲染为 HTML，客户端不引入 KaTeX 运行时
- TypeScript + Vitest：判分、诊断、模考、错题调度、进度、存储、搜索等纯逻辑与内容测试
- 零外部请求：界面文字使用系统字体栈，图标为内联 SVG，KaTeX 数学字体随构建自托管；无 CDN、第三方脚本或统计代码，适配 GitHub Pages 子路径

## 本地开发

环境要求：Node.js ≥ 22.23.4（`package.json` 的 `engines`），npm。

```bash
npm install
npm run dev        # 本地开发，默认 http://localhost:4321/
npm run validate   # astro check + vitest + astro build，一次跑完所有校验
npm run preview    # 预览 dist 生产构建
```

常用脚本：

| 脚本 | 作用 |
| --- | --- |
| `npm run dev` | 启动 Astro 开发服务器 |
| `npm run build` | 生成静态站点到 `dist/` |
| `npm run preview` | 本地预览 `dist/` |
| `npm run check` | `astro check`（TypeScript / Astro 诊断） |
| `npm run test` | `vitest run`（10 个测试文件、123 个用例） |
| `npm run validate` | `check` → `test` → `build`，提交前的完整校验 |

子路径构建（模拟 GitHub Pages 项目页）：

```bash
# PowerShell
$env:BASE_PATH = '/gaokao-physics-baodian/'
$env:SITE_URL = 'https://<用户名>.github.io'
npm run build
```

## 目录结构

```text
.
├─ .github/workflows/deploy.yml   GitHub Pages 自动部署工作流
├─ public/                        favicon、OG 图、robots、manifest、.nojekyll
├─ src/
│  ├─ components/                 交互岛与站点框架
│  │  ├─ Header.astro / Footer.astro / MobileTabBar.astro
│  │  ├─ HomeToday.tsx            首页「今天先做这一件事」
│  │  ├─ DiagnosticApp.tsx        满分诊断
│  │  ├─ PracticeApp.tsx / practice/QuestionRunner.tsx   专项训练
│  │  ├─ MockApp.tsx              仿真模考（200 套试卷库、答题、自评与报告）
│  │  ├─ ScratchPad.tsx           可复用草稿纸（Canvas 手写、笔色、橡皮、撤销、清空）
│  │  ├─ ReviewApp.tsx            错题本
│  │  ├─ FormulaExplorer.tsx      公式速查
│  │  ├─ ProgressApp.tsx          学习报告与备份
│  │  ├─ SearchApp.tsx            全站搜索
│  │  ├─ LessonPracticeApp.tsx    微课当堂检测
│  │  └─ question/QuestionParts.tsx  题目通用展示组件
│  ├─ content/lessons/            16 篇 MDX 微课
│  ├─ data/                       模块、题库（基础 / 扩展题 + generated 确定性生成器）、公式、试卷、站点文案
│  ├─ layouts/BaseLayout.astro    HTML 骨架、meta、JSON-LD、全站脚本
│  ├─ lib/                        判分 / 诊断 / 模考 / 错题 / 进度 / 存储 / 搜索等纯逻辑与测试
│  ├─ pages/                      路由页面（含 404 与 search-index.json 静态接口）
│  └─ styles/                     global.css（设计系统）+ pages.css（页面级样式）
├─ astro.config.mjs               站点配置（SITE_URL / BASE_PATH / 数学公式管线）
├─ DESIGN.md                      设计文档与验收记录
├─ PROGRESS.md                    开发进度、验证结果与修复记录
└─ HANDOFF.md                     交接文档
```

## 数据与隐私

- 不收集、不上传任何数据；没有账号系统、统计脚本或第三方请求。
- 学习记录保存在浏览器 `localStorage`：
  - `gkbaodian:settings:v1`：学习目标（`foundation` / `steady` / `full`）
  - `gkbaodian:progress:v1`：答题记录、微课完成、每日活动、诊断结果、模考记录
  - `gkbaodian:mistakes:v1`：错题本与复习调度
  - `gkbaodian:mock-session:v1`：未交卷的模考会话（含截止时间，刷新可恢复）
  - `gkbaodian:scratch:v1`：草稿纸手写笔迹（按模考会话 / 当前练习题隔离，归一化坐标保存）
- `localStorage` 不可用时自动降级为当前会话内存状态，不阻塞答题。
- 学习报告页支持导出 JSON 备份、校验后导入覆盖、二次确认清空。

## 部署到 GitHub Pages

仓库已包含 `.github/workflows/deploy.yml`：

1. 在 GitHub 新建仓库 `gaokao-physics-baodian`，把本地 `main` 分支推送上去。
2. 打开仓库 **Settings → Pages → Build and deployment → Source**，选择 **GitHub Actions**。
3. 推送到 `main` 后工作流自动运行：安装依赖 → `astro check`/构建（使用 `actions/configure-pages` 输出的 `origin` 与 `base_path`）→ 上传并部署 `dist/`。
4. 部署完成后访问 `https://<用户名>.github.io/gaokao-physics-baodian/`。

说明：

- 页面内所有链接、静态资源与 `search-index.json` 请求均通过 `withBase()` / `baseUrl` 适配子路径。
- `astro.config.mjs` 默认 `SITE_URL=https://seecrazy.github.io`、`BASE_PATH=/`，本地构建根路径；工作流中会注入真实站点与子路径。
- `public/.nojekyll` 已包含，避免 GitHub Pages 忽略以下划线开头的 `_astro/` 目录。

## 文档

- [`DESIGN.md`](./DESIGN.md)：设计概念、设计令牌、信息架构、学习引擎、页面模式、验收清单与验收记录
- [`PROGRESS.md`](./PROGRESS.md)：开发进度、测试与验证结果、问题修复记录、已知限制
- [`HANDOFF.md`](./HANDOFF.md)：交接说明、代码地图、关键约定、部署与排查

## 声明

本站题目与讲解为原创编写，仅用于学习训练，不代表或预测任何真实考试结果；公式与结论请以现行教材和考试要求为准。
