# 进度文档 · 高考物理满分宝典

最后更新：2026-12-16
当前状态：**MVP 全部完成，自动化校验与浏览器实测通过，已纳入本地 git 版本控制（未推送到远程）。**

## 1. 完成概览

| 工作项 | 状态 | 说明 |
| --- | --- | --- |
| 设计文档与视觉系统 | 完成 | 「实验手稿 × 评分朱批 × 满分印章」；设计令牌、组件语言、可访问性规范、响应式断点均已实现 |
| 内容数据层 | 完成 | 8 模块、16 节微课、64 道原创题、59 条公式、16 题诊断、15 题 / 100 分仿真卷（1 套） |
| 页面与路由 | 完成 | 11 个一级页面 + 16 个微课详情页 + 404 页面 = 28 个静态 HTML 输出；另有 `search-index.json` |
| 交互学习闭环 | 完成 | 诊断 → 微课当堂检测 → 专项训练 → 错题本复习 → 仿真模考 → 学习报告与 JSON 备份 |
| 检索 | 完成 | 构建期生成静态索引（180 条：页面 41 / 微课 16 / 公式 59 / 题目 64），客户端纯函数检索 |
| 测试 | 完成 | 9 个测试文件、115 个用例全部通过（内容一致性 + 全部核心逻辑） |
| 构建与部署 | 完成 | 根路径与 `/gaokao-physics-baodian/` 子路径构建验证；GitHub Actions Pages 工作流就绪 |
| 文档 | 完成 | `DESIGN.md`、`PROGRESS.md`、`README.md`、`HANDOFF.md` |
| 本地提交 | 完成 | 本地 `git init` + 首次提交；未 push、未配置远程 |

## 2. 内容与页面清单

### 2.1 内容规模（已由 `src/data/__tests__/content.test.ts` 校验）

- **8 大模块**：力学基础、曲线运动与万有引力、能量与动量、电场与电路、磁场与电磁感应、振动波与光、热学与近代物理、实验与规范。
- **16 节 MDX 微课**：每模块 2 节；每篇包含「核心重构 / 母题精讲 / 易错警报 / 当堂检测」，并带 frontmatter（目标、自检清单等）。16 页共 **68 个块级公式**（`.katex-display`）、807 处 KaTeX 输出，无转义泄漏。
- **64 道原创精编题**：每模块 8 题 = 3 单选 + 2 填空 + 1 多选 + 2 解答；难度分基础 / 中档 / 压轴；解答题含评分点且分值之和等于题目分值。
- **59 条公式与结论**：含标题、LaTeX 公式、一句话理解、适用条件、易错提醒。
- **16 题满分诊断**：每模块 2 题（基础 1 + 中档 1），约 20 分钟，生成模块表现、层级表现、错题回顾与 14 天修复计划。
- **1 套仿真卷**：满分 100 分 / 75 分钟 / 15 题（7 单选 × 4 + 3 多选 × 6 + 2 实验 × 8 + 3 计算 10 + 12 + 16）。
- **声明**：全部题目为原创精编，不冒充历年真题，不承诺或预测考试结果。

### 2.2 页面清单（28 个静态 HTML）

| 路由 | 页面 | 核心能力 |
| --- | --- | --- |
| `/` | 首页 | 方法总览、今日任务入口、规范答卷示例（KaTeX）、满分五关、八大模块入口 |
| `/diagnose/` | 满分诊断 | 16 题作答、交卷后报告、14 天计划、错题自动归档 |
| `/path/` | 满分路线 | 三阶路线、满分五关、考场时间策略 |
| `/map/` | 知识地图 | 八大模块、覆盖矩阵、16 节微课与训练入口、四张训练处方 |
| `/lesson/[slug]/`（16 页） | 微课详情 | MDX 正文、侧栏自检、4 题当堂检测、完成标记、上一课 / 下一课 |
| `/practice/` | 专项训练 | 按模块 / 难度 / 题型 / 数量组题，客观题即时判分，解答题按评分点自评 |
| `/mock/` | 仿真模考 | 计时、暂存与恢复、倒计时到点自动交卷、未答提醒、解答题自评、成绩报告 |
| `/review/` | 错题本 | 到期 / 全部 / 待归因筛选，1/3/7/21/45 天间隔复习，错因归类与掌握度分级 |
| `/formulas/` | 公式速查 | 59 条公式，关键词搜索、模块筛选、`?module=` / `?focus=` 定位、空状态清除 |
| `/progress/` | 学习报告 | 六项指标、模块掌握度、14 天活动热力、诊断摘要、模考记录、目标切换、JSON 备份 / 恢复 / 清空 |
| `/search/` | 全站搜索 | 静态索引、多关键词 AND、分类筛选、标题命中优先、高亮与摘要、URL 同步 `?q=` / `?category=` |
| `/about/` | 关于与说明 | 方法边界、隐私说明、FAQ |
| `/404` | 404 | 回到首页 / 知识地图 |

## 3. 验证记录（2026-12-16 最终一轮）

### 3.1 自动化校验：`npm run validate`

命令依次执行 `astro check && vitest run && astro build`，退出码 0。

- **类型 / Astro 检查**：70 files，**0 errors / 0 warnings / 12 hints**。提示均为 `src/content.config.ts` 中从 `astro:content` 导入的 `z` 在 Astro 7 中标记为 deprecated 的 TS 提示，不阻塞构建。
- **单元与内容测试**：**9 files / 115 tests 全部通过**（约 0.24s）。文件为 `date`、`diagnostic`、`mock`、`progress`、`quiz`、`review`、`search`、`storage` 及 `data/content`。
- **生产构建**：**28 pages built**，输出到 `dist/`。
- **根路径产物统计**：1 个 CSS（196,984 字节）、22 个 JS chunk（358,811 字节）、`search-index.json`（192,205 字节 / 180 条）、KaTeX 字体文件 59 个（19 woff2 + 20 woff + 20 ttf，用于数学公式，全部自托管）。

### 3.2 子路径构建验证（GitHub Pages 项目页场景）

环境变量：`BASE_PATH='/gaokao-physics-baodian/'`、`SITE_URL='https://seecrazy.github.io'`。

- `npm run build`：退出码 0，28 页构建成功。
- 站点级链接：canonical 为 `https://seecrazy.github.io/gaokao-physics-baodian/`，静态资源引用为 `/gaokao-physics-baodian/_astro/...`，`search-index.json` 请求地址通过 `withBase('/search-index.json')` 带前缀。
- 子路径静态扫描（核查构建产物中的 HTML / CSS 静态 URL 引用）：扫描 116 个文件、1,731 条 URL 属性 / 资源引用，**静态 HTML/CSS 中未加基路径的站内根路径 0 条**。
- 说明：JS chunk 中的站内路由常量和 `search-index.json` 的 `url` 字段保存的是**逻辑路径**（如 `/lesson/...`、`/formulas?module=...`），设计上在运行时通过 `baseUrl = withBase('/')` 与 `joinUrl()` 拼接，再用于 `href` 或导航，不属于静态漏前缀。扫描脚本已据此区分静态 URL 与运行时逻辑路径。
- 验证完成后已移除 `BASE_PATH` / `SITE_URL` 并重新执行根路径 `npm run validate`，当前 `dist/` 为根路径产物。

### 3.3 无头 Chrome 审计（`cdp-audit.mjs`，端口 9333）

- 覆盖 **13 条路由 × 390 / 768 / 1280 三档 = 39 次页面检查**：`/`、`/map/`、`/path/`、`/practice/`、`/diagnose/`、`/mock/`、`/review/`、`/formulas/`、`/search/`、`/progress/`、`/about/`、`/lesson/linear-motion/`、`/this-page-does-not-exist/`（预期 404 页面）。
- 每条路由 / 每档宽度结果：
  - 横向溢出 `overflow=0`；
  - `h1=1`（含 404 页面）；
  - 标题层级跳级 `skips=0`；
  - 正文与小字对比度违规 `contrast=0`；
  - 非正文控件小于 40×40px 的触控目标 `small=0`（正文内联链接除外，`prose 0`）；
  - 控制台错误 `err=0`（仅 `/this-page-does-not-exist/` 有预期的 404 资源日志）；
  - `.mobile-tabbar`：390 / 768 可见，1280 隐藏。
- 可访问性交互检查：键盘聚焦链接 `focusVisible=true`，`outline: solid 3px rgba(195, 154, 76, 0.72)`；`prefers-reduced-motion: reduce` 下 `htmlScroll="auto"`、reveal 动画 `none`、`opacity=1`、`transform=matrix(1,0,0,1,0,0)`。
- 报告输出：`C:\Users\rhyth\AppData\Local\Temp\gkbaodian-audit\report.json`，截图位于同目录 `screens\`。

### 3.4 全部 16 节微课溢出复查（`cdp-overflow.mjs`，端口 9338）

- 对 `dist/lesson/*` 全部 16 页分别在 390 / 768 / 1280 宽度检查（48 次页面检查）：**全部 `badCount=0` 且 `docSW == vw`**，无横向溢出（有效视口宽度 390 / 753 / 1265，后两者差值来自桌面滚动条）。
- 页面可见宽度检查：16 页的块级公式在 390 宽下若超宽，由 `.katex-display` 自身 `overflow-x: auto` 横向滚动，不撑开正文和页面。

### 3.5 应用内浏览器冒烟实测

在应用内浏览器打开本地预览 `http://127.0.0.1:4321/` 逐页操作，均无控制台错误：

- **首页**：`h1=1`；规范答卷示例的 KaTeX 正常渲染（`sample` 5 处、解析行 6 处、模板示例 4 处，共 15 处，无转义文本）；路线卡箭头 40×40，金色卡箭头实际颜色为 `rgb(124, 90, 28)`（`--gold-deep`）；导航链接、正文链接、训练处方链接高度均 ≥40px；无横向溢出。
- **专项训练**：直接打开 `/practice/?q=m1-02`，`h1=1`；填空题输入 `10` 回车提交，显示「答对了 得分 4 / 4」与 `answer-state--correct`，出现「上一题 / 完成本组练习 / 退出本组」按钮；标题层级仍为单 `h1`。
- **仿真模考**：进入时恢复未交卷会话（「上次模考尚未交卷 · 剩余 54:00 · 已作答 1/15」）；开始考试阶段后 `.mock-toolbar__paper` 成为唯一 `h1`，倒计时运行，答题卡可用，无横向溢出。
- **错题本**：3 个分段按钮高度 40px；键盘切到「全部错题」后 `aria-pressed=true`，显示 23 张错题卡。
- **学习报告**：目标先切到「基础补齐」再切回「冲刺满分」，写入 `gkbaodian:settings:v1`（`goal` 先为 `foundation` 后为 `full`）；大纲标题层级 `h1 → h2 → h3` 正常。
- **公式速查**：初始 59 张卡；模块筛选按钮高 40px，未激活文字颜色 `rgb(66, 89, 110)`；激活「力学基础 7」后为 7 张卡 / 1 组；搜索「洛伦兹」显示空状态与 48px 高的「清除全部筛选」按钮；点击后恢复 59 张卡、输入清空。
- **全站搜索**：点击快捷词「动能定理」→ URL 变为 `?q=动能定理`，显示「找到 21 条与 “动能定理” 相关的结果。」；切到「公式 59」分类 → 「找到 2 条与 “动能定理” 相关的结果（公式）。」；分段按钮高 40px。
- **持久化与存储**：目标切换写入 localStorage、模考未交卷会话可恢复；`storage.test.ts` 覆盖损坏数据回退、默认值、备份校验、`resetAllData` 清空与 `restoreBackup` 恢复（含 `mockSession` 置空场景）。

## 4. 问题修复记录

| # | 问题 | 根因 | 修复 | 验证 |
| --- | --- | --- | --- | --- |
| 1 | 首页规范答卷的 KaTeX 显示成 `&lt;span...` 源码文本 | Astro 模板用 `{expr}` 插值预渲染 HTML，被自动转义 | 首页三处改为 `set:html`：示例题干、解析行、模板示例 | `dist/index.html` 原生 KaTeX 15 处、转义 0；390/1280 截图与文本断言正常 |
| 2 | 微课中的 `$$...$$` 块级公式被当成行内公式 | `remark-math` 将单行 `$$...$$` 解析为行内数学（`math-inline`），不产生 `.katex-display` | 将 16 篇 MDX 中 68 个独占一行的 `$$...$$` 改为多行 `$$` 围栏 | 16 页 `.katex-display` 共 68 个；KaTeX 807 处；转义 0 |
| 3 | 390px 宽度下微课页横向溢出（`docSW=505`） | `.lesson-layout` 网格子项默认 `min-width:auto`，长公式的最小内容宽度把单栏网格撑开 | `.lesson-article / .lesson-prose / .lesson-sidebar` 加 `min-width:0`；980px 断点 `.lesson-layout` 单栏改 `minmax(0, 1fr)` | 16 节微课 × 3 档扫描 0 溢出 |
| 4 | 390px 宽度下公式速查页横向溢出 | 公式网格与工具栏列宽被内容推开 | `.formula-explorer / .formula-groups / .formula-toolbar` 用 `minmax(0, 1fr)`；`.formula-card` 加 `min-width:0` | 三档审计 `/formulas/` 溢出 0 |
| 5 | `astro check` 提示 `markdown.remarkPlugins` 等已弃用 | Astro 7 要求通过 `unified()` 配置 Markdown 处理器 | `astro.config.mjs` 从 `@astrojs/markdown-remark` 引入 `unified()`，在 `markdown.processor` 中配置 `remarkMath` 与 `rehypeKatex` | 重新构建后无 Markdown 弃用提示，公式与代码块正常 |
| 6 | 可访问性审计：答题页 / 模考页出现多个 `h1` 或标题跳级 | 组件内标题级别与页面 Hero 冲突；模考开始后工具栏仍用 `strong` | `QuestionRunner` 标题降为 `h2`；`MockApp` 引导标题改 `h2`，考试阶段试卷名改 `h1.mock-toolbar__paper`，同步 CSS 选择器与响应式规则 | 39 次审计 + 应用内浏览器模考阶段 `h1=1`、无跳级 |
| 7 | 对比度不足：金色箭头、半透明说明、未激活分类标签 | 使用 `--gold` 写小字、alpha 透明度偏低、继承色对比不足 | 箭头改 `--gold-deep`；`pages.css` 一处 alpha 0.48 → 0.66；`.formula-category-bar span` 基础色改 `--ink-3` | 无头审计 `contrast=0` |
| 8 | 多个链接 / 按钮的触控目标不足 40×40px | 原样式仅给部分按钮设最小高度，文字链接按行内文字高度计算 | 基础规则统一补齐 ≥40px：`.text-link`、`.segmented button/a`、`.breadcrumbs a`、`.brand`、`.nav-link`、`.nav-report-link`、页脚 / 路线卡 / 地图 / 处方 / 覆盖表 / 微课侧栏 / 公式分类按钮等；`.route-card__arrow` 固定 40×40 | 审计 `small=0`；应用内浏览器实测 40 / 48px |
| 9 | 公式筛选后键盘焦点丢失；导出备份后下载 URL 过早释放 | 条件渲染替换了焦点元素；同步 `revokeObjectURL` 可能取消下载 | 筛选后将焦点移回合适的分类控件；`ProgressApp` 延迟 1 秒 `URL.revokeObjectURL` | 审计交互 + 单测通过 |
| 10 | 首页 980px 以下「规范答卷」网格可能挤压 | 小屏网格列写 `1fr`，子项最小内容宽度不受限 | `pages.css` 的 `@media (max-width: 980px)` 改为 `minmax(0, 1fr)` | 390 截图正常、审计无溢出 |
| 11 | 子路径扫描把 JS / JSON 中的逻辑路径误报为漏基路径 | 逻辑路径按设计由运行时 `withBase` / `joinUrl` 拼接，静态检查未区分 | 调整检查口径：仅静态检查 HTML / CSS 中站点 URL 与资源引用；逻辑路径单独核对消费代码 | 子路径构建静态 0 条漏前缀；`search-index.json` 180 条逻辑路径与 `SearchApp` 拼接逻辑确认一致 |

## 5. 已知限制与后续建议

- **纯本地存储**：无账号、无后端、无跨设备同步；清浏览器数据会丢失记录，需用学习报告页导出 JSON 备份。
- **解答题与实验题为自评**：依据评分点勾选自评，依赖使用者如实作答；不提供拍照识别或自动批改。
- **内容边界**：原创精编按新高考物理 100 分制结构编写，但题目与模型不等同于任何省份当年真题，也不预测分数；教材表述与题型要求变化时需人工复核内容。
- **搜索能力**：多关键词 AND + 标题加权 + 片段摘要，不含拼音、错别字容错或语义搜索。
- **验证脚本未入库**：本轮无头 Chrome 审计 / 溢出扫描 / 子路径检查脚本位于本机临时目录，不是仓库内容；后续建议引入 Playwright 端到端用例并纳入 CI。
- **部署工作流当前只跑构建**：`.github/workflows/deploy.yml` 执行 `npm ci` + `npm run build` 后上传部署，尚未在 CI 中运行 `astro check` 与 Vitest；可在 Build 步骤前增加 `npm run check && npm run test`（或直接 `npm run validate`）。
- **检查提示**：`astro check` 仍有 12 条 `astro:content` 的 `z` 弃用 hints，非阻塞；Astro 后续版本提供替代导入后再迁移。
- **跨浏览器 / 性能未实测**：浏览器实测使用 Chromium（无头 Chrome 与应用内浏览器），未在 Safari / Firefox 或真实手机上测试，也未跑 Lighthouse；当前无 PWA / Service Worker 离线缓存。
- **算法 / 题量规模**：诊断与模考各只有 1 套固定组卷；继续扩充内容时需同步更新内容测试、搜索索引数量与四份文档中的统计数据。

## 6. 交付与提交

- 必需文档：`DESIGN.md`（设计与验收记录）、`PROGRESS.md`（本文件）、`README.md`（使用与部署说明）、`HANDOFF.md`（交接说明）。
- 版本控制：仓库已初始化 git 并完成本地提交；`.gitignore` 已排除 `node_modules/`、`dist/`、`.astro/`、`.env*`、`coverage/`、`*.log` 等，未提交构建产物和依赖。
- 远程：未执行 push，未配置远程仓库；按 README 的 GitHub Pages 步骤推送后由 Actions 自动构建部署。
