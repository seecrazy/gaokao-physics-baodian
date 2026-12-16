import { MODULES } from '../data/modules';
import type { ModuleDef, ModuleId } from '../data/modules';
import type { GradableQuestion, QuestionTier } from '../data/types';
import type {
  DiagnosticModuleResult,
  DiagnosticResult,
  DiagnosticTier,
  LearningGoal,
  PlanDay,
  QuestionResponse,
} from './types';
import { gradeObjective } from './quiz';

export type DiagnosticQuestion = GradableQuestion & {
  moduleId: ModuleId;
  tier: QuestionTier;
};

export const DIAGNOSTIC_TIER_LABELS: Record<QuestionTier, string> = {
  basic: '基础题',
  medium: '中档题',
  hard: '压轴题',
};

export function diagnosticTierLabel(tier: QuestionTier): string {
  return DIAGNOSTIC_TIER_LABELS[tier];
}

export interface DiagnosticLevel {
  grade: LearningGoal;
  label: string;
  title: string;
  description: string;
  /** 与满分路线三阶起点对应 */
  routeId: LearningGoal;
}

/** 等级阈值与三阶路线保持一致：≥85 冲顶区，65–84 进阶区，<65 筑基区。 */
export function diagnosticLevel(percent: number): DiagnosticLevel {
  if (percent >= 85) {
    return {
      grade: 'full',
      label: '冲顶区',
      title: '已经具备冲刺满分的底盘',
      description:
        '基础与中档客观题较稳。接下来不要盲目刷量，重点做压轴题拆解、规范表达和 75 分钟整卷节奏。',
      routeId: 'full',
    };
  }
  if (percent >= 65) {
    return {
      grade: 'steady',
      label: '进阶区',
      title: '离高分只差几个漏洞',
      description:
        '优先修复诊断中暴露的薄弱模块，再把中档题的步骤、计算稳定性和自评习惯固化下来。',
      routeId: 'steady',
    };
  }
  return {
    grade: 'foundation',
    label: '筑基区',
    title: '先把会做的分全部拿回',
    description:
      '当前最值得投入的是基础概念、公式条件和审题。不要急着攻压轴，先让基础题和送分题不再流失。',
    routeId: 'foundation',
  };
}

export function sortModulesByWeakness(results: DiagnosticModuleResult[]): DiagnosticModuleResult[] {
  return [...results].sort((a, b) => {
    const aRate = a.total === 0 ? 0 : a.correct / a.total;
    const bRate = b.total === 0 ? 0 : b.correct / b.total;
    if (aRate !== bRate) return aRate - bRate;
    return b.total - a.total;
  });
}

export function weakestModules(results: DiagnosticModuleResult[], count = 3): ModuleId[] {
  return sortModulesByWeakness(results)
    .slice(0, count)
    .map((item) => item.moduleId);
}

function moduleInfo(moduleId: ModuleId): ModuleDef {
  const found = MODULES.find((item) => item.id === moduleId);
  if (!found) throw new Error(`未知模块：${moduleId}`);
  return found;
}

function practiceHref(moduleId: ModuleId, tier: 'basic' | 'medium' | 'all', count: number): string {
  const tierParam = tier === 'all' ? '' : `tier=${tier}&`;
  return `/practice?module=${moduleId}&${tierParam}count=${count}`;
}

/**
 * 14 天修复计划：优先 weakest 三个模块，按「微课 → 专项 → 错题复习 → 公式回看 → 仿真模考 → 重诊」编排。
 * 每项都带站内直达链接（不含 base，由界面拼接）。
 */
export function buildFourteenDayPlan(results: DiagnosticModuleResult[]): PlanDay[] {
  const weakest = weakestModules(results, 3).map(moduleInfo);
  while (weakest.length < 3) {
    const next = MODULES.find((module) => !weakest.some((item) => item.id === module.id));
    if (!next) break;
    weakest.push(next);
  }
  const [first, second, third] = weakest;
  const firstLesson = first.lessons[0];
  const secondLesson = first.lessons[1];
  const thirdLesson = second.lessons[0];
  const fourthLesson = second.lessons[1];
  const fifthLesson = third.lessons[0];
  const sixthLesson = third.lessons[1];

  return [
    {
      day: 1,
      title: `微课重构：${firstLesson.title}`,
      description: `先读「${first.title}」的第一节微课，把核心概念、适用条件和母题步骤说清楚，再完成当堂 4 题。`,
      minutes: 35,
      href: `/lesson/${firstLesson.slug}`,
      linkLabel: '进入微课',
      taskType: 'lesson',
      moduleId: first.id,
      lessonSlug: firstLesson.slug,
    },
    {
      day: 2,
      title: `微课重构：${secondLesson.title}`,
      description: `继续攻克「${first.title}」第二节，重点看母题精讲和评分点意识；读完立刻做当堂检测。`,
      minutes: 35,
      href: `/lesson/${secondLesson.slug}`,
      linkLabel: '进入微课',
      taskType: 'lesson',
      moduleId: first.id,
      lessonSlug: secondLesson.slug,
    },
    {
      day: 3,
      title: `基础专项 + 公式回看：${first.title}`,
      description: `限时完成 6 道「${first.title}」基础题；做完对照公式速查，把用错的公式条件抄进错题本。`,
      minutes: 30,
      href: practiceHref(first.id, 'basic', 6),
      linkLabel: '开始专项',
      taskType: 'practice',
      moduleId: first.id,
    },
    {
      day: 4,
      title: `错题复习 + 公式回看：${first.title}`,
      description:
        '打开错题本，完成今天到期的复习；再回看公式速查中本模块的公式、适用条件和易错提醒。',
      minutes: 25,
      href: '/review',
      linkLabel: '打开错题本',
      taskType: 'review',
      moduleId: first.id,
    },
    {
      day: 5,
      title: `微课重构：${thirdLesson.title}`,
      description: `转向第二个薄弱模块「${second.title}」，读第一节微课并完成当堂 4 题，标出仍不理解的步骤。`,
      minutes: 35,
      href: `/lesson/${thirdLesson.slug}`,
      linkLabel: '进入微课',
      taskType: 'lesson',
      moduleId: second.id,
      lessonSlug: thirdLesson.slug,
    },
    {
      day: 6,
      title: `微课重构：${fourthLesson.title}`,
      description: `读「${second.title}」第二节，重点关注模型识别与临界条件，完成当堂检测。`,
      minutes: 35,
      href: `/lesson/${fourthLesson.slug}`,
      linkLabel: '进入微课',
      taskType: 'lesson',
      moduleId: second.id,
      lessonSlug: fourthLesson.slug,
    },
    {
      day: 7,
      title: `中档专项 + 一周小复盘：${second.title}`,
      description: `限时完成 10 道「${second.title}」基础与中档混合题；结束后统计错因，把“会但错”和“不会”分开记录。`,
      minutes: 30,
      href: practiceHref(second.id, 'all', 10),
      linkLabel: '开始专项',
      taskType: 'practice',
      moduleId: second.id,
    },
    {
      day: 8,
      title: `公式回看 + 错题复习：${second.title}`,
      description: '先回看本模块公式速查的适用条件，再完成错题本中到期的复习任务。',
      minutes: 25,
      href: `/formulas?module=${second.id}`,
      linkLabel: '打开公式速查',
      taskType: 'formula',
      moduleId: second.id,
    },
    {
      day: 9,
      title: `微课重构：${fifthLesson.title}`,
      description: `进入第三个薄弱模块「${third.title}」，读第一节微课并完成当堂 4 题。`,
      minutes: 35,
      href: `/lesson/${fifthLesson.slug}`,
      linkLabel: '进入微课',
      taskType: 'lesson',
      moduleId: third.id,
      lessonSlug: fifthLesson.slug,
    },
    {
      day: 10,
      title: `微课重构：${sixthLesson.title}`,
      description: `读「${third.title}」第二节，对照本节目标与学完自检，确认每个要点都能独立说清。`,
      minutes: 35,
      href: `/lesson/${sixthLesson.slug}`,
      linkLabel: '进入微课',
      taskType: 'lesson',
      moduleId: third.id,
      lessonSlug: sixthLesson.slug,
    },
    {
      day: 11,
      title: `薄弱模块中档专项：${third.title}`,
      description: `限时完成 10 道「${third.title}」题，解答题必须对照评分点自评，把失分步骤写进错题本。`,
      minutes: 30,
      href: practiceHref(third.id, 'all', 10),
      linkLabel: '开始专项',
      taskType: 'practice',
      moduleId: third.id,
    },
    {
      day: 12,
      title: '全真限时：仿真模考（一）',
      description:
        '用 75 分钟完整完成 100 分仿真卷：先易后难，卡题超过 3 分钟先跳过；考试中不查资料。',
      minutes: 75,
      href: '/mock',
      linkLabel: '进入模考',
      taskType: 'mock',
    },
    {
      day: 13,
      title: '模考自评 + 错题归档',
      description:
        '逐题对照评分点完成解答题自评，诚实标注得分；再打开错题本，为新增错题逐条归因并完成到期复习。',
      minutes: 40,
      href: '/review',
      linkLabel: '复习错题',
      taskType: 'review',
    },
    {
      day: 14,
      title: '重做诊断，检验 14 天修复成果',
      description:
        '重新完成 16 题满分诊断，对比两次的模块表现和正确率。若基础题仍有失分，把对应微课再读一遍。',
      minutes: 25,
      href: '/diagnose',
      linkLabel: '重新诊断',
      taskType: 'diagnose',
    },
  ];
}

export function scoreDiagnostic(
  questions: DiagnosticQuestion[],
  responses: Record<string, QuestionResponse>,
  now: Date = new Date(),
): DiagnosticResult {
  const byTier: Record<DiagnosticTier, { correct: number; total: number }> = {
    basic: { correct: 0, total: 0 },
    medium: { correct: 0, total: 0 },
  };
  const moduleAccumulator = new Map<ModuleId, { correct: number; total: number }>();
  const wrongIds: string[] = [];
  let correct = 0;

  for (const question of questions) {
    const tier: DiagnosticTier = question.tier === 'basic' ? 'basic' : 'medium';
    if (question.tier !== 'hard') byTier[tier].total += 1;
    const moduleStats = moduleAccumulator.get(question.moduleId) ?? { correct: 0, total: 0 };
    moduleStats.total += 1;
    const grade = gradeObjective(question, responses[question.id]);
    if (grade.status === 'correct') {
      correct += 1;
      if (question.tier !== 'hard') byTier[tier].correct += 1;
      moduleStats.correct += 1;
    } else {
      wrongIds.push(question.id);
    }
    moduleAccumulator.set(question.moduleId, moduleStats);
  }

  const byModule = MODULES.filter((module) => moduleAccumulator.has(module.id)).map((module) => {
    const stats = moduleAccumulator.get(module.id)!;
    return { moduleId: module.id, correct: stats.correct, total: stats.total };
  });

  const percent = questions.length === 0 ? 0 : Math.round((correct / questions.length) * 100);
  return {
    completedAt: now.toISOString(),
    correct,
    total: questions.length,
    percent,
    byTier,
    byModule,
    wrongIds,
    plan: buildFourteenDayPlan(byModule),
  };
}

export function strongestModule(results: DiagnosticModuleResult[]): DiagnosticModuleResult | null {
  return (
    [...results].sort((a, b) => {
      const aRate = a.total ? a.correct / a.total : 0;
      const bRate = b.total ? b.correct / b.total : 0;
      if (bRate !== aRate) return bRate - aRate;
      return b.total - a.total;
    })[0] ?? null
  );
}
