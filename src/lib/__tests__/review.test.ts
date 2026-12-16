import { describe, expect, it } from 'vitest';
import { addDaysToKey, toDateKey } from '../date';
import {
  createMistake,
  DEFAULT_ERROR_TYPE,
  dueMistakes,
  ERROR_TYPES,
  errorTypeLabel,
  isMistakeDue,
  nextStage,
  REVIEW_HINTS,
  REVIEW_INTERVAL_DAYS,
  REVIEW_LABELS,
  reviewStageLabel,
  scheduleReview,
} from '../review';
import type { MistakeRecord } from '../types';

const NOW = new Date(2026, 11, 15, 9, 30, 0);

describe('复习间隔与关卡', () => {
  it('间隔为 1 / 3 / 7 / 21 / 45 天', () => {
    expect([...REVIEW_INTERVAL_DAYS]).toEqual([1, 3, 7, 21, 45]);
  });

  it('nextStage 根据反馈前进、保持或回到第 1 关', () => {
    expect(nextStage(0, 'good')).toBe(1);
    expect(nextStage(1, 'good')).toBe(2);
    expect(nextStage(4, 'good')).toBe(4);
    expect(nextStage(0, 'again')).toBe(0);
    expect(nextStage(3, 'again')).toBe(0);
    expect(nextStage(2, 'hard')).toBe(2);
    expect(nextStage(4, 'hard')).toBe(4);
    expect(nextStage(99, 'hard')).toBe(4);
    expect(nextStage(-5, 'good')).toBe(1);
  });

  it('reviewStageLabel 给出关卡与间隔', () => {
    expect(reviewStageLabel(0)).toContain('第 1 关');
    expect(reviewStageLabel(0)).toContain('1 天');
    expect(reviewStageLabel(4)).toContain('第 5 关');
    expect(reviewStageLabel(4)).toContain('45 天');
    expect(reviewStageLabel(9)).toBe(reviewStageLabel(4));
    expect(reviewStageLabel(-2)).toBe(reviewStageLabel(0));
  });

  it('文案表完整', () => {
    expect(Object.keys(REVIEW_LABELS)).toEqual(['again', 'hard', 'good']);
    expect(Object.keys(REVIEW_HINTS)).toEqual(['again', 'hard', 'good']);
    expect(ERROR_TYPES.map((item) => item.id)).toContain(DEFAULT_ERROR_TYPE);
    expect(errorTypeLabel('reading')).toBe('审题疏漏');
    expect(errorTypeLabel('not-exist')).toBe('待归因');
  });
});

describe('错题记录与排期', () => {
  it('createMistake 默认待归因，1 天后复习', () => {
    const record = createMistake('m1-01', 'mechanics', undefined, NOW);
    expect(record).toMatchObject({
      questionId: 'm1-01',
      moduleId: 'mechanics',
      errorType: 'unclassified',
      stage: 0,
      lapses: 0,
      reviewCount: 0,
      createdAt: NOW.toISOString(),
      updatedAt: NOW.toISOString(),
      nextReviewAt: addDaysToKey(NOW, 1),
    });
    expect(record.nextReviewAt).toBe('2026-12-16');
  });

  it('createMistake 接受指定错因，空字符串回退为待归因', () => {
    expect(createMistake('m1-01', 'mechanics', 'math', NOW).errorType).toBe('math');
    expect(createMistake('m1-01', 'mechanics', '', NOW).errorType).toBe('unclassified');
  });

  it('scheduleReview 按反馈推进间隔并累加计数', () => {
    const base = createMistake('m1-03', 'mechanics', 'reading', NOW);
    const day2 = new Date(2026, 11, 16, 20, 0, 0);

    const good = scheduleReview(base, 'good', day2);
    expect(good.stage).toBe(1);
    expect(good.lapses).toBe(0);
    expect(good.reviewCount).toBe(1);
    expect(good.nextReviewAt).toBe(addDaysToKey(day2, 3));
    expect(good.updatedAt).toBe(day2.toISOString());
    expect(good.createdAt).toBe(base.createdAt);
    expect(good.errorType).toBe('reading');

    const hard = scheduleReview(good, 'hard', new Date(2026, 11, 19, 8, 0, 0));
    expect(hard.stage).toBe(1);
    expect(hard.lapses).toBe(0);
    expect(hard.reviewCount).toBe(2);
    expect(hard.nextReviewAt).toBe('2026-12-22');

    const again = scheduleReview(hard, 'again', new Date(2026, 11, 22, 8, 0, 0));
    expect(again.stage).toBe(0);
    expect(again.lapses).toBe(1);
    expect(again.reviewCount).toBe(3);
    expect(again.nextReviewAt).toBe('2026-12-23');
    expect(again.createdAt).toBe(base.createdAt);
  });

  it('已到最高关时 good 仍保持 45 天间隔', () => {
    const top: MistakeRecord = {
      ...createMistake('m2-01', 'curvilinear', 'model', NOW),
      stage: 4,
      reviewCount: 7,
    };
    const next = scheduleReview(top, 'good', NOW);
    expect(next.stage).toBe(4);
    expect(next.nextReviewAt).toBe(addDaysToKey(NOW, 45));
    expect(next.reviewCount).toBe(8);
  });

  it('isMistakeDue 与 dueMistakes 按日期比较并排序', () => {
    const a = { ...createMistake('a', 'mechanics', undefined, NOW), nextReviewAt: '2026-12-15' };
    const b = { ...createMistake('b', 'mechanics', undefined, NOW), nextReviewAt: '2026-12-14' };
    const c = { ...createMistake('c', 'mechanics', undefined, NOW), nextReviewAt: '2026-12-17' };

    expect(isMistakeDue(a, NOW)).toBe(true);
    expect(isMistakeDue(c, NOW)).toBe(false);
    expect(dueMistakes([c, a, b], NOW).map((item) => item.questionId)).toEqual(['b', 'a']);
    expect(dueMistakes([c], NOW)).toEqual([]);
    expect(toDateKey(NOW)).toBe('2026-12-15');
  });
});
