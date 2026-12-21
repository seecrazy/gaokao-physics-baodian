import { MODULES, type ModuleId } from './modules';
import { QUESTIONS } from './questions';
import type { Paper, PaperSection, Question } from './types';

/**
 * 原创精编仿真卷（一）：参照新高考物理 100 分制 15 题结构编写。
 * 7 单选 × 4 + 3 多选 × 6 + 2 实验 × 8 + 3 计算（10 + 12 + 16）= 100 分。
 */
export const MOCK_PAPER: Paper = {
  id: 'full-score-physics-01',
  title: '高考物理满分仿真卷（一）',
  subtitle: '100 分 · 75 分钟 · 原创精编',
  durationMinutes: 75,
  totalScore: 100,
  intro:
    '本卷参照新高考物理 100 分制结构编写：7 道单选、3 道多选、2 道实验、3 道计算，共 15 题。多选题全部选对得 6 分，选对但不全得 3 分，有错选得 0 分；实验题与计算题在交卷后按评分点自评。请按真实考试节奏作答：先易后难，卡题超过 3 分钟先跳过；考试中可随时回看修改，答案会自动保存在本机。',
  sections: [
    {
      id: 'single',
      title: '一、单项选择题',
      instruction: '本题共 7 小题，每小题 4 分，共 28 分。在每小题给出的四个选项中，只有一项符合题目要求。',
      questionIds: ['m1-06', 'm2-01', 'm3-06', 'm4-05', 'm5-06', 'm6-05', 'm7-05'],
      pointsByQuestion: {
        'm1-06': 4,
        'm2-01': 4,
        'm3-06': 4,
        'm4-05': 4,
        'm5-06': 4,
        'm6-05': 4,
        'm7-05': 4,
      },
    },
    {
      id: 'multi',
      title: '二、多项选择题',
      instruction:
        '本题共 3 小题，每小题 6 分，共 18 分。每小题有多个选项符合题目要求。全部选对得 6 分，选对但不全得 3 分，有错选或不答得 0 分。',
      questionIds: ['m1-03', 'm4-03', 'm6-03'],
      pointsByQuestion: {
        'm1-03': 6,
        'm4-03': 6,
        'm6-03': 6,
      },
    },
    {
      id: 'experiment',
      title: '三、实验题',
      instruction: '本题共 2 小题，每小题 8 分，共 16 分。请写出必要的文字说明、公式和结果；交卷后按评分点自评。',
      questionIds: ['m8-04', 'm8-08'],
      pointsByQuestion: {
        'm8-04': 8,
        'm8-08': 8,
      },
    },
    {
      id: 'calculation',
      title: '四、计算题',
      instruction:
        '本题共 3 小题，共 38 分（10 分 + 12 分 + 16 分）。请写出必要的文字说明、原始方程和重要演算步骤，只写最后答案不得分；交卷后按评分点自评。',
      questionIds: ['m3-08', 'm4-08', 'm5-08'],
      pointsByQuestion: {
        'm3-08': 10,
        'm4-08': 12,
        'm5-08': 16,
      },
    },
  ],
};

export const TOTAL_MOCK_PAPERS = 200;
/** 任意两套仿真卷允许共享的最大题目数量。 */
export const MAX_SHARED_QUESTIONS = 5;

const SECTION_TITLES = {
  single: '一、单项选择题',
  multi: '二、多项选择题',
  experiment: '三、实验题',
  calculation: '四、计算题',
} as const;

const SECTION_INSTRUCTIONS = {
  single: '本题共 7 小题，每小题 4 分，共 28 分。在每小题给出的四个选项中，只有一项符合题目要求。',
  multi:
    '本题共 3 小题，每小题 6 分，共 18 分。每小题有多个选项符合题目要求。全部选对得 6 分，选对但不全得 3 分，有错选或不答得 0 分。',
  experiment: '本题共 2 小题，每小题 8 分，共 16 分。请写出必要的文字说明、公式和结果；交卷后按评分点自评。',
  calculation:
    '本题共 3 小题，共 38 分（10 分 + 12 分 + 16 分）。请写出必要的文字说明、原始方程和重要演算步骤，只写最后答案不得分；交卷后按评分点自评。',
} as const;

const CHINESE_DIGITS = ['零', '一', '二', '三', '四', '五', '六', '七', '八', '九'];

/** 将 1–999 的整数转为中文数字，用于仿真卷套号。 */
export function toChineseNumber(value: number): string {
  const n = Math.trunc(value);
  if (!Number.isFinite(n) || n <= 0 || n > 999) return String(value);
  if (n < 10) return CHINESE_DIGITS[n];
  if (n === 10) return '十';
  if (n < 20) return `十${CHINESE_DIGITS[n - 10]}`;
  if (n < 100) {
    const tens = Math.floor(n / 10);
    const ones = n % 10;
    return `${CHINESE_DIGITS[tens]}十${ones ? CHINESE_DIGITS[ones] : ''}`;
  }
  if (n === 100) return '一百';
  const belowHundred = (rest: number): string =>
    rest < 10 ? `零${CHINESE_DIGITS[rest]}` : rest < 20 ? `一${toChineseNumber(rest)}` : toChineseNumber(rest);
  if (n < 200) return `一百${belowHundred(n - 100)}`;
  if (n === 200) return '二百';
  const hundreds = Math.floor(n / 100);
  const rest = n % 100;
  return `${CHINESE_DIGITS[hundreds]}百${rest === 0 ? '' : belowHundred(rest)}`;
}

/** 固定种子的可复现伪随机数生成器（构建期与浏览器端结果一致）。 */
function mulberry32(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffled<T>(items: readonly T[], rand: () => number): T[] {
  const copy = items.slice();
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(rand() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

function pickOne<T>(items: readonly T[], rand: () => number): T {
  if (items.length === 0) throw new Error('仿真卷抽题池为空');
  return items[Math.floor(rand() * items.length)];
}

/**
 * 优先从使用次数最少的题目中抽取，同次数内保持随机。
 * 这样 200 套卷对同一题池的复用更均匀，降低任意两套卷的重合数量。
 */
function pickBalanced(items: readonly Question[], rand: () => number, usage: Map<string, number>): Question {
  if (items.length === 0) throw new Error('仿真卷抽题池为空');
  let min = Number.POSITIVE_INFINITY;
  for (const item of items) {
    const count = usage.get(item.id) ?? 0;
    if (count < min) min = count;
  }
  const candidates = items.filter((item) => (usage.get(item.id) ?? 0) === min);
  return pickOne(candidates, rand);
}

const singlesByModule = new Map<ModuleId, Question[]>();
const multisByModule = new Map<ModuleId, Question[]>();
const solveByPoints = new Map<number, Question[]>();

for (const module of MODULES) {
  singlesByModule.set(
    module.id,
    QUESTIONS.filter((question) => question.moduleId === module.id && question.type === 'single'),
  );
  multisByModule.set(
    module.id,
    QUESTIONS.filter((question) => question.moduleId === module.id && question.type === 'multi'),
  );
}
for (const question of QUESTIONS) {
  if (question.type !== 'solve') continue;
  const pool = solveByPoints.get(question.score) ?? [];
  pool.push(question);
  solveByPoints.set(question.score, pool);
}

const experimentPool = QUESTIONS.filter(
  (question) => question.type === 'solve' && question.moduleId === 'experiments',
);

function paperSignature(questionIds: readonly string[]): string {
  return questionIds.slice().sort().join('|');
}

function buildSections(
  singles: Question[],
  multis: Question[],
  experiments: Question[],
  q10: Question,
  q12: Question,
  q16: Question,
): PaperSection[] {
  const singleIds = singles.map((question) => question.id);
  const multiIds = multis.map((question) => question.id);
  const experimentIds = experiments.map((question) => question.id);
  const calculationIds = [q10.id, q12.id, q16.id];
  const pointsBy = (pairs: Array<[string, number]>): Record<string, number> =>
    Object.fromEntries(pairs);
  return [
    {
      id: 'single',
      title: SECTION_TITLES.single,
      instruction: SECTION_INSTRUCTIONS.single,
      questionIds: singleIds,
      pointsByQuestion: pointsBy(singleIds.map((id) => [id, 4])),
    },
    {
      id: 'multi',
      title: SECTION_TITLES.multi,
      instruction: SECTION_INSTRUCTIONS.multi,
      questionIds: multiIds,
      pointsByQuestion: pointsBy(multiIds.map((id) => [id, 6])),
    },
    {
      id: 'experiment',
      title: SECTION_TITLES.experiment,
      instruction: SECTION_INSTRUCTIONS.experiment,
      questionIds: experimentIds,
      pointsByQuestion: pointsBy(experimentIds.map((id) => [id, 8])),
    },
    {
      id: 'calculation',
      title: SECTION_TITLES.calculation,
      instruction: SECTION_INSTRUCTIONS.calculation,
      questionIds: calculationIds,
      pointsByQuestion: pointsBy([
        [q10.id, 10],
        [q12.id, 12],
        [q16.id, 16],
      ]),
    },
  ];
}

function generatePaper(
  number: number,
  usedSignatures: Set<string>,
  paperSets: Set<string>[],
  usage: Map<string, number>,
): Paper {
  const moduleIds = MODULES.map((module) => module.id);
  const excludedModule = moduleIds[(number - 1) % moduleIds.length];
  const otherModules = moduleIds.filter((id) => id !== excludedModule);

  for (let attempt = 0; attempt < 1000; attempt += 1) {
    const rand = mulberry32(
      (0x9e3779b9 ^ Math.imul(number, 2654435761) ^ Math.imul(attempt + 1, 40503)) >>> 0,
    );

    // 单选：覆盖 7 个不同模块（轮流轮空一个模块），保证单卷内不重复。
    const singles = shuffled(otherModules, rand).map((moduleId) =>
      pickBalanced(singlesByModule.get(moduleId) ?? [], rand, usage),
    );

    // 多选：必须覆盖轮空的模块，使整卷覆盖八个模块；再取 2 个不同模块。
    const extraMultiModules = shuffled(otherModules, rand).slice(0, 2);
    const multiModules = shuffled([excludedModule, ...extraMultiModules], rand);
    const multis = multiModules.map((moduleId) =>
      pickBalanced(multisByModule.get(moduleId) ?? [], rand, usage),
    );

    // 实验：从实验题库中均衡抽 2 道不同的题。
    const experimentCandidates = experimentPool.slice();
    const experiments: Question[] = [];
    for (let index = 0; index < 2; index += 1) {
      const picked = pickBalanced(experimentCandidates, rand, usage);
      experiments.push(picked);
      experimentCandidates.splice(experimentCandidates.indexOf(picked), 1);
    }

    // 计算：10 / 12 / 16 分各一道，尽量来自不同模块，并优先选用使用次数较少的题。
    const pool16 = solveByPoints.get(16) ?? [];
    const pool12 = solveByPoints.get(12) ?? [];
    const pool10 = solveByPoints.get(10) ?? [];
    const q16 = pickBalanced(pool16, rand, usage);
    const pool12Distinct = pool12.filter((question) => question.moduleId !== q16.moduleId);
    const q12 = pickBalanced(pool12Distinct.length > 0 ? pool12Distinct : pool12, rand, usage);
    const usedCalcModules = new Set<ModuleId>([q16.moduleId, q12.moduleId]);
    const pool10Distinct = pool10.filter((question) => !usedCalcModules.has(question.moduleId));
    const q10 = pickBalanced(pool10Distinct.length > 0 ? pool10Distinct : pool10, rand, usage);

    const sections = buildSections(singles, multis, experiments, q10, q12, q16);
    const ids = sections.flatMap((section) => section.questionIds);
    const signature = paperSignature(ids);
    if (usedSignatures.has(signature)) continue;

    // 任意两套仿真卷最多共享 5 道题，进一步降低跨卷重复感。
    const candidateSet = new Set(ids);
    const tooSimilar = paperSets.some((existing) => {
      let shared = 0;
      for (const id of candidateSet) {
        if (existing.has(id)) {
          shared += 1;
          if (shared > MAX_SHARED_QUESTIONS) return true;
        }
      }
      return false;
    });
    if (tooSimilar) continue;

    usedSignatures.add(signature);
    paperSets.push(candidateSet);
    for (const id of ids) usage.set(id, (usage.get(id) ?? 0) + 1);

    return {
      id: `mock-paper-${String(number).padStart(3, '0')}`,
      title: `高考物理满分仿真卷（${toChineseNumber(number)}）`,
      subtitle: `100 分 · 75 分钟 · 原创精编 · 第 ${number} 套`,
      durationMinutes: MOCK_PAPER.durationMinutes,
      totalScore: MOCK_PAPER.totalScore,
      intro: MOCK_PAPER.intro,
      sections,
    };
  }
  throw new Error(`无法为第 ${number} 套仿真卷生成不重复的组合`);
}

function buildPapers(): Paper[] {
  const papers: Paper[] = [MOCK_PAPER];
  const mockIds = paperQuestionIds(MOCK_PAPER);
  const usedSignatures = new Set<string>([paperSignature(mockIds)]);
  const paperSets: Set<string>[] = [new Set(mockIds)];
  const usage = new Map<string, number>();
  for (const id of mockIds) usage.set(id, 1);
  for (let number = 2; number <= TOTAL_MOCK_PAPERS; number += 1) {
    papers.push(generatePaper(number, usedSignatures, paperSets, usage));
  }
  return papers;
}

export const PAPERS: Paper[] = buildPapers();

export function paperQuestionIds(paper: Paper): string[] {
  return paper.sections.flatMap((section) => section.questionIds);
}

export function paperPoints(paper: Paper, questionId: string): number {
  for (const section of paper.sections) {
    const index = section.questionIds.indexOf(questionId);
    if (index !== -1) return section.pointsByQuestion[questionId] ?? 0;
  }
  return 0;
}

export function computedPaperTotal(paper: Paper): number {
  return paper.sections.reduce(
    (total, section) =>
      total +
      section.questionIds.reduce(
        (sectionTotal, questionId) => sectionTotal + (section.pointsByQuestion[questionId] ?? 0),
        0,
      ),
    0,
  );
}
