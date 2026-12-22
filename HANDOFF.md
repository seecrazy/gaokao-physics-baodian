# 交接文档 · 高考物理满分宝典

最后更新：2026-12-22
项目目录：`/Users/xiaoyyu/GithubProjects/gaokao-physics-baodian`

## 1. 一分钟了解

- **是什么**：面向新高考物理（100 分制）的纯静态训练网站「高考物理满分宝典」，口号「把会做的全做对，把难的拆成会做的。」
- **怎么用**：诊断 → 微课 → 专项训练 → 错题本 → 仿真模考 → 学习报告，形成每天可执行的闭环。
- **内容规模**：8 模块、16 节 MDX 微课、1500 道原创题（单选 576 / 填空 256 / 多选 256 / 解答 412；难度基础 480 / 中档 532 / 压轴 488）、59 条公式、16 题诊断、200 套 100 分 / 75 分钟仿真卷（每套 15 题）、搜索索引 1616 条；模考作答与专项训练 / 微课检测内置自由手写草稿纸。
- **技术形态**：Astro 7.5.1 静态输出 + React 19 交互岛 + MDX/KaTeX 构建期渲染 + TypeScript + Vitest；无后端、无数据库、无 CDN、无统计脚本；学习记录只存在浏览器 `localStorage`。
- **当前状态**：全部功能、题库扩充至 1500 题与四份文档完成；`npm run validate` 退出码 0（90 files / 0 errors / 0 warnings / 12 hints、10 files / 123 tests、28 pages）；根路径与子路径构建、历史三档无头 Chrome 审计 / 冒烟均通过；本地 `main` 已提交并推送 `origin main`。
- **先读什么**：产品与设计看 `DESIGN.md`；验证数据与修复记录看 `PROGRESS.md`；使用与部署看 `README.md`；改代码前看本文件第 3、4、7 节。

## 2. 环境、启动与常用命令

### 2.1 Node 与依赖

- `package.json` 要求 `node >= 22.23.4`。
- 当前验证环境：**macOS + Node v24.14.0 + npm**（工作目录 `/Users/xiaoyyu/GithubProjects/gaokao-physics-baodian`）。
- 依赖通过 `npm ci` 安装（431 个包）。重新拉取仓库或 `node_modules/` 缺失时先执行 `npm ci`。

### 2.2 命令

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | Astro 开发服务器（默认 `http://localhost:4321/`） |
| `npm run build` | 生产构建到 `dist/`（约 3 秒） |
| `npm run preview` | 预览 `dist/`（默认 `http://localhost:4321/`） |
| `npm run check` | `astro check` |
| `npm run test` | `vitest run`（10 个文件 / 123 个用例） |
| `npm run test:watch` | Vitest 监听模式 |
| `npm run validate` | 提交前完整校验：`astro check` → `vitest run` → `astro build` |

- 本地预览服务可用 `npm run preview -- --host 127.0.0.1 --port 4321` 启动（后台运行时可 `astro preview stop` 停止）；端口被占用时先确认进程或换端口。
- `dist/` 当前应为**根路径**构建产物。若做过子路径构建，务必清除环境变量后重跑 `npm run validate`：

```bash
unset BASE_PATH SITE_URL
npm run validate
```

### 2.3 模拟 GitHub Pages 子路径构建

```bash
BASE_PATH='/gaokao-physics-baodian/' SITE_URL='https://seecrazy.github.io' npm run build
# 验证完毕后 unset BASE_PATH SITE_URL，再重建根路径
```

- `astro.config.mjs`：`normalizeBase()` 会规范化开头结尾斜杠；`site` 默认 `https://seecrazy.github.io`，`base` 默认 `/`。
- `.github/workflows/deploy.yml` 中 `actions/configure-pages` 输出 `origin` / `base_path` 注入 `SITE_URL` / `BASE_PATH`。推送到 `main` 后自动构建部署；仓库 Settings → Pages 的 Source 需选 **GitHub Actions**。
- `public/.nojekyll` 必须保留，否则 GitHub Pages 可能忽略 `_astro/`。

## 3. 代码地图

```text
.
├─ astro.config.mjs              site/base、MDX、React、unified 数学管线
├─ src/
│  ├─ content.config.ts          lessons 内容集合 schema
│  ├─ env.d.ts
│  ├─ content/lessons/*.mdx      16 篇微课
│  ├─ data/                      模块、题库、公式、试卷、诊断、站点文案与类型
│  │  ├─ modules.ts              8 模块、16 课元数据、getLesson 等
│  │  ├─ questions/              8 个模块基础题 + 8 个 `*-extra.ts` 扩充题 + generated/（factory.ts + 8 个 `*-generated.ts`，共 1300 题）+ index.ts（共 1500 题）
│  │  ├─ formulas.ts             59 条公式
│  │  ├─ papers.ts               第 1 套 MOCK_PAPER + 确定性生成的 199 套（PAPERS 共 200 套）
│  │  ├─ diagnostic.ts           16 题 ID 与诊断元信息
│  │  ├─ site.ts                 站点名、导航、首页 / 路线 / 关于等静态文案
│  │  ├─ types.ts                Question / Paper / FormulaItem 等类型
│  │  └─ __tests__/content.test.ts   内容一致性与规模测试（1500 题、200 套卷）
│  ├─ lib/                       纯逻辑（可单测，不依赖 React）
│  │  ├─ paths.ts                BASE_URL / withBase / stripBase / isPathActive
│  │  ├─ math.ts                 renderMathHtml / renderQuestionViews / renderFormulaViews
│  │  ├─ quiz.ts                 填空归一化、单选 / 多选判分、作答文本
│  │  ├─ diagnostic.ts           诊断等级、模块统计、14 天计划
│  │  ├─ mock.ts                 仿真卷结构、评分（多选部分给分）、校验
│  │  ├─ scratch.ts              草稿纸快照类型、解析 / 序列化、坐标与线宽夹紧、localStorage 持久化
│  │  ├─ review.ts               错题记录、间隔复习 1/3/7/21/45 天、错因
│  │  ├─ progress.ts             掌握度、模块统计、活动序列、连续天数
│  │  ├─ storage.ts              localStorage 读写、备份/恢复/清空、自定义事件、MAX_MOCK_ATTEMPTS=500
│  │  ├─ search-index.ts         构建期索引抽取（MDX 清洗、按分类聚合）
│  │  ├─ search.ts               归一化、分词、AND 检索排序、高亮、校验
│  │  ├─ date.ts / types.ts      日期工具与存储/诊断/模考类型
│  │  └─ __tests__/              9 个逻辑测试文件（含 scratch.test.ts）
│  ├─ components/                Astro 框架组件与 React 交互岛（含 ScratchPad.tsx）
│  ├─ layouts/BaseLayout.astro   HTML 骨架、meta/OG/JSON-LD、reveal 脚本、引入样式
│  ├─ pages/                     路由（见下表）
│  └─ styles/
│     ├─ global.css              设计令牌、基础组件、各交互岛样式（约 11,300 行）
│     └─ pages.css               页面级样式（含试卷库 / 草稿纸，约 1,780 行）
├─ public/                       favicon.svg / og.svg / robots.txt / site.webmanifest / .nojekyll
├─ DESIGN.md / PROGRESS.md / README.md / HANDOFF.md
└─ .github/workflows/deploy.yml
```

### 3.1 路由与入口文件

| 路由 | 入口 | 交互组件 |
| --- | --- | --- |
| `/` | `src/pages/index.astro` | `HomeToday.tsx`（今日任务） |
| `/diagnose/` | `src/pages/diagnose.astro` | `DiagnosticApp.tsx` |
| `/path/` | `src/pages/path.astro` | 静态 |
| `/map/` | `src/pages/map.astro` | 静态 + 学习状态展示 |
| `/lesson/[slug]/` | `src/pages/lesson/[slug].astro` | `LessonPracticeApp.tsx`（包装 `QuestionRunner`，含草稿纸） |
| `/practice/` | `src/pages/practice.astro` | `PracticeApp.tsx` + `practice/QuestionRunner.tsx`（含草稿纸） |
| `/mock/` | `src/pages/mock.astro` | `MockApp.tsx`（200 套试卷库 + 考试 + 报告 + `ScratchPad`） |
| `/review/` | `src/pages/review.astro` | `ReviewApp.tsx` |
| `/formulas/` | `src/pages/formulas.astro` | `FormulaExplorer.tsx` |
| `/progress/` | `src/pages/progress.astro` | `ProgressApp.tsx` |
| `/search/` | `src/pages/search.astro` | `SearchApp.tsx` |
| `/about/` | `src/pages/about.astro` | 静态 |
| `404` | `src/pages/404.astro` | 静态 |
| `/search-index.json` | `src/pages/search-index.json.ts` | 构建期生成 `dist/search-index.json` |

- 公共问答展示组件：`src/components/question/QuestionParts.tsx`；草稿纸组件 `src/components/ScratchPad.tsx`。
- `mock.astro` 只把 200 套试卷元数据与去重后的 1500 道 `renderQuestionViews` 传给 `MockApp`，不要在页面里渲染 200×15 份题面 HTML。当前 `/practice/`、`/review/` 的 `index.html` 约 45.4 MB，`/mock/` 约 40.6 MB（全量 1500 题视图预渲染）；若后续扩大题池或优化首屏，优先考虑按模块分片或按需加载题面。
- 自定义 hooks：`src/components/hooks.ts`（订阅 `gkbaodian:data-changed`，读取 progress / settings / mistakes）。
- 公式渲染工具：`src/lib/math.ts`。页面把 `QuestionView` / `FormulaView`（已带 `stemHtml`、`solutionHtml`、`formulaHtml` 等预渲染字段）作为 props 传给 React 岛，因此客户端 bundle 不包含 KaTeX 运行时。

## 4. 数据、存储与 URL 约定

### 4.1 内容入口与新增内容

- 新增 / 修改题目：基础题改 `src/data/questions/<module>.ts`，扩充题改 `src/data/questions/<module>-extra.ts`，生成题模板改 `src/data/questions/generated/<module>-generated.ts` / `factory.ts`，再通过 `questions/index.ts` 统一导出；字段见 `src/data/types.ts`。解答题 `scoringPoints` 各项分值之和必须等于 `score`。当前题库 1500 题：非实验模块每模块 186 题（单选 72 / 填空 32 / 多选 32 / 解答 50；基础 60 / 中档 66 / 压轴 60），实验模块 198 题（单选 72 / 填空 32 / 多选 32 / 解答 62；基础 60 / 中档 70 / 压轴 68）；总题型 576 单选 / 256 填空 / 256 多选 / 412 解答，总难度 480 基础 / 532 中档 / 488 压轴。生成题 ID 连续：非实验模块 `m*-25..186`，实验模块 `m8-33..198`；全部 1500 题题干互不相同。
- 对应微课：`src/lib/../data/modules.ts` 的 `LESSONS` 与 `src/content/lessons/<slug>.mdx` 的 frontmatter 必须一致；微课当堂检测绑定该课 4 道题。
- 新增公式：改 `src/data/formulas.ts`（`id` 按模块编号，如 `f1-01`）。
- 仿真卷：`src/data/papers.ts` 导出 `TOTAL_MOCK_PAPERS = 200`、`MAX_SHARED_QUESTIONS = 5`、`PAPERS`（`PAPERS[0] === MOCK_PAPER`）、`toChineseNumber`、`paperQuestionIds`、`paperPoints`、`computedPaperTotal`。除首套手工卷外，其余由固定种子 `mulberry32` 确定性生成，**不要使用 `Math.random`**；组卷约束（每卷 15 题不重复、覆盖 8 模块、卷间题目集合不同、任意两卷共享题目不超过 5 道、赋分等于题目 `score`）由内容测试强制校验。修改题池后可能需要重新确认生成器输出仍满足约束。
- 修改内容规模后：同步更新 `content.test.ts`、搜索索引统计 `search.test.ts`、源码中硬编码统计（`src/data/site.ts`、`src/lib/search-index.ts`、`src/components/SearchApp.tsx`、`src/pages/about.astro` 等）以及 README / DESIGN / PROGRESS / HANDOFF 中的数字。

### 4.2 `localStorage` 键与备份

定义在 `src/lib/storage.ts`：

| 键 | 内容 |
| --- | --- |
| `gkbaodian:settings:v1` | `{ version: 1, goal: 'foundation' \| 'steady' \| 'full', updatedAt }` |
| `gkbaodian:progress:v1` | 答题记录 `attempts`、微课完成 `lessons`、每日活动 `activity`、最近诊断 `diagnostic`、模考记录 `mockAttempts`（最多 500 条 `MAX_MOCK_ATTEMPTS`，按 `attemptId` upsert） |
| `gkbaodian:mistakes:v1` | `{ version: 1, items: Record<questionId, MistakeRecord> }` |
| `gkbaodian:mock-session:v1` | 未交卷模考会话（答案、自评分、截止时间等），交卷或清空后移除 |
| `gkbaodian:scratch:v1` | `{ version, key, strokes }` 草稿纸笔迹快照；模考键为 `mock:<attemptId>`，练习 / 微课键为 `practice:<questionId>` |

- 写入后派发 `window` 自定义事件 `gkbaodian:data-changed`，各交互岛通过 hooks 刷新。
- localStorage 不可用或数据损坏时回退到默认值或内存，不阻塞答题。草稿纸快照解析失败回退空画布；`clearScratch(key)` 只清除匹配隔离键的快照，避免跨卷 / 跨题误清。
- 备份导出格式：`{ format: 'gaokao-physics-baodian-backup', version: 1, exportedAt, settings, progress, mistakes, mockSession }`（**不包含草稿纸笔迹**）；导入时由 `isBackupData()` 校验后再 `restoreBackup()`；`resetAllData()` 清空 `STORAGE_KEYS` 中全部五个键（含 scratch）。
- `ProgressApp` 导出使用 `Blob` + `a.download`，URL 释放延迟 1 秒（`setTimeout(() => URL.revokeObjectURL(url), 1000)`），避免下载被提前取消。

### 4.3 URL 参数

| 页面 | 参数 | 行为 |
| --- | --- | --- |
| `/practice/` | `?q=<questionId>` | 直接进入该题单题精练（如 `?q=m1-02`） |
| `/practice/` | `?module=<id>&tier=<basic\|medium\|hard>&type=<single\|multi\|fill\|solve>&count=<6\|10\|15\|all>` | 预筛选并自动开局（兼容 `difficulty` 参数） |
| `/mock/` | `?paper=<paperId>` | 直接打开某套仿真卷（如 `?paper=mock-paper-037`；第 1 套 ID 为 `full-score-physics-01`，第 2–200 套为 `mock-paper-002`~`mock-paper-200`）；切换试卷时 `history.replaceState` 同步 |
| `/formulas/` | `?module=<id>` | 预选模块 |
| `/formulas/` | `?focus=<formulaId>` | 自动切到公式所属模块、滚动并聚焦卡片（优先于 `module`） |
| `/search/` | `?q=<关键词>&category=<lesson\|formula\|question\|page>` | 初始搜索词与分类，输入时同步到地址栏 |
| 全站 | 内部链接均由 `withBase()` 或运行时 `baseUrl` 生成 | 不在模板 / 数据里硬编码带基路径的 href |

- `withBase()` 规则：外链、`mailto:`、`#...` 原样返回；`/` 返回 `BASE_URL`；其余去掉前导斜杠后拼到 `BASE_URL` 后。
- 搜索索引的 `items[].url` 是逻辑路径（如 `/lesson/linear-motion`、`/formulas?module=...`），`SearchApp` 通过 `joinUrl(baseUrl, item.url)` 生成最终链接；`SearchApp` 的 `indexUrl` 是 `withBase('/search-index.json')`，`baseUrl` 是 `withBase('/')`。

## 5. 视觉与样式约定

- 设计令牌在 `src/styles/global.css` 的 `:root`；页面级样式在 `src/styles/pages.css`，由 `BaseLayout.astro` 在 `global.css` 之后引入（`BaseLayout` 同时引入 `katex/dist/katex.min.css`）。
- 主色：`--paper #f3efe4`、`--white #fffdf7`、`--ink #12263a`、`--blue #1f57c3`、`--red #c34535`、`--gold #c39a4c`、`--green #1d7a63`；浅底小字必须用 `--gold-deep #7c5a1c` / `--red-deep #9b2f23` 等深色变体。
- 草稿纸工具激活态为墨蓝底纸白字，危险操作（清空）用深红文字；移动端展开面板需避开 `.mobile-tabbar`。
- 断点（CSS 实际值）：`max-width: 1120px`、`980px`、`760px`、`640px`；另有 `@media (max-width: 760px), (pointer: coarse)` 和 `prefers-reduced-motion: reduce`。
- 触控目标 ≥40×40px 必须写在**基础规则**里（不要只写进移动端媒体查询）；审计在 1280 宽下同样检查桌面控件。
- 每页只允许一个 `h1`（页面 Hero 或当前阶段标题），组件内标题从 `h2` 起并保持连续。
- 所有交互控件依赖全局 `:focus-visible`（3px 金色 outline 等），新增按钮 / 链接不要移除 outline。
- 对比度：正文与小字 ≥4.5:1、大字号 ≥3:1。新增颜色后需跑对比度检查（`cdp-audit.mjs` 会覆盖主要路由）。

## 6. 本轮验证工具与复跑方法

2026-12-20 本轮的无头 Chrome 脚本放在本机临时目录 `/private/var/folders/80/ly2j6s_54lvd8xmc176zn0n00000gn/T/opencode/`（实际路径随会话临时目录变化），**未纳入仓库**。换机器或清理临时目录后需重建脚本，或改为正式的 Playwright E2E。历史轮次的 Windows 脚本（`cdp-audit.mjs`、`cdp-overflow.mjs`、`cdp-shot.mjs`、`subpath-check.mjs`、`scan-escaped.mjs`）不在当前机器。

| 脚本 / 方法 | 用途 / 用法 |
| --- | --- |
| `cdp-smoke.mjs` | 先启动预览（`npm run preview -- --host 127.0.0.1 --port 4321`）与无头 Chrome（`--headless=new --remote-debugging-port=9333 --user-data-dir=<临时目录> --no-first-run --disable-gpu about:blank`）；运行 `node cdp-smoke.mjs` 覆盖试卷库搜索 / 筛选 / 选卷 / 深链、390px 模考作答、草稿纸绘制 / 撤销 / 换色 / 粗细 / 橡皮 / 收起重绘 / 清空确认、专项训练草稿纸隔离，共 35 项断言。 |
| `cdp-ext-audit.mjs` | 对 `/`、`/mock/`、`/mock/?paper=mock-paper-002`、`/practice/?q=m1-02`（自动展开草稿纸）、`/about/`、`/search/` × 390 / 768 / 1280 做 18 次检查：横向溢出、`h1`、标题跳级、非正文控件 ≥40×40px、控制台错误。 |
| 子路径静态扫描 | 子路径构建后用 Node 单行脚本遍历 `dist/**/*.html` 与 CSS，检查 `href/src/content/url()` 中 `/` 开头的站内地址是否以 `/gaokao-physics-baodian/` 开头，并核对 `search-index.json` 1616 条均为逻辑路径（2026-12-22 复跑：28 HTML + 1 CSS，882 条静态站内 URL 引用，漏前缀 0）。 |
| 历史 13 路由审计 | 2026-12-16 的 `cdp-audit.mjs` 覆盖 13 路由 × 390 / 768 / 1280 的溢出、`h1`、标题跳级、触控目标、对比度、控制台错误、focus-visible、reduced-motion；结果见 `PROGRESS.md` 3.3。 |

无头 Chrome 路径：`/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`；脚本以 `--headless=new --remote-debugging-port=<port> --user-data-dir=<临时目录> --no-first-run --disable-gpu` 启动，用 Node 内置 `fetch` / `WebSocket` 走 CDP。

### 无头实测注意

- 点击前先 `scrollIntoView({ block: 'center', inline: 'center', behavior: 'instant' })` 并等 ~250ms：站点开启 `scroll-behavior: smooth`，滚动动画中按旧坐标点击会落空（本轮冒烟最初即因此出现筛选未切换的假失败）。
- 若在应用内浏览器或同一 Chrome profile 手动测试，会写入该 profile 的 localStorage（`gkbaodian:*`）；这些记录只存在本机，不影响仓库与构建。冒烟使用临时 profile，避免污染日常数据。
- 子路径构建验证后 `dist/` 是带前缀产物，直接访问根路径预览会资源 404；先按 2.2 节重建根路径。

## 7. 关键注意事项（踩坑清单）

1. **MDX 块级公式必须使用多行 `$$` 围栏**。`remark-math` 把单行 `$$...$$` 当行内公式（`math-inline`），不会生成 `.katex-display`。新增微课块级公式请写成：
   ```mdx
   $$
   E=mc^2
   $$
   ```
2. **注入预渲染 HTML 必须用 `set:html`**。Astro 中 `{renderMathHtml(...)}` 会被转义成可见源码；React 岛中同理使用 `dangerouslySetInnerHTML` 或由通用组件处理好的 props。
3. **新增站内链接必须过 base**：Astro 页面用 `withBase('/path/')`；React 组件用传入的 `baseUrl`（来自 `withBase('/')`）拼接。数据层（如 14 天计划 `PlanDay.href`、搜索结果 `url`）只存逻辑根路径，渲染时再加基路径。
4. **Astro 7 Markdown 配置**：`astro.config.mjs` 使用 `unified({ remarkPlugins: [remarkMath], rehypePlugins: [[rehypeKatex, ...]] })` 作为 `markdown.processor`。不要再改回顶层 `markdown.remarkPlugins` / `rehypePlugins`（已弃用并触发 Astro 提示）。
5. **`astro check` 的 12 条 hints** 来自 `src/content.config.ts` 从 `astro:content` 导入的 `z` 被 Astro 7 标记 deprecated；不影响 0 errors / 0 warnings 结论。后续升级 Astro 时按官方迁移说明调整 schema 导入。
6. **字体**：界面文字用系统字体栈；KaTeX 数学字体（`dist/_astro/*.woff2|woff|ttf`）由 KaTeX 样式表引用并随构建自托管，不请求外网。不要手动往页面加 Google Fonts 或 CDN。
7. **样式文件很大**：`global.css` 约 11,300 行、`pages.css` 约 1,780 行。改选择器前先 grep 类名，注意大屏基础规则与 `@media` 内覆盖两处同步（例如 `.mock-toolbar__paper`、`.mock-library__*`、`.scratchpad__*`、`.lesson-layout`、`.sample-answer-grid`）。
8. **可访问性不要回退**：`.lesson-article` 等网格子项已加 `min-width: 0`，公式块 `.katex-display` 允许内部横向滚动；新增网格列用 `minmax(0, 1fr)`，避免长公式撑破 390px 视口。不要把 40px 触控规则挪进媒体查询。
9. **搜索索引不存带 base 的 URL**：`SearchApp` 在运行时会拼 `baseUrl`；子路径审计不要直接对 `search-index.json` 的 `url` 做前缀断言，否则会产生误报。若修改 `SearchApp` 的 `joinUrl`，需同时检查 `indexUrl` 与结果链接都带前缀。
10. **`dist/`、`.astro/`、`node_modules/` 不入库**；`public/.nojekyll`、`og.svg`、`favicon.svg`、`site.webmanifest`、`robots.txt` 必须随仓库提交。
11. **仿真卷生成必须确定性且可复现**：`src/data/papers.ts` 在模块顶层生成 200 套卷，使用固定种子 `mulberry32`，禁止 `Math.random` / `Date.now()`；改动题池或生成算法后必须跑 `content.test.ts` 确认每卷 15 题不重复、八模块覆盖、200 套卷题目集合各不相同。`PAPERS[0]` 必须仍是 `MOCK_PAPER`。
12. **草稿纸按隔离键存取**：模考用 `mock:${attemptId}`，专项训练 / 微课用 `practice:${current.id}`；`clearScratch(key)` 只删匹配快照。新增入口时不要直接 `localStorage.removeItem(STORAGE_KEYS.scratch)`，否则会误清其他卷 / 题的草稿。线条宽度按画布宽度比例存储，绘制时用 `stroke.width * canvasWidth`，不要再除以 360。
13. **提升 `MAX_MOCK_ATTEMPTS` 会改变存储上限**：当前为 500 以覆盖 200 套完成标记并容纳重做；`storage.test.ts` 断言该上限，修改时同步测试与四份文档。草稿纸不进 JSON 备份，但 `resetAllData()` 会清掉 scratch 键。
14. **生成题模板必须保证题干随变体唯一且数值统一格式化**：`src/data/questions/generated/factory.ts` 的 `generateModuleQuestions()` 会调用 `sanitizeText` 清理浮点噪声 / 科学计数法；新增或修改 `*-generated.ts` 时，题干 / 选项必须包含随变体变化且唯一的参数，所有数值插值使用 `fmt` 或保证为整数 / 有限小数，避免产生重复题干与 `0.30000000000000004` 类显示。修改生成器后必须跑 `content.test.ts`，并额外检查题干唯一性、字段与 LaTeX / `$` 配对。
15. **大题库预渲染 HTML 体积较大**：1500 题全量视图预渲染使 `/practice/`、`/review/` 约 45.4 MB、`/mock/` 约 40.6 MB；不要误把这些页面当轻量静态页。若后续继续扩题，应优先改造为题面分片 / 客户端按需加载，保持测试与搜索索引统计同步。

## 8. 后续可做（按优先级）

1. 在 CI 的 `deploy.yml` 构建步骤前加入 `npm run check && npm run test`（或直接 `npm run validate`），避免测试只靠本地执行。
2. 把临时 CDP 验证沉淀为 Playwright 测试：诊断交卷、专项训练、解答题自评、模考计时 / 刷新恢复 / 到点交卷 / 试卷库筛选与深链、草稿纸绘制与持久化、错题复习、报告导出 / 导入 / 清空、搜索与公式筛选。
3. 补充移动端真机与 Safari / Firefox 冒烟（重点：Canvas 草稿纸触控笔与手指绘制、`pointercancel` 处理），以及 Lighthouse 性能 / 可访问性评分。
4. 视产品需要继续扩充微课与题池；当前题库 1500 题、诊断 16 题固定组合，仿真卷为 200 套确定性生成。若继续扩题，先关注 `/practice/`、`/review/`、`/mock/` 预渲染 HTML 体积，并重新校验 200 套卷的卷间唯一性与搜索索引规模，同步四份文档统计。
5. 草稿纸可考虑增加备份导出 / 导入或更多笔色 / 压感支持，但需注意 `localStorage` 容量与快照点数上限（`scratch.ts` 中的条数 / 点数限制）。
6. Astro 提供 `z` 替代导入后清理 12 条 hints；考虑按路由拆小 `global.css` 以降低首屏样式体积。
7. 若未来要跨设备同步或账号系统，需要新增后端与隐私方案，会改变「纯静态、无服务端、本地存储」的当前边界，需先更新设计文档。

## 9. 交付核对清单

- [x] 四份文档齐全且一致：`DESIGN.md`、`PROGRESS.md`、`README.md`、`HANDOFF.md`
- [x] `npm run validate` 最近一次退出码 0（`astro check` 90 files / 0 errors / 0 warnings / 12 hints；`vitest` 10 files / 123 tests；`astro build` 28 pages）
- [x] 根路径与 `/gaokao-physics-baodian/` 子路径构建均已验证（2026-12-22 子路径 882 条静态站内 URL 引用 0 条漏前缀）
- [x] 2026-12-20 新增 / 受影响路由 6 条 × 三档 18 次无头审计全绿（溢出 0、`h1=1`、跳级 0、小触控目标 0、控制台错误 0）；2026-12-22 仅数据与生成模板变更，未改样式 / 交互，未重跑无头审计
- [x] 2026-12-20 模考试卷库 + 草稿纸 + 专项训练草稿纸冒烟 35 项断言全部通过
- [x] 2026-12-22 题库 1500 题唯一 ID / 唯一题干、模块 / 题型 / 难度分布、评分点与分值、200 套卷约束（最大共享 4 题 / 平均 0.14 题）校验通过
- [x] 历史 390 / 768 / 1280 全站 13 路由审计与 16 节微课溢出扫描通过（2026-12-16 记录，见 `PROGRESS.md`）
- [x] `.gitignore` 排除构建产物、依赖、`.astro`、环境变量文件
- [x] 本地提交并推送 `origin main`（`https://github.com/seecrazy/gaokao-physics-baodian.git`）
