import { describe, expect, it } from 'vitest';
import { DIAGNOSTIC_META, DIAGNOSTIC_QUESTION_IDS } from '../../data/diagnostic';
import type { ModuleId } from '../../data/modules';
import { getQuestion } from '../../data/questions';
import type { QuestionResponse } from '../types';
import {
  buildFourteenDayPlan,
  diagnosticLevel,
  diagnosticTierLabel,
  scoreDiagnostic,
  sortModulesByWeakness,
  strongestModule,
  weakestModules,
} from '../diagnostic';
import type { DiagnosticModuleResult } from '../types';

const NOW = new Date(2026, 11, 15, 10, 0, 0);
const diagQuestions = DIAGNOSTIC_QUESTION_IDS.map((id) => getQuestion(id));

function correctResponses(): Record<string, QuestionResponse> {
  const responses: Record<string, QuestionResponse> = {};
  for (const q of diagQuestions) {
    if (q.type === 'single' || q.type === 'multi') {
      responses[q.id] = { selected: q.correctIndices };
    } else if (q.type === 'fill') {
      responses[q.id] = { text: q.answer };
    }
  }
  return responses;
}

describe('诊断等级与阈值', () => {
  it('85 冲顶、65 进阶、低于 65 筑基', () => {
    expect(diagnosticLevel(100)).toMatchObject({ grade: 'full', routeId: 'full', label: '冲顶区' });
    expect(diagnosticLevel(85)).toMatchObject({ grade: 'full', routeId: 'full' });
    expect(diagnosticLevel(84)).toMatchObject({ grade: 'steady', routeId: 'steady', label: '进阶区' });
    expect(diagnosticLevel(65)).toMatchObject({ grade: 'steady', routeId: 'steady' });
    expect(diagnosticLevel(64)).toMatchObject({ grade: 'foundation', routeId: 'foundation', label: '筑基区' });
    expect(diagnosticLevel(0).grade).toBe('foundation');
  });

  it('题级标签', () => {
    expect(diagnosticTierLabel('basic')).toBe('基础题');
    expect(diagnosticTierLabel('medium')).toBe('中档题');
    expect(diagnosticTierLabel('hard')).toBe('压轴题');
  });
});

describe('模块薄弱排序', () => {
  const results: DiagnosticModuleResult[] = [
    { moduleId: 'mechanics', correct: 1, total: 2 }, // 0.5
    { moduleId: 'curvilinear', correct: 0, total: 1 }, // 0（样本小，排前）
    { moduleId: 'electricity', correct: 0, total: 2 }, // 0
    { moduleId: 'waves-optics', correct: 2, total: 2 }, // 1
  ];

  it('正确率升序；正确率相同时题量多者（失分证据更多）在前，且不修改原数组', () => {
    const sorted = sortModulesByWeakness(results);
    expect(sorted.map((item) => item.moduleId)).toEqual([
      'electricity',
      'curvilinear',
      'mechanics',
      'waves-optics',
    ]);
    expect(results.map((item) => item.moduleId)).toEqual([
      'mechanics',
      'curvilinear',
      'electricity',
      'waves-optics',
    ]);
  });

  it('weakestModules 与 strongestModule', () => {
    expect(weakestModules(results, 2)).toEqual(['electricity', 'curvilinear']);
    expect(strongestModule(results)?.moduleId).toBe('waves-optics');
    expect(strongestModule([])).toBeNull();
    expect(strongestModule([{ moduleId: 'mechanics', correct: 1, total: 2 }])?.moduleId).toBe('mechanics');
  });
});

describe('14 天修复计划', () => {
  const results: DiagnosticModuleResult[] = [
    { moduleId: 'mechanics', correct: 0, total: 2 },
    { moduleId: 'curvilinear', correct: 0, total: 2 },
    { moduleId: 'energy-momentum', correct: 2, total: 2 },
    { moduleId: 'electricity', correct: 1, total: 2 },
    { moduleId: 'magnetism', correct: 1, total: 2 },
    { moduleId: 'waves-optics', correct: 2, total: 2 },
    { moduleId: 'thermal-modern', correct: 1, total: 2 },
    { moduleId: 'experiments', correct: 2, total: 2 },
  ];
  const plan = buildFourteenDayPlan(results);

  it('恰好 14 天，每天都有可用的站内路径与时长', () => {
    expect(plan).toHaveLength(14);
    expect(plan.map((day) => day.day)).toEqual(Array.from({ length: 14 }, (_, index) => index + 1));
    for (const day of plan) {
      expect(day.title.length).toBeGreaterThan(0);
      expect(day.description.length).toBeGreaterThan(0);
      expect(day.minutes).toBeGreaterThan(0);
      expect(day.href.startsWith('/')).toBe(true);
      expect(day.href).not.toContain('//');
      expect(day.linkLabel.length).toBeGreaterThan(0);
    }
  });

  it('先补最弱模块，包含微课、专项、错题、公式、模考与重诊', () => {
    expect(plan[0].href).toBe('/lesson/linear-motion');
    expect(plan[0].moduleId).toBe('mechanics');
    expect(plan[1].href).toBe('/lesson/newton-models');
    expect(plan[2].href).toBe('/practice?module=mechanics&tier=basic&count=6');
    expect(plan[3].href).toBe('/review');
    expect(plan[4].href).toBe('/lesson/projectile-circular');
    expect(plan[4].moduleId).toBe('curvilinear');
    expect(plan[7].href).toBe('/formulas?module=curvilinear');
    expect(plan[11].href).toBe('/mock');
    expect(plan[11].taskType).toBe('mock');
    expect(plan[12].href).toBe('/review');
    expect(plan[13].href).toBe('/diagnose');
    expect(plan[13].taskType).toBe('diagnose');

    const lessonDays = plan.filter((day) => day.taskType === 'lesson');
    expect(lessonDays).toHaveLength(6);
    expect(lessonDays.every((day) => day.lessonSlug && day.href === `/lesson/${day.lessonSlug}`)).toBe(true);
  });

  it('模块结果不足时仍能补齐三条路线并生成 14 天', () => {
    const shortPlan = buildFourteenDayPlan([{ moduleId: 'experiments', correct: 0, total: 2 }]);
    expect(shortPlan).toHaveLength(14);
    expect(shortPlan[0].moduleId).toBe('experiments');
    expect(shortPlan[0].href).toBe('/lesson/mechanics-experiments');
    expect(new Set(shortPlan.filter((day) => day.taskType === 'lesson').map((day) => day.moduleId)).size).toBe(3);
  });
});

describe('scoreDiagnostic 计分与报告', () => {
  it('全部答对：100%，基础与中档各 8 题，八个模块各 2 题', () => {
    const result = scoreDiagnostic(diagQuestions, correctResponses(), NOW);
    expect(result.total).toBe(16);
    expect(result.correct).toBe(16);
    expect(result.percent).toBe(100);
    expect(result.byTier).toEqual({
      basic: { correct: 8, total: 8 },
      medium: { correct: 8, total: 8 },
    });
    expect(result.byModule).toHaveLength(8);
    const modules = new Set<ModuleId>(result.byModule.map((item) => item.moduleId));
    expect(modules.size).toBe(8);
    for (const item of result.byModule) {
      expect(item).toEqual({ moduleId: item.moduleId, correct: 2, total: 2 });
    }
    expect(result.wrongIds).toEqual([]);
    expect(result.plan).toHaveLength(14);
    expect(result.completedAt).toBe(NOW.toISOString());
  });

  it('全部未作答：0%，16 道错题进入回顾与计划', () => {
    const result = scoreDiagnostic(diagQuestions, {}, NOW);
    expect(result.correct).toBe(0);
    expect(result.percent).toBe(0);
    expect(result.wrongIds).toEqual([...DIAGNOSTIC_QUESTION_IDS]);
    expect(result.byTier.basic).toEqual({ correct: 0, total: 8 });
    expect(result.byTier.medium).toEqual({ correct: 0, total: 8 });
    expect(result.byModule.every((item) => item.correct === 0 && item.total === 2)).toBe(true);
    expect(result.plan).toHaveLength(14);
    expect(result.plan[0].href).toBe('/lesson/linear-motion');
  });

  it('多选少选算错（诊断只记全对），薄弱模块被排到计划最前', () => {
    const responses = correctResponses();
    // 去掉物理基础两道题 + 曲线运动两道题的正确作答
    delete responses['m1-01'];
    responses['m1-03'] = { selected: [0] }; // 少选按错误计
    delete responses['m2-01'];
    responses['m2-06'] = { selected: [0] };

    const result = scoreDiagnostic(diagQuestions, responses, NOW);
    expect(result.correct).toBe(12);
    expect(result.percent).toBe(75);
    expect(result.wrongIds).toEqual(
      expect.arrayContaining(['m1-01', 'm1-03', 'm2-01', 'm2-06']),
    );
    expect(result.wrongIds).toHaveLength(4);
    expect(weakestModules(result.byModule, 2)).toEqual(['mechanics', 'curvilinear']);
    expect(result.plan[0].moduleId).toBe('mechanics');
    expect(result.plan[4].moduleId).toBe('curvilinear');
    expect(diagnosticLevel(result.percent).grade).toBe('steady');
  });

  it('诊断元信息与题量一致', () => {
    expect(DIAGNOSTIC_META.questionCount).toBe(16);
    expect(DIAGNOSTIC_META.durationMinutes).toBe(20);
    expect(DIAGNOSTIC_QUESTION_IDS).toHaveLength(16);
    expect(new Set(DIAGNOSTIC_QUESTION_IDS).size).toBe(16);
  });
});
