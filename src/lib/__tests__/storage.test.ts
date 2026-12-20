import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addMistake,
  clearMockSession,
  createBackup,
  createDefaultMistakes,
  createDefaultProgress,
  createDefaultSettings,
  DATA_CHANGED_EVENT,
  dataBytes,
  isBackupData,
  loadMistakes,
  loadMockSession,
  loadProgress,
  loadSettings,
  MAX_MOCK_ATTEMPTS,
  markLessonComplete,
  recordAttempt,
  recordLessonVisit,
  recordMockAttempt,
  removeMistake,
  resetAllData,
  restoreBackup,
  reviewMistake,
  saveDiagnostic,
  saveMockSession,
  saveSettings,
  setMistakeErrorType,
  STORAGE_KEYS,
} from '../storage';
import type {
  MockAttemptRecord,
  MockSession,
  DiagnosticResult,
} from '../types';

interface StorageHarness {
  store: Map<string, string>;
  events: Array<{ type: string; detail?: unknown }>;
}

function installWindow(): StorageHarness {
  const store = new Map<string, string>();
  const events: Array<{ type: string; detail?: unknown }> = [];
  const localStorage = {
    getItem: (key: string) => (store.has(key) ? (store.get(key) as string) : null),
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size;
    },
  };
  const win = {
    localStorage,
    dispatchEvent: (event: Event) => {
      events.push({ type: event.type, detail: (event as CustomEvent).detail });
      return true;
    },
  };
  vi.stubGlobal('window', win);
  return { store, events };
}

const DAY1 = new Date(2026, 11, 15, 9, 0, 0);
const DAY2 = new Date(2026, 11, 16, 9, 0, 0);
const DAY3 = new Date(2026, 11, 17, 9, 0, 0);

let harness: StorageHarness;

beforeEach(() => {
  harness = installWindow();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function mockAttempt(id: string, score: number, completedAt = DAY1.toISOString()): MockAttemptRecord {
  return {
    attemptId: id,
    paperId: 'full-score-physics-01',
    paperTitle: '高考物理满分仿真卷（一）',
    startedAt: DAY1.toISOString(),
    completedAt,
    durationSeconds: 4500,
    score,
    maxScore: 100,
    percent: score,
    byModule: [{ moduleId: 'mechanics', score: 18, maxScore: 20 }],
    wrongIds: ['m1-01'],
  };
}

function sampleDiagnostic(): DiagnosticResult {
  return {
    completedAt: DAY1.toISOString(),
    correct: 12,
    total: 16,
    percent: 75,
    byTier: { basic: { correct: 7, total: 8 }, medium: { correct: 5, total: 8 } },
    byModule: [{ moduleId: 'mechanics', correct: 1, total: 2 }],
    wrongIds: ['m1-01', 'm2-01'],
    plan: [
      {
        day: 1,
        title: '测试日',
        description: '测试',
        minutes: 30,
        href: '/lesson/linear-motion',
        linkLabel: '进入微课',
        taskType: 'lesson',
        moduleId: 'mechanics',
      },
    ],
  };
}

describe('无浏览器环境下的降级', () => {
  it('没有 window 时读取默认值、写入返回 false', () => {
    vi.unstubAllGlobals();
    expect(loadSettings().goal).toBe('steady');
    expect(loadProgress()).toEqual(createDefaultProgress());
    expect(loadMistakes()).toEqual(createDefaultMistakes());
    expect(loadMockSession()).toBeNull();
    expect(saveMockSession({} as MockSession)).toBe(false);
    expect(dataBytes()).toBe(0);
    expect(() => resetAllData()).not.toThrow();
    expect(() => clearMockSession()).not.toThrow();
  });
});

describe('设置读写', () => {
  it('默认设置为稳中求进，保存后覆盖目标并更新时间', () => {
    expect(createDefaultSettings(DAY1)).toEqual({
      version: 1,
      goal: 'steady',
      updatedAt: DAY1.toISOString(),
    });
    expect(loadSettings().goal).toBe('steady');

    const saved = saveSettings({ goal: 'full' }, DAY2);
    expect(saved).toEqual({ version: 1, goal: 'full', updatedAt: DAY2.toISOString() });
    expect(loadSettings()).toMatchObject({ goal: 'full', updatedAt: DAY2.toISOString(), version: 1 });
    expect(harness.store.has(STORAGE_KEYS.settings)).toBe(true);
  });

  it('非法目标回退为 steady，损坏 JSON 回退默认值', () => {
    harness.store.set(STORAGE_KEYS.settings, JSON.stringify({ goal: 'impossible' }));
    expect(loadSettings().goal).toBe('steady');

    harness.store.set(STORAGE_KEYS.settings, '{not-json');
    expect(loadSettings().goal).toBe('steady');
  });
});

describe('学习进度：答题、微课、诊断与模考记录', () => {
  it('recordAttempt 累加次数、正确数与每日活跃，并派发数据变更事件', () => {
    recordAttempt('m1-01', true, DAY1);
    const state = recordAttempt('m1-01', false, DAY2);
    expect(state.attempts['m1-01']).toEqual({
      attempts: 2,
      correct: 1,
      lastAt: DAY2.toISOString(),
      lastCorrect: false,
    });
    expect(state.activity).toEqual({ '2026-12-15': 1, '2026-12-16': 1 });

    recordAttempt('m1-02', true, DAY2);
    const loaded = loadProgress();
    expect(loaded.attempts['m1-02']).toMatchObject({ attempts: 1, correct: 1, lastCorrect: true });
    expect(loaded.activity['2026-12-16']).toBe(2);

    const progressEvents = harness.events.filter((event) => event.type === DATA_CHANGED_EVENT);
    expect(progressEvents.length).toBe(3);
    expect(progressEvents[0].detail).toEqual({ key: STORAGE_KEYS.progress });
  });

  it('微课访问与完成：保留首次访问时间，完成才记活跃', () => {
    recordLessonVisit('linear-motion', DAY1);
    let state = loadProgress();
    expect(state.lessons['linear-motion']).toEqual({ lastVisitedAt: DAY1.toISOString() });

    state = markLessonComplete('linear-motion', DAY2);
    expect(state.lessons['linear-motion']).toEqual({
      lastVisitedAt: DAY1.toISOString(),
      completedAt: DAY2.toISOString(),
    });
    expect(state.activity['2026-12-16']).toBe(1);

    state = markLessonComplete('newton-models', DAY3);
    expect(state.lessons['newton-models']).toEqual({
      lastVisitedAt: DAY3.toISOString(),
      completedAt: DAY3.toISOString(),
    });
    expect(state.activity['2026-12-17']).toBe(1);
  });

  it('saveDiagnostic 保存最近一次诊断结果', () => {
    const result = sampleDiagnostic();
    saveDiagnostic(result);
    expect(loadProgress().diagnostic).toEqual(result);
  });

  it('recordMockAttempt 按 attemptId upsert 并置顶', () => {
    recordMockAttempt(mockAttempt('a1', 80));
    recordMockAttempt(mockAttempt('a2', 90));
    let state = loadProgress();
    expect(state.mockAttempts.map((item) => item.attemptId)).toEqual(['a2', 'a1']);

    recordMockAttempt(mockAttempt('a1', 95));
    state = loadProgress();
    expect(state.mockAttempts.map((item) => item.attemptId)).toEqual(['a1', 'a2']);
    expect(state.mockAttempts[0].score).toBe(95);

    recordMockAttempt(mockAttempt('a3', 85));
    state = loadProgress();
    expect(state.mockAttempts.map((item) => item.attemptId)).toEqual(['a3', 'a1', 'a2']);
  });

  it(`模考记录最多保留 ${MAX_MOCK_ATTEMPTS} 条`, () => {
    expect(MAX_MOCK_ATTEMPTS).toBeGreaterThanOrEqual(200);
    for (let index = 0; index < MAX_MOCK_ATTEMPTS + 5; index += 1) {
      recordMockAttempt(mockAttempt(`attempt-${index}`, index));
    }
    const state = loadProgress();
    expect(state.mockAttempts).toHaveLength(MAX_MOCK_ATTEMPTS);
    expect(state.mockAttempts[0].attemptId).toBe(`attempt-${MAX_MOCK_ATTEMPTS + 4}`);
    expect(state.mockAttempts[MAX_MOCK_ATTEMPTS - 1].attemptId).toBe('attempt-5');
  });

  it('loadProgress 对损坏或字段缺失的数据做兜底', () => {
    harness.store.set(STORAGE_KEYS.progress, '{broken');
    expect(loadProgress()).toEqual(createDefaultProgress());

    harness.store.set(
      STORAGE_KEYS.progress,
      JSON.stringify({ attempts: null, lessons: 'x', activity: [], mockAttempts: {} }),
    );
    expect(loadProgress()).toEqual(createDefaultProgress());
  });
});

describe('错题本存储', () => {
  it('addMistake 新建与重复归档累计 lapse', () => {
    let state = addMistake('m1-01', 'mechanics', undefined, DAY1);
    const first = state.items['m1-01'];
    expect(first).toMatchObject({
      questionId: 'm1-01',
      moduleId: 'mechanics',
      errorType: 'unclassified',
      stage: 0,
      lapses: 0,
      reviewCount: 0,
      nextReviewAt: '2026-12-16',
    });

    state = addMistake('m1-01', 'mechanics', 'math', DAY2);
    const second = state.items['m1-01'];
    expect(second.lapses).toBe(1);
    expect(second.errorType).toBe('math');
    expect(second.createdAt).toBe(first.createdAt);
    expect(second.updatedAt).toBe(DAY2.toISOString());
    expect(second.stage).toBe(0);
    expect(second.nextReviewAt).toBe('2026-12-17');
    expect(loadMistakes().items['m1-01'].lapses).toBe(1);
  });

  it('reviewMistake 按反馈更新排期，未知题目不写入', () => {
    addMistake('m1-03', 'mechanics', 'reading', DAY1);
    let state = reviewMistake('m1-03', 'good', DAY2);
    expect(state.items['m1-03']).toMatchObject({
      stage: 1,
      reviewCount: 1,
      lapses: 0,
      nextReviewAt: '2026-12-19',
    });

    state = reviewMistake('m1-03', 'hard', DAY3);
    expect(state.items['m1-03']).toMatchObject({ stage: 1, reviewCount: 2, nextReviewAt: '2026-12-20' });

    state = reviewMistake('m1-03', 'again', DAY3);
    expect(state.items['m1-03']).toMatchObject({ stage: 0, reviewCount: 3, lapses: 1, nextReviewAt: '2026-12-18' });

    const before = JSON.stringify(state);
    reviewMistake('not-exist', 'good', DAY3);
    expect(JSON.stringify(loadMistakes())).toBe(before);
  });

  it('setMistakeErrorType 与 removeMistake', () => {
    addMistake('m2-01', 'curvilinear', 'model', DAY1);
    let state = setMistakeErrorType('m2-01', 'expression', DAY2);
    expect(state.items['m2-01']).toMatchObject({
      errorType: 'expression',
      updatedAt: DAY2.toISOString(),
      createdAt: DAY1.toISOString(),
    });

    setMistakeErrorType('ghost', 'math', DAY2);
    expect(loadMistakes().items['ghost']).toBeUndefined();

    state = removeMistake('m2-01');
    expect(state.items['m2-01']).toBeUndefined();
    expect(loadMistakes().items).toEqual({});
  });

  it('loadMistakes 对损坏数据兜底', () => {
    harness.store.set(STORAGE_KEYS.mistakes, 'oops');
    expect(loadMistakes()).toEqual({ version: 1, items: {} });
    harness.store.set(STORAGE_KEYS.mistakes, JSON.stringify({ version: 1, items: null }));
    expect(loadMistakes()).toEqual({ version: 1, items: {} });
  });
});

describe('模考会话存储', () => {
  const session: MockSession = {
    version: 1,
    attemptId: 'attempt-1',
    paperId: 'full-score-physics-01',
    startedAt: DAY1.toISOString(),
    endsAt: new Date(DAY1.getTime() + 75 * 60 * 1000).toISOString(),
    answers: { 'm1-06': { selected: [1] } },
    selfScores: {},
    selfChecks: { 'm3-08': [0, 1] },
    submitted: false,
  };

  it('保存、读取、清除会话', () => {
    expect(loadMockSession()).toBeNull();
    expect(saveMockSession(session)).toBe(true);
    expect(loadMockSession()).toEqual(session);
    expect(harness.events.some((event) => event.detail && (event.detail as { key?: string }).key === STORAGE_KEYS.mockSession)).toBe(true);

    clearMockSession();
    expect(loadMockSession()).toBeNull();
    expect(harness.store.has(STORAGE_KEYS.mockSession)).toBe(false);
  });

  it('版本不匹配或缺少字段的会话视为无效', () => {
    harness.store.set(STORAGE_KEYS.mockSession, JSON.stringify({ ...session, version: 2 }));
    expect(loadMockSession()).toBeNull();
    harness.store.set(STORAGE_KEYS.mockSession, JSON.stringify({ ...session, paperId: '' }));
    expect(loadMockSession()).toBeNull();
    harness.store.set(STORAGE_KEYS.mockSession, JSON.stringify({ ...session, answers: null }));
    expect(loadMockSession()).toBeNull();
  });
});

describe('备份、恢复与清空', () => {
  it('createBackup 生成完整快照且通过校验', () => {
    saveSettings({ goal: 'foundation' }, DAY1);
    recordAttempt('m1-01', true, DAY1);
    addMistake('m1-01', 'mechanics', 'reading', DAY1);
    saveMockSession({
      version: 1,
      paperId: 'full-score-physics-01',
      startedAt: DAY1.toISOString(),
      endsAt: DAY1.toISOString(),
      answers: {},
      selfScores: {},
      submitted: false,
    });

    const backup = createBackup(DAY2);
    expect(backup.format).toBe('gaokao-physics-baodian-backup');
    expect(backup.version).toBe(1);
    expect(backup.exportedAt).toBe(DAY2.toISOString());
    expect(backup.settings.goal).toBe('foundation');
    expect(backup.progress.attempts['m1-01'].attempts).toBe(1);
    expect(backup.mistakes.items['m1-01'].errorType).toBe('reading');
    expect(backup.mockSession?.paperId).toBe('full-score-physics-01');
    expect(isBackupData(backup)).toBe(true);
    expect(dataBytes()).toBeGreaterThan(0);
  });

  it('isBackupData 拒绝无效结构', () => {
    expect(isBackupData(null)).toBe(false);
    expect(isBackupData({})).toBe(false);
    expect(isBackupData('string')).toBe(false);
    expect(isBackupData({ format: 'gaokao-physics-baodian-backup', version: 1, settings: { version: 1 } })).toBe(false);
    const valid = createBackup(DAY2);
    expect(isBackupData({ ...valid, version: 2 })).toBe(false);
    expect(isBackupData({ ...valid, progress: { ...valid.progress, mockAttempts: null } })).toBe(false);
  });

  it('resetAllData 清空四个键，restoreBackup 可完整恢复', () => {
    saveSettings({ goal: 'full' }, DAY1);
    recordAttempt('m1-01', true, DAY1);
    addMistake('m1-01', 'mechanics', 'reading', DAY1);
    const backup = createBackup(DAY1);
    const keysBefore = Array.from(harness.store.keys());
    expect(keysBefore.sort()).toEqual(
      [STORAGE_KEYS.settings, STORAGE_KEYS.progress, STORAGE_KEYS.mistakes].sort(),
    );

    resetAllData();
    expect(harness.store.size).toBe(0);
    expect(loadSettings().goal).toBe('steady');
    expect(loadProgress().attempts).toEqual({});

    const restored = restoreBackup(backup);
    expect(restored).toEqual({ settings: true, progress: true, mistakes: true, mockSession: true });
    expect(loadSettings().goal).toBe('full');
    expect(loadProgress().attempts['m1-01'].attempts).toBe(1);
    expect(loadMistakes().items['m1-01'].errorType).toBe('reading');
    expect(loadMockSession()).toBeNull();
  });

  it('restoreBackup 对非空 mockSession 写回会话', () => {
    const backup = createBackup(DAY1);
    const withSession = {
      ...backup,
      mockSession: {
        version: 1 as const,
        paperId: 'full-score-physics-01',
        startedAt: DAY1.toISOString(),
        endsAt: DAY1.toISOString(),
        answers: { 'm1-06': { selected: [1] } },
        selfScores: {},
        submitted: false,
      },
    };
    const result = restoreBackup(withSession);
    expect(result.mockSession).toBe(true);
    expect(loadMockSession()).toEqual(withSession.mockSession);
  });

  it('localStorage 抛错时安全降级', () => {
    const broken = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
      removeItem: () => {
        throw new Error('denied');
      },
      length: 0,
      clear: () => undefined,
      key: () => null,
    };
    vi.stubGlobal('window', { localStorage: broken, dispatchEvent: () => true });
    expect(loadProgress()).toEqual(createDefaultProgress());
    expect(saveSettings({ goal: 'full' }, DAY1).goal).toBe('full');
    expect(saveMockSession({} as MockSession)).toBe(false);
    expect(dataBytes()).toBe(0);
    expect(() => resetAllData()).not.toThrow();
  });
});
