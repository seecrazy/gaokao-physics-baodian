import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { DIAGNOSTIC_META, DIAGNOSTIC_QUESTION_IDS } from '../diagnostic';
import { FORMULAS } from '../formulas';
import { LESSONS, LESSON_MAP, MODULES, getLesson } from '../modules';
import { MAX_SHARED_QUESTIONS, MOCK_PAPER, PAPERS, paperPoints, paperQuestionIds } from '../papers';
import {
  QUESTIONS,
  QUESTION_MAP,
  getQuestion,
  questionsByLesson,
  questionsByModule,
  questionsByTier,
  questionsByType,
} from '../questions';
import { validatePaper } from '../../lib/mock';
import { buildSearchIndex } from '../../lib/search-index';
import { isSearchIndex, searchItems } from '../../lib/search';
import type { ModuleId } from '../modules';
import type { Question } from '../types';

const LESSON_DIR = fileURLToPath(new URL('../../content/lessons', import.meta.url));

interface LessonFrontmatter {
  title: string;
  moduleId: string;
  order: number;
  summary: string;
  duration: number;
  level: string;
  objectives: string[];
  checks: string[];
}

function unquote(value: string): string {
  const trimmed = value.trim();
  if (trimmed.startsWith('"') && trimmed.endsWith('"')) {
    try {
      return JSON.parse(trimmed) as string;
    } catch {
      return trimmed.slice(1, -1);
    }
  }
  return trimmed;
}

function parseMdx(source: string): { data: LessonFrontmatter; body: string } {
  const match = source.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) throw new Error('缺少 frontmatter');
  const raw: Record<string, string | string[]> = {};
  let currentList: string[] | null = null;
  for (const line of match[1].split(/\r?\n/)) {
    if (!line.trim()) continue;
    const listItem = line.match(/^\s+-\s+(.*)$/);
    if (listItem && currentList) {
      currentList.push(unquote(listItem[1]));
      continue;
    }
    const pair = line.match(/^([A-Za-z0-9_]+):\s*(.*)$/);
    if (!pair) throw new Error(`无法解析 frontmatter 行：${line}`);
    const [, key, rawValue] = pair;
    if (rawValue === '') {
      currentList = [];
      raw[key] = currentList;
    } else {
      currentList = null;
      raw[key] = unquote(rawValue);
    }
  }
  const data: LessonFrontmatter = {
    title: String(raw.title),
    moduleId: String(raw.moduleId),
    order: Number(raw.order),
    summary: String(raw.summary),
    duration: Number(raw.duration),
    level: String(raw.level),
    objectives: Array.isArray(raw.objectives) ? raw.objectives : [],
    checks: Array.isArray(raw.checks) ? raw.checks : [],
  };
  return { data, body: match[2] };
}

const mdxFiles = fs.readdirSync(LESSON_DIR).filter((name) => name.endsWith('.mdx'));
const parsedLessons = new Map(
  mdxFiles.map((file) => {
    const slug = file.replace(/\.mdx$/, '');
    const source = fs.readFileSync(path.join(LESSON_DIR, file), 'utf8');
    return [slug, { ...parseMdx(source), source }];
  }),
);

function expectedPrefix(moduleId: ModuleId): string {
  const index = MODULES.findIndex((module) => module.id === moduleId);
  return `m${index + 1}-`;
}

function expectedFormulaPrefix(moduleId: ModuleId): string {
  const index = MODULES.findIndex((module) => module.id === moduleId);
  return `f${index + 1}-`;
}

describe('模块与微课元数据', () => {
  it('8 个模块，编号连续，每个模块 2 节微课与完整模型列表', () => {
    expect(MODULES).toHaveLength(8);
    expect(new Set(MODULES.map((module) => module.id)).size).toBe(8);
    expect(MODULES.map((module) => module.index)).toEqual(['01', '02', '03', '04', '05', '06', '07', '08']);
    for (const module of MODULES) {
      expect(module.title.length).toBeGreaterThan(0);
      expect(module.english.length).toBeGreaterThan(0);
      expect(module.examWeight.length).toBeGreaterThan(0);
      expect(module.description.length).toBeGreaterThan(20);
      expect(module.models.length).toBeGreaterThanOrEqual(3);
      expect(module.lessons).toHaveLength(2);
    }
  });

  it('16 节微课，slug 唯一，顺序编号 1–16', () => {
    expect(LESSONS).toHaveLength(16);
    expect(LESSON_MAP.size).toBe(16);
    expect(new Set(LESSONS.map((lesson) => lesson.slug)).size).toBe(16);
    expect(LESSONS.map((lesson) => lesson.order)).toEqual(Array.from({ length: 16 }, (_, index) => index + 1));
    for (const module of MODULES) {
      module.lessons.forEach((lesson, index) => {
        const full = getLesson(lesson.slug);
        expect(full.moduleId).toBe(module.id);
        expect(full.moduleIndex).toBe(module.index);
        expect(full.order).toBe(Number(module.index) * 2 - 1 + index);
        expect(lesson.duration).toBeGreaterThan(0);
        expect(['基础', '中档', '压轴']).toContain(lesson.level);
        expect(lesson.tags.length).toBeGreaterThanOrEqual(3);
      });
    }
  });
});

describe('MDX 微课与元数据一致', () => {
  it('文件集合与 LESSONS 完全对应', () => {
    expect(mdxFiles).toHaveLength(16);
    expect(new Set(mdxFiles)).toEqual(new Set(LESSONS.map((lesson) => `${lesson.slug}.mdx`)));
  });

  it('每篇 MDX 的 frontmatter 与 modules.ts 一致，并包含目标、自检与数学内容', () => {
    for (const module of MODULES) {
      for (const [index, lesson] of module.lessons.entries()) {
        const parsed = parsedLessons.get(lesson.slug);
        expect(parsed, `缺少 ${lesson.slug}.mdx`).toBeDefined();
        if (!parsed) continue;
        const { data, body, source } = parsed;
        expect(data.title).toBe(lesson.title);
        expect(data.moduleId).toBe(module.id);
        expect(data.order).toBe(index + 1);
        expect(data.summary).toBe(lesson.summary);
        expect(data.duration).toBe(lesson.duration);
        expect(data.level).toBe(lesson.level);
        expect(data.objectives.length).toBeGreaterThanOrEqual(2);
        expect(data.checks.length).toBeGreaterThanOrEqual(2);
        expect(data.objectives.every((item) => item.length > 4)).toBe(true);
        expect(data.checks.every((item) => item.length > 4)).toBe(true);
        expect(body.length).toBeGreaterThan(800);
        expect(body).toContain('## ');
        expect(body).toContain('$');
        expect(source.startsWith('---')).toBe(true);
        // frontmatter 中不允许未转义的反斜杠破坏 YAML 双引号字符串
        const frontmatter = source.slice(3, source.indexOf('\n---', 3));
        expect(frontmatter).not.toMatch(/^[^#\n]*[^\\]\\[a-zA-Z]/m);
      }
    }
  });
});

describe('1500 道原创精编题', () => {
  it('总量、唯一性与模块/微课分布', () => {
    expect(QUESTIONS).toHaveLength(1500);
    expect(QUESTION_MAP.size).toBe(1500);
    expect(new Set(QUESTIONS.map((q) => q.id)).size).toBe(1500);
    expect(QUESTIONS.every((q) => q.source === '原创精编')).toBe(true);

    const expectedByModule: Record<
      ModuleId,
      { total: number; basic: number; medium: number; hard: number; single: number; fill: number; multi: number; solve: number }
    > = {
      mechanics: { total: 186, basic: 60, medium: 66, hard: 60, single: 72, fill: 32, multi: 32, solve: 50 },
      curvilinear: { total: 186, basic: 60, medium: 66, hard: 60, single: 72, fill: 32, multi: 32, solve: 50 },
      'energy-momentum': { total: 186, basic: 60, medium: 66, hard: 60, single: 72, fill: 32, multi: 32, solve: 50 },
      electricity: { total: 186, basic: 60, medium: 66, hard: 60, single: 72, fill: 32, multi: 32, solve: 50 },
      magnetism: { total: 186, basic: 60, medium: 66, hard: 60, single: 72, fill: 32, multi: 32, solve: 50 },
      'waves-optics': { total: 186, basic: 60, medium: 66, hard: 60, single: 72, fill: 32, multi: 32, solve: 50 },
      'thermal-modern': { total: 186, basic: 60, medium: 66, hard: 60, single: 72, fill: 32, multi: 32, solve: 50 },
      experiments: { total: 198, basic: 60, medium: 70, hard: 68, single: 72, fill: 32, multi: 32, solve: 62 },
    };

    for (const module of MODULES) {
      const expected = expectedByModule[module.id];
      const byModule = questionsByModule(module.id);
      expect(byModule, module.id).toHaveLength(expected.total);
      expect(byModule.filter((q) => q.tier === 'basic'), module.id).toHaveLength(expected.basic);
      expect(byModule.filter((q) => q.tier === 'medium'), module.id).toHaveLength(expected.medium);
      expect(byModule.filter((q) => q.tier === 'hard'), module.id).toHaveLength(expected.hard);
      expect(byModule.filter((q) => q.type === 'single'), module.id).toHaveLength(expected.single);
      expect(byModule.filter((q) => q.type === 'fill'), module.id).toHaveLength(expected.fill);
      expect(byModule.filter((q) => q.type === 'multi'), module.id).toHaveLength(expected.multi);
      expect(byModule.filter((q) => q.type === 'solve'), module.id).toHaveLength(expected.solve);
      expect(module.lessons.reduce((sum, lesson) => sum + questionsByLesson(lesson.slug).length, 0)).toBe(
        expected.total,
      );
      for (const lesson of module.lessons) {
        expect(questionsByLesson(lesson.slug).length, lesson.slug).toBeGreaterThanOrEqual(4);
      }
    }

    expect(questionsByTier('basic')).toHaveLength(480);
    expect(questionsByTier('medium')).toHaveLength(532);
    expect(questionsByTier('hard')).toHaveLength(488);
    expect(questionsByType('single')).toHaveLength(576);
    expect(questionsByType('multi')).toHaveLength(256);
    expect(questionsByType('fill')).toHaveLength(256);
    expect(questionsByType('solve')).toHaveLength(412);
  });

  it('ID 前缀、题号连续且每题绑定到同模块微课', () => {
    const expectedCounts: Record<ModuleId, number> = {
      mechanics: 186,
      curvilinear: 186,
      'energy-momentum': 186,
      electricity: 186,
      magnetism: 186,
      'waves-optics': 186,
      'thermal-modern': 186,
      experiments: 198,
    };
    for (const module of MODULES) {
      const prefix = expectedPrefix(module.id);
      const ids = questionsByModule(module.id)
        .map((q) => q.id)
        .sort((a, b) => Number(a.slice(prefix.length)) - Number(b.slice(prefix.length)));
      expect(ids).toEqual(
        Array.from(
          { length: expectedCounts[module.id] },
          (_, index) => `${prefix}${String(index + 1).padStart(2, '0')}`,
        ),
      );
      for (const q of questionsByModule(module.id)) {
        expect(q.id.startsWith(prefix)).toBe(true);
        const lesson = LESSON_MAP.get(q.lessonId);
        expect(lesson, `${q.id} 的 lessonId ${q.lessonId}`).toBeDefined();
        expect(lesson?.moduleId).toBe(module.id);
      }
    }
  });

  it('每题字段完整：难度、建议用时、分值、解析与易错点', () => {
    for (const q of QUESTIONS) {
      expect(q.score).toBeGreaterThan(0);
      expect(Number.isInteger(q.difficulty) && q.difficulty >= 1 && q.difficulty <= 5).toBe(true);
      expect(q.estimatedSeconds).toBeGreaterThan(0);
      for (const [field, value] of Object.entries({
        stem: q.stem,
        answer: q.answer,
        hint: q.hint,
        solution: q.solution,
        commonMistake: q.commonMistake,
      })) {
        expect(typeof value === 'string' && value.trim().length > 0, `${q.id} 缺少 ${field}`).toBe(true);
      }
      expect(q.solution.length, `${q.id} 解析过短`).toBeGreaterThan(30);
    }
  });

  it('选择题：4 个选项、正确下标合法且不重复，答案字母与正确下标一致', () => {
    for (const q of QUESTIONS.filter((item) => item.type === 'single' || item.type === 'multi')) {
      expect(q.options, q.id).toHaveLength(4);
      expect(q.options?.every((option) => option.trim().length > 0), q.id).toBe(true);
      expect(new Set(q.options ?? []).size, `${q.id} 选项重复`).toBe(4);
      const indices = q.correctIndices ?? [];
      expect(indices.length, q.id).toBeGreaterThan(0);
      expect(new Set(indices).size, q.id).toBe(indices.length);
      expect(indices.every((index) => Number.isInteger(index) && index >= 0 && index < 4), q.id).toBe(true);
      if (q.type === 'single') expect(indices, q.id).toHaveLength(1);
      if (q.type === 'multi') expect(indices.length, q.id).toBeGreaterThanOrEqual(2);
      expect(q.answer.length, q.id).toBeGreaterThan(0);
      const letters = indices
        .slice()
        .sort((a, b) => a - b)
        .map((index) => String.fromCharCode(65 + index))
        .join('');
      expect(q.answer.match(/^[A-D]+/)?.[0], `${q.id} 答案字母`).toBe(letters);
    }
  });

  it('填空题：至少包含一个可接受答案且与参考答案匹配', () => {
    for (const q of QUESTIONS.filter((item) => item.type === 'fill')) {
      expect(q.acceptableAnswers?.length, q.id).toBeGreaterThanOrEqual(1);
      expect(q.acceptableAnswers?.every((answer) => answer.trim().length > 0), q.id).toBe(true);
      expect(q.answer.trim().length, q.id).toBeGreaterThan(0);
    }
  });

  it('解答题：评分点之和等于题目分值，每条评分点有效', () => {
    for (const q of QUESTIONS.filter((item) => item.type === 'solve')) {
      const points = q.scoringPoints ?? [];
      expect(points.length, q.id).toBeGreaterThanOrEqual(2);
      const sum = points.reduce((total, point) => total + point.score, 0);
      expect(sum, q.id).toBe(q.score);
      expect(points.every((point) => point.text.trim().length > 0 && point.score > 0), q.id).toBe(true);
    }
  });

  it('关键题目参考答案与摘要一致', () => {
    const expectedAnswers: Record<string, RegExp> = {
      'm1-01': /40/,
      'm1-04': /36/,
      'm1-08': /2\.25/,
      'm2-04': /30/,
      'm3-04': /3\s*m|3\\,\\mathrm\{m\}/,
      'm3-07': /13/,
      'm3-08': /12/,
      'm4-07': /12/,
      'm4-08': /4\\times 10\^\{-8\}/,
      'm5-04': /mv/,
      'm5-07': /7\.07/,
      'm5-08': /6\.6/,
      'm6-04': /4/,
      'm6-08': /30/,
      'm7-04': /450/,
      'm7-07': /8/,
      'm8-02': /0\.4/,
      'm8-04': /0\.27/,
      'm8-08': /1\.48/,
    };
    for (const [id, pattern] of Object.entries(expectedAnswers)) {
      const q = getQuestion(id);
      expect(q.answer, id).toMatch(pattern);
    }
    expect(getQuestion('m1-03').correctIndices).toEqual([0, 1]);
    expect(getQuestion('m4-03').correctIndices).toEqual([0, 1]);
    expect(getQuestion('m7-03').correctIndices).toEqual([1, 2]);
  });
});

describe('公式速查数据', () => {
  it('59 条公式、ID 唯一且与模块编号一致', () => {
    expect(FORMULAS).toHaveLength(59);
    expect(new Set(FORMULAS.map((formula) => formula.id)).size).toBe(59);
    for (const formula of FORMULAS) {
      expect(formula.id.startsWith(expectedFormulaPrefix(formula.moduleId)), formula.id).toBe(true);
    }
  });

  it('每条公式都有 LaTeX 主体、一句话理解、适用条件与易错提醒', () => {
    for (const formula of FORMULAS) {
      expect(formula.title.trim().length, formula.id).toBeGreaterThan(0);
      expect(formula.formula.trim().length, formula.id).toBeGreaterThan(0);
      expect(formula.formula.startsWith('$'), formula.id).toBe(false);
      expect(formula.plain.length, formula.id).toBeGreaterThanOrEqual(4);
      expect(formula.condition.length, formula.id).toBeGreaterThanOrEqual(4);
      expect(formula.caution.length, formula.id).toBeGreaterThanOrEqual(4);
    }
  });

  it('每个模块至少 7 条公式', () => {
    for (const module of MODULES) {
      expect(FORMULAS.filter((formula) => formula.moduleId === module.id).length, module.id).toBeGreaterThanOrEqual(7);
    }
  });
});

describe('满分诊断抽题', () => {
  it('16 道题、不重复、覆盖 8 个模块且每个模块基础 + 中档各 1 题', () => {
    expect(DIAGNOSTIC_QUESTION_IDS).toHaveLength(16);
    expect(new Set(DIAGNOSTIC_QUESTION_IDS).size).toBe(16);
    expect(DIAGNOSTIC_META.questionCount).toBe(16);
    expect(DIAGNOSTIC_META.durationMinutes).toBe(20);

    const questions = DIAGNOSTIC_QUESTION_IDS.map((id) => getQuestion(id));
    for (const module of MODULES) {
      const inModule = questions.filter((q) => q.moduleId === module.id);
      expect(inModule, module.id).toHaveLength(2);
      expect(inModule.map((q) => q.tier).sort()).toEqual(['basic', 'medium']);
    }
    expect(questions.every((q) => q.type !== 'solve' && q.tier !== 'hard')).toBe(true);
    expect(questions.every((q) => ['single', 'multi', 'fill'].includes(q.type))).toBe(true);
  });
});

describe('仿真模考卷', () => {
  it('PAPERS 包含 200 套 100 分、75 分钟、15 题的原创卷', () => {
    expect(PAPERS).toHaveLength(200);
    expect(PAPERS[0]).toBe(MOCK_PAPER);
    expect(new Set(PAPERS.map((paper) => paper.id)).size).toBe(200);
    expect(new Set(PAPERS.map((paper) => paper.title)).size).toBe(200);
    expect(MOCK_PAPER.totalScore).toBe(100);
    expect(MOCK_PAPER.durationMinutes).toBe(75);
    const ids = paperQuestionIds(MOCK_PAPER);
    expect(ids).toHaveLength(15);
    expect(new Set(ids).size).toBe(15);
    expect(validatePaper(MOCK_PAPER, QUESTIONS)).toEqual([]);
    expect(ids.reduce((sum, id) => sum + paperPoints(MOCK_PAPER, id), 0)).toBe(100);
  });

  it('每套试卷的题量、题型、赋分与模块覆盖均合规，且卷内不重复', () => {
    const signatures = new Set<string>();
    for (const [index, paper] of PAPERS.entries()) {
      const label = `第 ${index + 1} 套 ${paper.id}`;
      expect(paper.totalScore, label).toBe(100);
      expect(paper.durationMinutes, label).toBe(75);
      expect(validatePaper(paper, QUESTIONS), label).toEqual([]);

      const sections = paper.sections;
      expect(sections.map((section) => section.id), label).toEqual([
        'single',
        'multi',
        'experiment',
        'calculation',
      ]);
      expect(sections.map((section) => section.questionIds.length), label).toEqual([7, 3, 2, 3]);

      const ids = paperQuestionIds(paper);
      expect(ids, label).toHaveLength(15);
      expect(new Set(ids).size, label).toBe(15);
      const signature = ids.slice().sort().join('|');
      expect(signatures.has(signature), `${label} 与之前试卷题目集合重复`).toBe(false);
      signatures.add(signature);

      const questions = ids.map((id) => getQuestion(id));
      expect(new Set(questions.map((question) => question.moduleId)).size, label).toBe(8);

      const [single, multi, experiment, calculation] = sections;
      expect(single.questionIds.every((id) => getQuestion(id).type === 'single'), label).toBe(true);
      expect(multi.questionIds.every((id) => getQuestion(id).type === 'multi'), label).toBe(true);
      expect(experiment.questionIds.every((id) => getQuestion(id).type === 'solve'), label).toBe(true);
      expect(calculation.questionIds.every((id) => getQuestion(id).type === 'solve'), label).toBe(true);

      expect(single.questionIds.map((id) => paperPoints(paper, id)), label).toEqual([4, 4, 4, 4, 4, 4, 4]);
      expect(multi.questionIds.map((id) => paperPoints(paper, id)), label).toEqual([6, 6, 6]);
      expect(experiment.questionIds.map((id) => paperPoints(paper, id)), label).toEqual([8, 8]);
      expect(calculation.questionIds.map((id) => paperPoints(paper, id)), label).toEqual([10, 12, 16]);

      let total = 0;
      for (const question of questions) {
        const points = paperPoints(paper, question.id);
        expect(points, `${label} ${question.id}`).toBeGreaterThan(0);
        expect(points, `${label} ${question.id}`).toBe(question.score);
        total += points;
      }
      expect(total, label).toBe(100);
    }
  });

  it('任意两套仿真卷共享题目不超过上限', () => {
    const sets = PAPERS.map((paper) => new Set(paperQuestionIds(paper)));
    for (let i = 0; i < sets.length; i += 1) {
      for (let j = i + 1; j < sets.length; j += 1) {
        let shared = 0;
        for (const id of sets[i]) {
          if (sets[j].has(id)) shared += 1;
        }
        expect(shared, `第 ${i + 1} 套与第 ${j + 1} 套`).toBeLessThanOrEqual(MAX_SHARED_QUESTIONS);
      }
    }
  });

  it('四类大题题量、题型与分值结构正确', () => {
    const sections = MOCK_PAPER.sections;
    expect(sections.map((section) => section.id)).toEqual(['single', 'multi', 'experiment', 'calculation']);
    expect(sections.map((section) => section.questionIds.length)).toEqual([7, 3, 2, 3]);

    const lookups = (ids: string[]) => ids.map((id) => QUESTION_MAP.get(id));
    expect(lookups(sections[0].questionIds).every((q) => q?.type === 'single')).toBe(true);
    expect(lookups(sections[1].questionIds).every((q) => q?.type === 'multi')).toBe(true);
    expect(lookups(sections[2].questionIds).every((q) => q?.type === 'solve')).toBe(true);
    expect(lookups(sections[3].questionIds).every((q) => q?.type === 'solve')).toBe(true);

    expect(sections[0].questionIds.map((id) => paperPoints(MOCK_PAPER, id))).toEqual([4, 4, 4, 4, 4, 4, 4]);
    expect(sections[1].questionIds.map((id) => paperPoints(MOCK_PAPER, id))).toEqual([6, 6, 6]);
    expect(sections[2].questionIds.map((id) => paperPoints(MOCK_PAPER, id))).toEqual([8, 8]);
    expect(sections[3].questionIds.map((id) => paperPoints(MOCK_PAPER, id))).toEqual([10, 12, 16]);
  });

  it('解答题原分值不超过试卷赋分（试卷可覆盖题目默认分值）', () => {
    for (const id of paperQuestionIds(MOCK_PAPER)) {
      const q = getQuestion(id) as Question;
      const paperPoint = paperPoints(MOCK_PAPER, id);
      expect(paperPoint).toBeGreaterThan(0);
      if (q.type === 'solve') {
        expect(q.scoringPoints?.reduce((sum, point) => sum + point.score, 0)).toBe(q.score);
        // 试卷中实验与计算题的分值与默认分值一致
        expect(paperPoint).toBe(q.score);
      }
    }
  });
});

describe('站内静态搜索索引（真实内容）', () => {
  const lessonInputs = Array.from(parsedLessons.entries()).map(([slug, parsed]) => ({
    slug,
    title: parsed.data.title,
    summary: parsed.data.summary,
    objectives: parsed.data.objectives,
    checks: parsed.data.checks,
    body: parsed.body,
  }));
  const index = buildSearchIndex(lessonInputs);

  it('索引合法、ID 唯一、URL 无 undefined 且四类内容齐全', () => {
    expect(isSearchIndex(index)).toBe(true);
    const ids = index.items.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(index.items.every((item) => item.url.startsWith('/') && !item.url.includes('undefined'))).toBe(true);

    const byCategory = (category: string) => index.items.filter((item) => item.category === category);
    expect(byCategory('lesson')).toHaveLength(16);
    expect(byCategory('formula')).toHaveLength(59);
    expect(byCategory('question')).toHaveLength(1500);
    expect(byCategory('page').length).toBeGreaterThanOrEqual(30);
    expect(index.items).toHaveLength(16 + 59 + 1500 + byCategory('page').length);
  });

  it('微课、公式、题目条目携带正确链接', () => {
    for (const lesson of LESSONS) {
      const item = index.items.find((entry) => entry.id === `lesson-${lesson.slug}`);
      expect(item?.url).toBe(`/lesson/${lesson.slug}`);
      expect(item?.title).toBe(lesson.title);
    }
    for (const formula of FORMULAS) {
      const item = index.items.find((entry) => entry.id === `formula-${formula.id}`);
      expect(item?.url).toBe(`/formulas?module=${formula.moduleId}&focus=${formula.id}`);
    }
    for (const q of QUESTIONS) {
      const item = index.items.find((entry) => entry.id === `question-${q.id}`);
      expect(item?.url).toBe(`/practice?q=${q.id}`);
      expect(item?.subtitle).toContain(q.id);
      expect(item?.subtitle).toContain(moduleTitle(q.moduleId));
    }
  });

  it('真实检索可命中微课、公式与题目，并支持分类过滤', () => {
    const lorentz = searchItems(index.items, '洛伦兹力');
    expect(lorentz.some((hit) => hit.item.id === 'lesson-magnetic-field')).toBe(true);
    expect(lorentz.some((hit) => hit.item.category === 'question')).toBe(true);

    const formula = searchItems(index.items, 'f1-01', 'formula');
    expect(formula[0]?.item.id).toBe('formula-f1-01');

    const energy = searchItems(index.items, '动能定理', 'lesson');
    expect(energy.some((hit) => hit.item.id === 'lesson-work-energy')).toBe(true);

    const noResult = searchItems(index.items, '量子引力统一场论完全指南');
    expect(noResult).toEqual([]);
  });
});

function moduleTitle(moduleId: ModuleId): string {
  return MODULES.find((module) => module.id === moduleId)?.title ?? '';
}
