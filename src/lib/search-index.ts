import { FORMULAS } from '../data/formulas';
import { getModule, MODULES } from '../data/modules';
import { PAPERS } from '../data/papers';
import { QUESTIONS } from '../data/questions';
import {
  ANSWER_TEMPLATE,
  EXAM_STEPS,
  EXAM_TIME_PLAN,
  FAQ,
  FIVE_GATES,
  PAIN_POINTS,
  SITE,
  START_ROUTES,
} from '../data/site';
import type { SearchIndex, SearchItem } from './search';

export interface LessonSearchInput {
  slug: string;
  title: string;
  summary: string;
  objectives: string[];
  checks: string[];
  body: string;
}

/** 把含 LaTeX 的题干/解析转成可检索的纯文本。 */
export function stripMathToText(value: string): string {
  return (value ?? '')
    .replace(/\$\$?/g, ' ')
    .replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g, ' $1/$2 ')
    .replace(/\\sqrt\{([^{}]+)\}/g, ' √$1 ')
    .replace(/\\(?:mathrm|text|mathbf)\{([^{}]*)\}/g, ' $1 ')
    .replace(/\\[,;:!]/g, ' ')
    .replace(/\\(?:quad|qquad|left|right|cdot|times|approx|leq|geq|neq|to|Rightarrow|rightarrow)/g, ' ')
    .replace(/\\[a-zA-Z]+/g, ' ')
    .replace(/[{}$^_]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

/** 粗粒度 Markdown/MDX 纯文本化，用于微课正文索引。 */
export function stripMarkdownToText(markdown: string): string {
  return stripMathToText(
    (markdown ?? '')
      .replace(/^---[\s\S]*?---/m, ' ')
      .replace(/```[\s\S]*?```/g, ' ')
      .replace(/^import\s.+$/gm, ' ')
      .replace(/<[^>]+>/g, ' ')
      .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
      .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
      .replace(/^\s{0,3}#{1,6}\s+/gm, ' ')
      .replace(/^\s*[-*+]\s+/gm, ' ')
      .replace(/^\s*\d+\.\s+/gm, ' ')
      .replace(/\|/g, ' ')
      .replace(/[*_`>#]/g, ' '),
  );
}

function truncate(text: string, max = 46): string {
  const clean = text.replace(/\s+/g, ' ').trim();
  return clean.length > max ? `${clean.slice(0, max)}…` : clean;
}

const TYPE_LABELS: Record<string, string> = {
  single: '单选',
  multi: '多选',
  fill: '填空',
  solve: '解答',
};

const TIER_LABELS: Record<string, string> = {
  basic: '基础',
  medium: '中档',
  hard: '压轴',
};

const PAGE_ITEMS: SearchItem[] = [
  {
    id: 'page-home',
    category: 'page',
    title: '首页 · 把会做的全做对，把难的拆成会做的',
    subtitle: '高考物理满分宝典',
    body: `${SITE.description} 满分诊断 知识地图 专项训练 仿真模考 错题本 公式速查 学习报告 今天先做这一件事`,
    keywords: ['首页', '满分', '物理', '高考', '训练系统'],
    url: '/',
  },
  {
    id: 'page-diagnose',
    category: 'page',
    title: '满分诊断 · 16 题定位漏洞',
    subtitle: '约 20 分钟 · 自动报告 + 14 天修复计划',
    body: '覆盖八大模块与基础、中档两个层级，每个模块 2 道客观题。交卷后生成等级、模块表现、错题回顾与 14 天修复计划，错题自动进入错题本。',
    keywords: ['满分诊断', '诊断', '16题', '14天计划', '定位漏洞', '薄弱模块'],
    url: '/diagnose',
  },
  {
    id: 'page-path',
    category: 'page',
    title: '满分路线 · 三阶起点路线与满分五关',
    subtitle: '筑基 75 分 / 进阶 88 分 / 冲顶 100 分',
    body: '按诊断起点选择路线，明确每周动作；满分五关：概念关、模型关、方法关、计算关、规范关；四步答题法与考场时间策略。',
    keywords: ['满分路线', '路线', '筑基路线', '进阶路线', '冲顶路线', '满分五关', '四步答题法', '时间分配'],
    url: '/path',
  },
  {
    id: 'page-map',
    category: 'page',
    title: '知识地图 · 八大模块与 16 节微课',
    subtitle: '学练入口 · 覆盖矩阵',
    body: `八大模块：${MODULES.map((module) => `${module.title}（${module.models.join('、')}）`).join('；')}。每节微课配 4 道精编题。`,
    keywords: ['知识地图', '模块', '微课', ...MODULES.map((module) => module.title)],
    url: '/map',
  },
  {
    id: 'page-practice',
    category: 'page',
    title: '专项训练 · 按模块、难度、题型组题',
    subtitle: '即时反馈 · 多选部分给分 · 解答题自评',
    body: `${QUESTIONS.length} 道原创精编题：单选、多选、填空、解答。可按模块、难度、题型和题量自由组题，做错自动进入错题本，解答题对照评分点自评。`,
    keywords: ['专项训练', '刷题', '练习', '组题', '错题本', '自评'],
    url: '/practice',
  },
  {
    id: 'page-mock',
    category: 'page',
    title: '仿真模考 · 100 分 / 75 分钟原创仿真卷题库',
    subtitle: '15 题 · 计时 · 草稿纸 · 暂存 · 自评报告',
    body: `单选 7 题、多选 3 题、实验 2 题、计算 3 题。支持 ${PAPERS.length} 套试卷选择与筛选、倒计时、草稿纸自由演算、答案自动暂存、刷新恢复、到时自动交卷、多选部分给分和解答题自评。`,
    keywords: ['仿真模考', '模考', '整卷', '100分', '75分钟', '倒计时', '草稿纸', '自评'],
    url: '/mock',
  },
  {
    id: 'page-review',
    category: 'page',
    title: '错题本 · 间隔复习与错因归类',
    subtitle: '1 / 3 / 7 / 21 / 45 天间隔复习',
    body: '到期复习、全部错题、待归因。三档反馈：还不会、有进步、已掌握；错因分类：审题疏漏、模型误判、规律误用、数学运算、规范表达、策略节奏、待归因。',
    keywords: ['错题本', '错题', '复习', '间隔复习', '错因', '归因'],
    url: '/review',
  },
  {
    id: 'page-formulas',
    category: 'page',
    title: '公式速查 · 高频公式、适用条件与易错提醒',
    subtitle: `${FORMULAS.length} 条公式 · 模块筛选 · 关键词搜索`,
    body: '每条公式包含标题、LaTeX 公式、一句话理解、适用条件和易错提醒，支持按模块筛选与关键词搜索。',
    keywords: ['公式速查', '公式', '适用条件', '易错提醒'],
    url: '/formulas',
  },
  {
    id: 'page-progress',
    category: 'page',
    title: '学习报告 · 统计、掌握度与备份恢复',
    subtitle: '学习天数 · 累计答题 · 全对率 · 待复习 · 微课完成 · 最佳模考',
    body: '展示六项核心指标、模块掌握度、最近 14 天学习热力条、诊断摘要、模考记录、目标设置与 JSON 备份恢复。数据只保存在本机浏览器。',
    keywords: ['学习报告', '进度', '统计', '导出', '备份', '恢复', '清空'],
    url: '/progress',
  },
  {
    id: 'page-search',
    category: 'page',
    title: '全站搜索 · 微课、公式、题目、页面',
    subtitle: '构建时静态索引 · 多关键词检索',
    body: '不依赖第三方搜索服务，构建时生成静态 search-index.json，支持微课、公式、题目与页面全文检索，多关键词 AND 匹配。',
    keywords: ['搜索', '全站搜索', '查找', '检索'],
    url: '/search',
  },
  {
    id: 'page-about',
    category: 'page',
    title: '关于与说明 · 方法边界、隐私与常见问题',
    subtitle: '原创声明 · 本地存储 · FAQ',
    body: `原创声明：站内题目均为原创精编。隐私：无需登录，学习记录只保存在浏览器 localStorage。${FAQ.map((item) => item.q).join('；')}`,
    keywords: ['关于', '说明', 'FAQ', '隐私', '原创', '常见问题'],
    url: '/about',
  },
];

export function buildSearchIndex(lessons: LessonSearchInput[]): SearchIndex {
  const items: SearchItem[] = [];

  // 页面
  items.push(...PAGE_ITEMS);

  // 微课
  for (const lesson of lessons) {
    items.push({
      id: `lesson-${lesson.slug}`,
      category: 'lesson',
      title: lesson.title,
      subtitle: '微课 · 核心重构 · 母题精讲',
      body: `${lesson.summary} ${lesson.objectives.join(' ')} ${lesson.checks.join(' ')} ${stripMarkdownToText(lesson.body)}`,
      keywords: ['微课', '核心重构', '母题精讲', '易错警报', '满分模板', ...(lesson.objectives ?? [])],
      url: `/lesson/${lesson.slug}`,
    });
  }

  // 公式
  for (const formula of FORMULAS) {
    const moduleTitle = getModule(formula.moduleId).title;
    items.push({
      id: `formula-${formula.id}`,
      category: 'formula',
      title: formula.title,
      subtitle: `${moduleTitle} · 公式速查`,
      body: `${stripMathToText(formula.formula)} ${formula.plain} 适用条件：${formula.condition} 易错提醒：${formula.caution}`,
      keywords: ['公式', formula.id, moduleTitle, formula.title],
      url: `/formulas?module=${formula.moduleId}&focus=${formula.id}`,
    });
  }

  // 题目
  for (const question of QUESTIONS) {
    const module = getModule(question.moduleId);
    const stemText = stripMathToText(question.stem);
    const bodyParts = [
      stemText,
      question.options?.map((option) => stripMathToText(option)).join(' ') ?? '',
      stripMathToText(question.answer),
      stripMathToText(question.solution),
      stripMathToText(question.commonMistake),
      stripMathToText(question.hint),
    ];
    items.push({
      id: `question-${question.id}`,
      category: 'question',
      title: truncate(stemText, 50),
      subtitle: `${module.title} · ${TYPE_LABELS[question.type] ?? question.type} · ${TIER_LABELS[question.tier] ?? question.tier} · ${question.id}`,
      body: bodyParts.join(' '),
      keywords: [
        '题目',
        question.id,
        module.title,
        ...module.models,
        TYPE_LABELS[question.type] ?? '',
        TIER_LABELS[question.tier] ?? '',
      ],
      url: `/practice?q=${question.id}`,
    });
  }

  // 站点方法与路线文案
  FIVE_GATES.forEach((gate) => {
    items.push({
      id: `gate-${gate.index}`,
      category: 'page',
      title: `满分五关 · ${gate.title}`,
      subtitle: `${gate.english} · 满分路线`,
      body: `达标标准：${gate.standard} 危险信号：${gate.signal} 训练动作：${gate.training}`,
      keywords: ['满分五关', gate.title, '五关', '方法'],
      url: '/path#gates',
    });
  });

  START_ROUTES.forEach((route) => {
    items.push({
      id: `route-${route.id}`,
      category: 'page',
      title: `${route.name} · ${route.targetLabel}`,
      subtitle: route.band,
      body: `${route.summary} 每周节奏：${route.weeklyPlan}。${route.phases
        .map((phase) => `${phase.weeks} ${phase.title}：${phase.focus}`)
        .join(' ')} 阶段检验：${route.checkpoint}`,
      keywords: ['满分路线', route.name, '路线', route.targetLabel],
      url: `/path#${route.id}`,
    });
  });

  EXAM_STEPS.forEach((step) => {
    items.push({
      id: `step-${step.index}`,
      category: 'page',
      title: `四步答题法 · ${step.title}`,
      subtitle: step.english,
      body: step.text,
      keywords: ['四步答题法', '答题法', step.title, '规范'],
      url: '/#method',
    });
  });

  ANSWER_TEMPLATE.forEach((row, index) => {
    items.push({
      id: `template-${index}`,
      category: 'page',
      title: `满分表达 · ${row.step}`,
      subtitle: '对象—过程—方程—结果—讨论',
      body: `${row.text} 示例：${stripMathToText(row.example)}`,
      keywords: ['满分表达', '规范表达', '答题模板', row.step],
      url: '/#sample-answer',
    });
  });

  PAIN_POINTS.forEach((pain) => {
    items.push({
      id: `pain-${pain.index}`,
      category: 'page',
      title: `为什么丢分 · ${pain.title}`,
      subtitle: pain.english,
      body: `${pain.body} 解决：${pain.fix}`,
      keywords: ['丢分', '学习方法', pain.title],
      url: '/#pain',
    });
  });

  EXAM_TIME_PLAN.forEach((plan, index) => {
    items.push({
      id: `time-plan-${index}`,
      category: 'page',
      title: `考场时间策略 · ${plan.segment}`,
      subtitle: plan.time,
      body: plan.advice,
      keywords: ['时间分配', '考场策略', '时间策略', plan.segment],
      url: '/path#time',
    });
  });

  FAQ.forEach((item, index) => {
    items.push({
      id: `faq-${index}`,
      category: 'page',
      title: item.q,
      subtitle: '常见问题',
      body: item.a,
      keywords: ['FAQ', '常见问题', '说明'],
      url: '/about#faq',
    });
  });

  return { version: 1, items };
}
