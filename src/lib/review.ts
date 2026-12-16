import { addDaysToKey, toDateKey } from './date';
import type { MistakeRecord, ReviewGrade } from './types';

export const REVIEW_INTERVAL_DAYS = [1, 3, 7, 21, 45] as const;

export const REVIEW_LABELS: Record<ReviewGrade, string> = {
  again: '还不会',
  hard: '有进步',
  good: '已掌握',
};

export const REVIEW_HINTS: Record<ReviewGrade, string> = {
  again: '回到第 1 关，1 天后再复习',
  hard: '保持当前关卡，按原间隔再来一次',
  good: '进入下一关，间隔拉长',
};

export const ERROR_TYPES = [
  { id: 'reading', label: '审题疏漏', description: '漏条件、看错问题或误解题意' },
  { id: 'model', label: '模型误判', description: '没有认出研究对象、物理过程或临界状态' },
  { id: 'law', label: '规律误用', description: '公式或规律的适用条件用错' },
  { id: 'math', label: '数学运算', description: '符号、运算、单位换算或最后一步算错' },
  { id: 'expression', label: '规范表达', description: '会做但步骤、方程、结论或单位写不全' },
  { id: 'strategy', label: '策略节奏', description: '时间分配、答题顺序或检查方式有问题' },
  { id: 'unclassified', label: '待归因', description: '尚未完成错因分析' },
] as const;

export type ErrorTypeId = (typeof ERROR_TYPES)[number]['id'];

export const DEFAULT_ERROR_TYPE: ErrorTypeId = 'unclassified';

export function errorTypeLabel(id: string): string {
  return ERROR_TYPES.find((item) => item.id === id)?.label ?? '待归因';
}

export function nextStage(currentStage: number, grade: ReviewGrade): number {
  const safeStage = Math.min(Math.max(0, currentStage), REVIEW_INTERVAL_DAYS.length - 1);
  if (grade === 'again') return 0;
  if (grade === 'hard') return safeStage;
  return Math.min(safeStage + 1, REVIEW_INTERVAL_DAYS.length - 1);
}

export function scheduleReview(
  record: MistakeRecord,
  grade: ReviewGrade,
  now: Date = new Date(),
): MistakeRecord {
  const stage = nextStage(record.stage, grade);
  const interval = REVIEW_INTERVAL_DAYS[stage];
  return {
    ...record,
    stage,
    lapses: grade === 'again' ? record.lapses + 1 : record.lapses,
    updatedAt: now.toISOString(),
    nextReviewAt: addDaysToKey(now, interval),
    reviewCount: record.reviewCount + 1,
  };
}

export function createMistake(
  questionId: string,
  moduleId: MistakeRecord['moduleId'],
  errorType: string = DEFAULT_ERROR_TYPE,
  now: Date = new Date(),
): MistakeRecord {
  return {
    questionId,
    moduleId,
    errorType: errorType || DEFAULT_ERROR_TYPE,
    stage: 0,
    lapses: 0,
    createdAt: now.toISOString(),
    updatedAt: now.toISOString(),
    nextReviewAt: addDaysToKey(now, REVIEW_INTERVAL_DAYS[0]),
    reviewCount: 0,
  };
}

export function isMistakeDue(record: MistakeRecord, now: Date = new Date()): boolean {
  return record.nextReviewAt <= toDateKey(now);
}

export function dueMistakes(records: MistakeRecord[], now: Date = new Date()): MistakeRecord[] {
  return records
    .filter((record) => isMistakeDue(record, now))
    .sort((a, b) => a.nextReviewAt.localeCompare(b.nextReviewAt));
}

export function reviewStageLabel(stage: number): string {
  const safe = Math.min(Math.max(0, stage), REVIEW_INTERVAL_DAYS.length - 1);
  return `第 ${safe + 1} 关 · ${REVIEW_INTERVAL_DAYS[safe]} 天间隔`;
}
