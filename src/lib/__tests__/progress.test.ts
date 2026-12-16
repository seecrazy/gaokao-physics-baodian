import { describe, expect, it } from 'vitest';
import type { ModuleId } from '../../data/modules';
import {
  activeDays,
  activitySeries,
  allModuleStats,
  bestMockAttempt,
  currentStreak,
  goalLabel,
  masteryState,
  MASTERY_LABELS,
  moduleStats,
  overallSummary,
  summarizeQuestions,
  weakestModuleStats,
} from '../progress';
import type { AttemptRecord, MockAttemptRecord, ProgressState } from '../types';

const NOW = new Date(2026, 11, 15, 12, 0, 0);

function emptyProgress(): ProgressState {
  return { version: 1, attempts: {}, lessons: {}, activity: {}, mockAttempts: [] };
}

function attempt(attempts: number, correct: number, lastAt: string): AttemptRecord {
  return { attempts, correct, lastAt, lastCorrect: correct === attempts };
}

function mockAttempt(id: string, percent: number): MockAttemptRecord {
  return {
    attemptId: id,
    paperId: 'full-score-physics-01',
    paperTitle: '高考物理满分仿真卷（一）',
    startedAt: '2026-12-01T08:00:00.000Z',
    completedAt: '2026-12-01T09:15:00.000Z',
    durationSeconds: 4500,
    score: Math.round(percent),
    maxScore: 100,
    percent,
    byModule: [],
    wrongIds: [],
  };
}

describe('答题统计与掌握度', () => {
  it('summarizeQuestions 汇总作答次数、正确率与最近时间', () => {
    const progress = emptyProgress();
    progress.attempts = {
      a: attempt(2, 2, '2026-12-10T08:00:00.000Z'),
      b: attempt(2, 1, '2026-12-12T08:00:00.000Z'),
      x: attempt(5, 5, '2026-12-14T08:00:00.000Z'),
    };
    const summary = summarizeQuestions(['a', 'b', 'c'], progress);
    expect(summary).toEqual({
      questionTotal: 3,
      attemptedQuestions: 2,
      attempts: 4,
      correct: 3,
      accuracy: 0.75,
      lastAt: '2026-12-12T08:00:00.000Z',
    });
  });

  it('没有作答时返回全零与 0 正确率', () => {
    const summary = summarizeQuestions(['a', 'b'], emptyProgress());
    expect(summary).toEqual({
      questionTotal: 2,
      attemptedQuestions: 0,
      attempts: 0,
      correct: 0,
      accuracy: 0,
      lastAt: undefined,
    });
  });

  it('masteryState 按正确率与覆盖率划分四档', () => {
    const base = {
      questionTotal: 4,
      attemptedQuestions: 2,
      attempts: 4,
      correct: 3,
      accuracy: 0.75,
      lastAt: '2026-12-12T08:00:00.000Z',
    };
    expect(masteryState({ ...base, attempts: 0, accuracy: 0 })).toBe('untouched');
    expect(masteryState(base)).toBe('practicing'); // 75%
    expect(masteryState({ ...base, correct: 4, accuracy: 1 })).toBe('stable'); // 100% & 覆盖 50%
    expect(masteryState({ ...base, correct: 4, accuracy: 1, attemptedQuestions: 1 })).toBe('practicing'); // 覆盖不足
    expect(masteryState({ ...base, correct: 2, accuracy: 0.5 })).toBe('learning'); // 50%
    expect(
      masteryState({ ...base, attempts: 2, correct: 2, accuracy: 1, attemptedQuestions: 1, questionTotal: 10 }),
    ).toBe('practicing');
    expect(masteryState({ ...base, accuracy: 0.88, attemptedQuestions: 2 })).toBe('stable');
    expect(masteryState({ ...base, accuracy: 0.62 })).toBe('practicing');
    expect(masteryState({ ...base, accuracy: 0.61 })).toBe('learning');
    expect(MASTERY_LABELS.untouched).toBe('未开始');
    expect(MASTERY_LABELS.stable).toBe('稳拿');
  });

  it('moduleStats / allModuleStats / overallSummary 按题目集合统计', () => {
    const questions: Array<{ id: string; moduleId: ModuleId }> = [
      { id: 'q1', moduleId: 'mechanics' },
      { id: 'q2', moduleId: 'mechanics' },
      { id: 'q3', moduleId: 'curvilinear' },
    ];
    const progress = emptyProgress();
    progress.attempts = {
      q1: attempt(1, 1, '2026-12-10T08:00:00.000Z'),
      q2: attempt(1, 0, '2026-12-11T08:00:00.000Z'),
      q3: attempt(2, 2, '2026-12-12T08:00:00.000Z'),
    };

    const mechanics = moduleStats('mechanics', questions, progress);
    expect(mechanics).toMatchObject({
      moduleId: 'mechanics',
      questionTotal: 2,
      attemptedQuestions: 2,
      attempts: 2,
      correct: 1,
      accuracy: 0.5,
      state: 'learning',
    });

    const electricity = moduleStats('electricity', questions, progress);
    expect(electricity).toMatchObject({ questionTotal: 0, attempts: 0, state: 'untouched' });

    const all = allModuleStats(questions, progress);
    expect(all.map((item) => item.moduleId)).toEqual(['mechanics', 'curvilinear']);
    expect(all[1]).toMatchObject({ moduleId: 'curvilinear', attempts: 2, correct: 2, state: 'stable' });

    const overall = overallSummary(questions, progress);
    expect(overall).toMatchObject({ questionTotal: 3, attempts: 4, correct: 3, accuracy: 0.75 });
  });

  it('weakestModuleStats 优先未开始，其次正确率低', () => {
    const progress = emptyProgress();
    const questions: Array<{ id: string; moduleId: ModuleId }> = [
      { id: 'a', moduleId: 'mechanics' },
      { id: 'b', moduleId: 'mechanics' },
      { id: 'c', moduleId: 'curvilinear' },
      { id: 'd', moduleId: 'curvilinear' },
      { id: 'e', moduleId: 'electricity' },
    ];
    progress.attempts = {
      a: attempt(2, 2, '2026-12-10T08:00:00.000Z'),
      b: attempt(2, 2, '2026-12-10T08:00:00.000Z'),
      c: attempt(2, 0, '2026-12-10T08:00:00.000Z'),
      d: attempt(2, 1, '2026-12-10T08:00:00.000Z'),
    };
    const stats = allModuleStats(questions, progress);
    expect(weakestModuleStats(stats, 2).map((item) => item.moduleId)).toEqual(['electricity', 'curvilinear']);
    expect(weakestModuleStats(stats, 1).map((item) => item.moduleId)).toEqual(['electricity']);
    expect(weakestModuleStats([], 2)).toEqual([]);
  });
});

describe('学习活跃度', () => {
  it('activitySeries 输出最近 N 天，含日期标签与计数', () => {
    const progress = emptyProgress();
    progress.activity = { '2026-12-15': 3, '2026-12-09': 1, '2026-12-01': 9 };
    const series = activitySeries(progress, 7, NOW);
    expect(series).toHaveLength(7);
    expect(series.map((point) => point.date)).toEqual([
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
      '2026-12-14',
      '2026-12-15',
    ]);
    expect(series[0]).toEqual({ date: '2026-12-09', label: '12/9', count: 1 });
    expect(series[6]).toEqual({ date: '2026-12-15', label: '12/15', count: 3 });
    expect(series[1].count).toBe(0);
    expect(activitySeries(progress, 1, NOW)).toHaveLength(1);
    expect(activitySeries(progress, 0, NOW)).toHaveLength(1);
  });

  it('currentStreak 保留当天未学习但昨天仍连续的情况', () => {
    const progress = emptyProgress();
    progress.activity = { '2026-12-15': 1, '2026-12-14': 2, '2026-12-13': 1, '2026-12-11': 5 };
    expect(currentStreak(progress, NOW)).toBe(3);

    const notYetToday = emptyProgress();
    notYetToday.activity = { '2026-12-14': 2, '2026-12-13': 1 };
    expect(currentStreak(notYetToday, NOW)).toBe(2);

    const stale = emptyProgress();
    stale.activity = { '2026-12-13': 1 };
    expect(currentStreak(stale, NOW)).toBe(0);

    expect(currentStreak(emptyProgress(), NOW)).toBe(0);
  });

  it('activeDays 只统计有记录的天数', () => {
    const progress = emptyProgress();
    progress.activity = { '2026-12-15': 2, '2026-12-14': 0, '2026-12-13': 1 };
    expect(activeDays(progress)).toBe(2);
    expect(activeDays(emptyProgress())).toBe(0);
  });
});

describe('目标与最佳模考', () => {
  it('goalLabel 给出三种目标文案', () => {
    expect(goalLabel('foundation')).toContain('75');
    expect(goalLabel('steady')).toContain('88');
    expect(goalLabel('full')).toContain('100');
  });

  it('bestMockAttempt 返回正确率最高的一次', () => {
    const progress = emptyProgress();
    expect(bestMockAttempt(progress)).toBeNull();
    progress.mockAttempts = [mockAttempt('a', 72), mockAttempt('b', 91), mockAttempt('c', 85)];
    expect(bestMockAttempt(progress)?.attemptId).toBe('b');
  });
});
