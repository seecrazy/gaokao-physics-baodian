# 交接文档 · 高考物理满分宝典

最后更新：2026-12-16
项目目录：`D:\Users\rhyth\GithubProjects\gaokao-physics-baodian`

## 1. 一分钟了解

- **是什么**：面向新高考物理（100 分制）的纯静态训练网站「高考物理满分宝典」，口号「把会做的全做对，把难的拆成会做的。」
- **怎么用**：诊断 → 微课 → 专项训练 → 错题本 → 仿真模考 → 学习报告，形成每天可执行的闭环。
- **内容规模**：8 模块、16 节 MDX 微课、64 道原创题、59 条公式、16 题诊断、1 套 100 分 / 75 分钟仿真卷（15 题）、搜索索引 180 条。
- **技术形态**：Astro 7.5.1 静态输出 + React 19 交互岛 + MDX/KaTeX 构建期渲染 + TypeScript + Vitest；无后端、无数据库、无 CDN、无统计脚本；学习记录只存在浏览器 `localStorage`。
- **当前状态**：全部功能与四份文档完成；`npm run validate` 退出码 0（0 errors / 0 warnings、9 files / 115 tests、28 pages）；根路径与子路径构建、三档无头 Chrome 审计、应用内浏览器冒烟均通过；本地 git 已初始化并提交，未 push。
- **先读什么**：产品与设计看 `DESIGN.md`；验证数据与修复记录看 `PROGRESS.md`；使用与部署看 `README.md`；改代码前看本文件第 3、4、7 节。

## 2. 环境、启动与常用命令

### 2.1 Node 与依赖

- `package.json` 要求 `node >= 22.23.4`。
- 本机已验证环境：**Node v24.24.0 + npm 11.21.3**。Node 不在系统默认 PATH，便携版位于 `%LOCALAPPDATA%\Temp\opencode\nodejs`。在新开的 PowerShell 中运行任何 `npm` / `node` 命令前先执行：

```powershell
$env:Path = "$env:LOCALAPPDATA\Temp\opencode\nodejs;" + $env:Path
```

- 依赖已安装在本机 `node_modules/`；重新拉取仓库后需要 `npm ci`（或 `npm install`）。

### 2.2 命令

| 命令 | 作用 |
| --- | --- |
| `npm run dev` | Astro 开发服务器（默认 `http://localhost:4321/`） |
| `npm run build` | 生产构建到 `dist/`（约 3 秒） |
| `npm run preview` | 预览 `dist/`（默认 `http://localhost:4321/`） |
| `npm run check` | `astro check` |
| `npm run test` | `vitest run`（9 个文件 / 115 个用例） |
| `npm run test:watch` | Vitest 监听模式 |
| `npm run validate` | 提交前完整校验：`astro check` → `vitest run` → `astro build` |

- 本地预览服务曾以后台进程运行在 `http://127.0.0.1:4321/` 并直接读取 `dist/`。如果端口被占用，先确认该进程或换端口。
- `dist/` 当前应为**根路径**构建产物。若做过子路径构建，务必清除环境变量后重跑 `npm run validate`：

```powershell
Remove-Item Env:BASE_PATH -ErrorAction SilentlyContinue
Remove-Item Env:SITE_URL -ErrorAction SilentlyContinue
npm run validate
```

### 2.3 模拟 GitHub Pages 子路径构建

```powershell
$env:BASE_PATH = '/gaokao-physics-baodian/'
$env:SITE_URL = 'https://seecrazy.github.io'
npm run build
# 验证完毕后记得移除两个环境变量，再重建根路径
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
│  │  ├─ questions/              8 个模块题库文件 + index.ts（QUESTIONS / 查询辅助）
│  │  ├─ formulas.ts             59 条公式
│  │  ├─ papers.ts               MOCK_PAPER（100 分 / 75 分钟 / 15 题）
│  │  ├─ diagnostic.ts           16 题 ID 与诊断元信息
│  │  ├─ site.ts                 站点名、导航、首页 / 路线 / 关于等静态文案
│  │  ├─ types.ts                Question / Paper / FormulaItem 等类型
│  │  └─ __tests__/content.test.ts   内容一致性与规模测试
│  ├─ lib/                       纯逻辑（可单测，不依赖 React）
│  │  ├─ paths.ts                BASE_URL / withBase / stripBase / isPathActive
│  │  ├─ math.ts                 renderMathHtml / renderQuestionViews / renderFormulaViews
│  │  ├─ quiz.ts                 填空归一化、单选 / 多选判分、作答文本
│  │  ├─ diagnostic.ts           诊断等级、模块统计、14 天计划
│  │  ├─ mock.ts                 仿真卷结构、评分（多选部分给分）、校验
│  │  ├─ review.ts               错题记录、间隔复习 1/3/7/21/45 天、错因
│  │  ├─ progress.ts             掌握度、模块统计、活动序列、连续天数
│  │  ├─ storage.ts              localStorage 读写、备份/恢复/清空、自定义事件
│  │  ├─ search-index.ts         构建期索引抽取（MDX 清洗、按分类聚合）
│  │  ├─ search.ts               归一化、分词、AND 检索排序、高亮、校验
│  │  ├─ date.ts / types.ts      日期工具与存储/诊断/模考类型
│  │  └─ __tests__/              8 个逻辑测试文件
│  ├─ components/                Astro 框架组件与 React 交互岛
│  ├─ layouts/BaseLayout.astro   HTML 骨架、meta/OG/JSON-LD、reveal 脚本、引入样式
│  ├─ pages/                     路由（见下表）
│  └─ styles/
│     ├─ global.css              设计令牌、基础组件、各交互岛样式（约 1.13 万行）
│     └─ pages.css               页面级样式与少量响应式修补（约 1400 行）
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
| `/lesson/[slug]/` | `src/pages/lesson/[slug].astro` | `LessonPracticeApp.tsx`（包装 `QuestionRunner`） |
| `/practice/` | `src/pages/practice.astro` | `PracticeApp.tsx` + `practice/QuestionRunner.tsx` |
| `/mock/` | `src/pages/mock.astro` | `MockApp.tsx` |
| `/review/` | `src/pages/review.astro` | `ReviewApp.tsx` |
| `/formulas/` | `src/pages/formulas.astro` | `FormulaExplorer.tsx` |
| `/progress/` | `src/pages/progress.astro` | `ProgressApp.tsx` |
| `/search/` | `src/pages/search.astro` | `SearchApp.tsx` |
| `/about/` | `src/pages/about.astro` | 静态 |
| `404` | `src/pages/404.astro` | 静态 |
| `/search-index.json` | `src/pages/search-index.json.ts` | 构建期生成 `dist/search-index.json` |

- 公共问答展示组件：`src/components/question/QuestionParts.tsx`。
- 自定义 hooks：`src/components/hooks.ts`（订阅 `gkbaodian:data-changed`，读取 progress / settings / mistakes）。
- 公式渲染工具：`src/lib/math.ts`。页面把 `QuestionView` / `FormulaView`（已带 `stemHtml`、`solutionHtml`、`formulaHtml` 等预渲染字段）作为 props 传给 React 岛，因此客户端 bundle 不包含 KaTeX 运行时。

## 4. 数据、存储与 URL 约定

### 4.1 内容入口与新增内容

- 新增 / 修改题目：改 `src/data/questions/<module>.ts`，再通过 `questions/index.ts` 导出；字段见 `src/data/types.ts`。解答题 `scoringPoints` 各项分值之和必须等于 `score`。
- 对应微课：`src/lib/../data/modules.ts` 的 `LESSONS` 与 `src/content/lessons/<slug>.mdx` 的 frontmatter 必须一致；微课当堂检测绑定该课 4 道题。
- 新增公式：改 `src/data/formulas.ts`（`id` 按模块编号，如 `f1-01`）。
- 新增仿真卷：改 `src/data/papers.ts`；分值结构由 `lib/mock.ts` 与内容测试校验。
- 修改内容规模后：同步更新内容测试、搜索索引统计（若数量变化）、README / DESIGN / PROGRESS 中的数字。

### 4.2 `localStorage` 键与备份

定义在 `src/lib/storage.ts`：

| 键 | 内容 |
| --- | --- |
| `gkbaodian:settings:v1` | `{ version: 1, goal: 'foundation' \| 'steady' \| 'full', updatedAt }` |
| `gkbaodian:progress:v1` | 答题记录 `attempts`、微课完成 `lessons`、每日活动 `activity`、最近诊断 `diagnostic`、模考记录 `mockAttempts`（最多 20 条，按 `attemptId` upsert） |
| `gkbaodian:mistakes:v1` | `{ version: 1, items: Record<questionId, MistakeRecord> }` |
| `gkbaodian:mock-session:v1` | 未交卷模考会话（答案、自评分、截止时间等），交卷或清空后移除 |

- 写入后派发 `window` 自定义事件 `gkbaodian:data-changed`，各交互岛通过 hooks 刷新。
- localStorage 不可用或数据损坏时回退到默认值或内存，不阻塞答题。
- 备份导出格式：`{ format: 'gaokao-physics-baodian-backup', version: 1, exportedAt, settings, progress, mistakes, mockSession }`；导入时由 `isBackupData()` 校验后再 `restoreBackup()`；`resetAllData()` 清空四个键。
- `ProgressApp` 导出使用 `Blob` + `a.download`，URL 释放延迟 1 秒（`setTimeout(() => URL.revokeObjectURL(url), 1000)`），避免下载被提前取消。

### 4.3 URL 参数

| 页面 | 参数 | 行为 |
| --- | --- | --- |
| `/practice/` | `?q=<questionId>` | 直接进入该题单题精练（如 `?q=m1-02`） |
| `/practice/` | `?module=<id>&tier=<basic\|medium\|hard>&type=<single\|multi\|fill\|solve>&count=<6\|10\|15\|all>` | 预筛选并自动开局（兼容 `difficulty` 参数） |
| `/formulas/` | `?module=<id>` | 预选模块 |
| `/formulas/` | `?focus=<formulaId>` | 自动切到公式所属模块、滚动并聚焦卡片（优先于 `module`） |
| `/search/` | `?q=<关键词>&category=<lesson\|formula\|question\|page>` | 初始搜索词与分类，输入时同步到地址栏 |
| 全站 | 内部链接均由 `withBase()` 或运行时 `baseUrl` 生成 | 不在模板 / 数据里硬编码带基路径的 href |

- `withBase()` 规则：外链、`mailto:`、`#...` 原样返回；`/` 返回 `BASE_URL`；其余去掉前导斜杠后拼到 `BASE_URL` 后。
- 搜索索引的 `items[].url` 是逻辑路径（如 `/lesson/linear-motion`、`/formulas?module=...`），`SearchApp` 通过 `joinUrl(baseUrl, item.url)` 生成最终链接；`SearchApp` 的 `indexUrl` 是 `withBase('/search-index.json')`，`baseUrl` 是 `withBase('/')`。

## 5. 视觉与样式约定

- 设计令牌在 `src/styles/global.css` 的 `:root`；页面级样式在 `src/styles/pages.css`，由 `BaseLayout.astro` 在 `global.css` 之后引入（`BaseLayout` 同时引入 `katex/dist/katex.min.css`）。
- 主色：`--paper #f3efe4`、`--white #fffdf7`、`--ink #12263a`、`--blue #1f57c3`、`--red #c34535`、`--gold #c39a4c`、`--green #1d7a63`；浅底小字必须用 `--gold-deep #7c5a1c` / `--red-deep #9b2f23` 等深色变体。
- 断点（CSS 实际值）：`max-width: 1120px`、`980px`、`760px`、`640px`；另有 `@media (max-width: 760px), (pointer: coarse)` 和 `prefers-reduced-motion: reduce`。
- 触控目标 ≥40×40px 必须写在**基础规则**里（不要只写进移动端媒体查询）；审计在 1280 宽下同样检查桌面控件。
- 每页只允许一个 `h1`（页面 Hero 或当前阶段标题），组件内标题从 `h2` 起并保持连续。
- 所有交互控件依赖全局 `:focus-visible`（3px 金色 outline 等），新增按钮 / 链接不要移除 outline。
- 对比度：正文与小字 ≥4.5:1、大字号 ≥3:1。新增颜色后需跑对比度检查（`cdp-audit.mjs` 会覆盖主要路由）。

## 6. 本轮验证工具与复跑方法

本轮无头 Chrome 审计脚本放在本机临时目录 `C:\Users\rhyth\AppData\Local\Temp\opencode\`，**未纳入仓库**；输出与截图在 `C:\Users\rhyth\AppData\Local\Temp\gkbaodian-audit\`。换机器或清理临时目录后需要重建脚本，或改为正式的 Playwright E2E。

| 脚本 | 用途 / 用法 |
| --- | --- |
| `cdp-audit.mjs` | 先确保预览服务在 `http://127.0.0.1:4321/` 且 `dist/` 为根路径构建；运行后对 13 条路由在 390 / 768 / 1280 三档检查溢出、`h1`、标题跳级、触控目标、对比度、控制台错误、focus-visible、reduced-motion。端口 9333。 |
| `cdp-overflow.mjs` | `node cdp-overflow.mjs 390 <route1> <route2> ...`，逐路由输出 `docSW`、`badCount`、超宽明细；用于 16 节微课复查（端口 9338）。 |
| `cdp-shot.mjs` | `node cdp-shot.mjs <width> <route> <selector> <outName>` 滚动到选择器并截图到 `gkbaodian-audit\screens\`（端口 9337）。 |
| `subpath-check.mjs` | 在子路径构建后运行，扫描 `dist/` 中 HTML/CSS 站内 URL 是否带 `BASE_PATH` 前缀；注意 JS 与 `search-index.json` 的逻辑路径不算静态错误。 |
| `scan-escaped.mjs` | 粗查 `dist/**/*.html` 是否含转义 KaTeX 等标记；它会把 `astro-island` props JSON 中为客户端准备的转义字符串（如 `&lt;svg`）也统计进去，需按上下文确认是否只是 props、不是可见文本。 |

无头 Chrome 路径：`C:/Users/rhyth/AppData/Local/Google/Chrome/Application/chrome.exe`；脚本以 `--headless=new --remote-debugging-port=<port> --user-data-dir=<临时目录> --no-first-run --disable-gpu` 启动，用 Node 内置 `fetch` / `WebSocket` 走 CDP。

### 应用内浏览器实测注意

- 应用内浏览器对部分 React 重渲染后的 `browser.click` 可能报 `DOM.getNodeForLocation failed`；可靠替代是 `browser.evaluate` 里 `el.focus()` 后发送 `browser.press({ key: "Enter" })`，文本输入先用 `browser.snapshot({ interactive: true })` 取 ref 再 `browser.fill`。
- 若在应用内浏览器手动测试，会写入该浏览器 profile 的 localStorage（`gkbaodian:*`）；这些记录只存在本机，不影响仓库与构建。
- 子路径构建验证后测试的 `dist/` 是带前缀产物，直接访问根路径预览会资源 404；先按 2.2 节重建根路径。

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
7. **样式文件很大**：`global.css` 约 1.13 万行、`pages.css` 约 1400 行。改选择器前先 grep 类名，注意大屏基础规则与 `@media` 内覆盖两处同步（例如 `.mock-toolbar__paper`、`.lesson-layout`、`.sample-answer-grid`）。
8. **可访问性不要回退**：`.lesson-article` 等网格子项已加 `min-width: 0`，公式块 `.katex-display` 允许内部横向滚动；新增网格列用 `minmax(0, 1fr)`，避免长公式撑破 390px 视口。不要把 40px 触控规则挪进媒体查询。
9. **搜索索引不存带 base 的 URL**：`SearchApp` 在运行时会拼 `baseUrl`；子路径审计不要直接对 `search-index.json` 的 `url` 做前缀断言，否则会产生误报。若修改 `SearchApp` 的 `joinUrl`，需同时检查 `indexUrl` 与结果链接都带前缀。
10. **`dist/`、`.astro/`、`node_modules/` 不入库**；`public/.nojekyll`、`og.svg`、`favicon.svg`、`site.webmanifest`、`robots.txt` 必须随仓库提交。

## 8. 后续可做（按优先级）

1. 在 CI 的 `deploy.yml` 构建步骤前加入 `npm run check && npm run test`（或直接 `npm run validate`），避免测试只靠本地执行。
2. 把本轮临时 CDP 验证沉淀为 Playwright 测试：诊断交卷、专项训练、解答题自评、模考计时 / 刷新恢复 / 到点交卷、错题复习、报告导出 / 导入 / 清空、搜索与公式筛选。
3. 补充移动端真机与 Safari / Firefox 冒烟，以及 Lighthouse 性能 / 可访问性评分。
4. 视产品需要扩展内容（更多微课、更多仿真卷）并同步内容测试与文档统计；当前诊断与仿真卷各只有 1 套固定组合。
5. Astro 提供 `z` 替代导入后清理 12 条 hints；考虑按路由拆小 `global.css` 以降低首屏样式体积。
6. 若未来要跨设备同步或账号系统，需要新增后端与隐私方案，会改变「纯静态、无服务端、本地存储」的当前边界，需先更新设计文档。

## 9. 交付核对清单

- [x] 四份文档齐全且一致：`DESIGN.md`、`PROGRESS.md`、`README.md`、`HANDOFF.md`
- [x] `npm run validate` 最近一次退出码 0（详见 `PROGRESS.md`）
- [x] 根路径构建与 `/gaokao-physics-baodian/` 子路径构建均已验证
- [x] 390 / 768 / 1280 三档无头审计全绿；全部 16 节微课额外溢出扫描 0 溢出
- [x] 应用内浏览器走通首页、专项训练、仿真模考、错题本、学习报告、公式速查、全站搜索
- [x] `.gitignore` 排除构建产物、依赖、`.astro`、环境变量文件
- [x] 本地 git 提交完成（未 push，远程仓库与 Pages 设置需接手人按 README 操作）
