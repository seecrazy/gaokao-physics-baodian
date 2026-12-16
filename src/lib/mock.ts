import { MODULES } from '../data/modules';
import type { ModuleId } from '../data/modules';
import type { GradableQuestion, Paper } from '../data/types';
import type { MockResponses, SelfScores } from './types';
import { gradeObjective } from './quiz';

export type MockGradableQuestion = GradableQuestion & { moduleId: ModuleId };

export interface PaperEntry {
  questionId: string;
  sectionId: string;
  sectionTitle: string;
  number: number;
  points: number;
}

export interface QuestionScore {
  questionId: string;
  points: number;
  awarded: number;
  auto: boolean;
  pending: boolean;
  correct: boolean | null;
}

export interface MockScoreResult {
  total: number;
  maxScore: number;
  autoScore: number;
  selfScore: number;
  percent: number;
  pendingSolveIds: string[];
  wrongIds: string[];
  byModule: Array<{ moduleId: ModuleId; score: number; maxScore: number }>;
  questionScores: QuestionScore[];
}

export function paperEntries(paper: Paper): PaperEntry[] {
  const entries: PaperEntry[] = [];
  let number = 0;
  for (const section of paper.sections) {
    for (const questionId of section.questionIds) {
      number += 1;
      entries.push({
        questionId,
        sectionId: section.id,
        sectionTitle: section.title,
        number,
        points: section.pointsByQuestion[questionId] ?? 0,
      });
    }
  }
  return entries;
}

export function maxPaperScore(paper: Paper): number {
  return paperEntries(paper).reduce((total, entry) => total + entry.points, 0);
}

/**
 * 模考判分：
 * - 单选 / 填空：全对满分，否则 0 分；
 * - 多选：全对满分，少选且无错选得一半分，有错选或未选 0 分；
 * - 解答题：使用 selfScores 中已确认的自评分数（限制在 0..points）；未确认前为 pending，不计入总分。
 */
export function scoreMock(
  paper: Paper,
  questions: MockGradableQuestion[],
  responses: MockResponses,
  selfScores: SelfScores,
): MockScoreResult {
  const questionMap = new Map(questions.map((question) => [question.id, question]));
  const entries = paperEntries(paper);
  const questionScores: QuestionScore[] = [];
  const pendingSolveIds: string[] = [];
  const wrongIds: string[] = [];
  const moduleScores = new Map<ModuleId, { score: number; maxScore: number }>();
  let autoScore = 0;
  let selfScore = 0;

  for (const entry of entries) {
    const question = questionMap.get(entry.questionId);
    if (!question) {
      throw new Error(`Paper references missing question: ${entry.questionId}`);
    }
    const moduleStat = moduleScores.get(question.moduleId) ?? { score: 0, maxScore: 0 };
    moduleStat.maxScore += entry.points;
    let awarded = 0;
    let pending = false;
    let correct: boolean | null = null;

    if (question.type === 'solve') {
      const manual = selfScores[entry.questionId];
      if (typeof manual === 'number' && Number.isFinite(manual)) {
        awarded = Math.min(entry.points, Math.max(0, manual));
        selfScore += awarded;
        correct = awarded >= entry.points;
      } else {
        pending = true;
        pendingSolveIds.push(entry.questionId);
      }
    } else {
      const grade = gradeObjective(question, responses[entry.questionId]);
      const capped = Math.min(entry.points, grade.awarded);
      awarded = capped;
      autoScore += awarded;
      correct = grade.status === 'correct';
    }

    if (!pending && awarded < entry.points) {
      wrongIds.push(entry.questionId);
    }

    moduleStat.score += awarded;
    moduleScores.set(question.moduleId, moduleStat);
    questionScores.push({
      questionId: entry.questionId,
      points: entry.points,
      awarded,
      auto: question.type !== 'solve',
      pending,
      correct,
    });
  }

  const maxScore = entries.reduce((total, entry) => total + entry.points, 0);
  const total = questionScores.reduce((sum, item) => sum + item.awarded, 0);

  return {
    total,
    maxScore,
    autoScore,
    selfScore,
    percent: maxScore > 0 ? Math.round((total / maxScore) * 100) : 0,
    pendingSolveIds,
    wrongIds,
    byModule: MODULES.filter((module) => moduleScores.has(module.id)).map((module) => {
      const stat = moduleScores.get(module.id)!;
      return { moduleId: module.id, score: stat.score, maxScore: stat.maxScore };
    }),
    questionScores,
  };
}

export function validatePaper(paper: Paper, questions: Array<{ id: string }>): string[] {
  const errors: string[] = [];
  const entries = paperEntries(paper);
  const ids = entries.map((entry) => entry.questionId);
  if (new Set(ids).size !== ids.length) errors.push('试卷中有重复题目');
  const total = maxPaperScore(paper);
  if (total !== paper.totalScore) {
    errors.push(`试卷标注 ${paper.totalScore} 分，实际 ${total} 分`);
  }
  if (paper.sections.some((section) => section.questionIds.length === 0)) {
    errors.push('试卷中存在空大题');
  }
  for (const entry of entries) {
    if (!questions.some((question) => question.id === entry.questionId)) {
      errors.push(`缺少题目 ${entry.questionId}`);
    }
    if (!(entry.points > 0)) errors.push(`题目 ${entry.questionId} 分值无效`);
  }
  return errors;
}
