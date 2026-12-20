import { toDateKey } from './date';
import { createMistake, DEFAULT_ERROR_TYPE, scheduleReview } from './review';
import type {
  AppSettings,
  AttemptRecord,
  BackupData,
  DiagnosticResult,
  LearningGoal,
  LessonProgress,
  MistakeRecord,
  MistakeState,
  MockAttemptRecord,
  MockSession,
  ProgressState,
  ReviewGrade,
} from './types';
import type { ModuleId } from '../data/modules';

export const DATA_CHANGED_EVENT = 'gkbaodian:data-changed';

export const STORAGE_KEYS = {
  settings: 'gkbaodian:settings:v1',
  progress: 'gkbaodian:progress:v1',
  mistakes: 'gkbaodian:mistakes:v1',
  mockSession: 'gkbaodian:mock-session:v1',
  scratch: 'gkbaodian:scratch:v1',
} as const;

type StorageKey = (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS];

function hasBrowserStorage(): boolean {
  try {
    return typeof window !== 'undefined' && Boolean(window.localStorage);
  } catch {
    return false;
  }
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function readJson<T>(key: StorageKey, fallback: T): T {
  if (!hasBrowserStorage()) return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson(key: StorageKey, value: unknown): boolean {
  if (!hasBrowserStorage()) return false;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    emitDataChanged(key);
    return true;
  } catch {
    return false;
  }
}

export function emitDataChanged(key?: string): void {
  if (typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return;
  try {
    const event =
      typeof CustomEvent === 'function'
        ? new CustomEvent(DATA_CHANGED_EVENT, { detail: { key } })
        : ({ type: DATA_CHANGED_EVENT, detail: { key } } as unknown as Event);
    window.dispatchEvent(event);
  } catch {
    // Ignore environments without DOM event support.
  }
}

export function createDefaultSettings(now: Date = new Date()): AppSettings {
  return {
    version: 1,
    goal: 'steady',
    updatedAt: now.toISOString(),
  };
}

export function loadSettings(): AppSettings {
  const fallback = createDefaultSettings();
  const stored = readJson<Partial<AppSettings>>(STORAGE_KEYS.settings, {});
  const goal: LearningGoal =
    stored.goal === 'foundation' || stored.goal === 'full' || stored.goal === 'steady'
      ? stored.goal
      : 'steady';
  return {
    ...fallback,
    ...stored,
    version: 1,
    goal,
  };
}

export function saveSettings(patch: Partial<Pick<AppSettings, 'goal'>>, now: Date = new Date()): AppSettings {
  const next: AppSettings = {
    ...loadSettings(),
    ...patch,
    version: 1,
    updatedAt: now.toISOString(),
  };
  writeJson(STORAGE_KEYS.settings, next);
  return next;
}

export function createDefaultProgress(): ProgressState {
  return {
    version: 1,
    attempts: {},
    lessons: {},
    activity: {},
    mockAttempts: [],
  };
}

export function loadProgress(): ProgressState {
  const raw = readJson<Partial<ProgressState>>(STORAGE_KEYS.progress, {});
  const fallback = createDefaultProgress();
  return {
    ...fallback,
    ...raw,
    version: 1,
    attempts: isPlainRecord(raw.attempts) ? raw.attempts : {},
    lessons: isPlainRecord(raw.lessons) ? raw.lessons : {},
    activity: isPlainRecord(raw.activity) ? raw.activity : {},
    mockAttempts: Array.isArray(raw.mockAttempts) ? raw.mockAttempts : [],
  };
}

export function saveProgress(progress: ProgressState): boolean {
  return writeJson(STORAGE_KEYS.progress, progress);
}

export function updateProgress(mutator: (progress: ProgressState) => ProgressState): ProgressState {
  const current = loadProgress();
  const next = mutator(current);
  saveProgress(next);
  return next;
}

export function recordAttempt(questionId: string, correct: boolean, now: Date = new Date()): ProgressState {
  return updateProgress((progress) => {
    const previous: AttemptRecord | undefined = progress.attempts[questionId];
    const attempt: AttemptRecord = {
      attempts: (previous?.attempts ?? 0) + 1,
      correct: (previous?.correct ?? 0) + (correct ? 1 : 0),
      lastAt: now.toISOString(),
      lastCorrect: correct,
    };
    const key = toDateKey(now);
    return {
      ...progress,
      attempts: { ...progress.attempts, [questionId]: attempt },
      activity: {
        ...progress.activity,
        [key]: (progress.activity[key] ?? 0) + 1,
      },
    };
  });
}

export function recordLessonVisit(slug: string, now: Date = new Date()): ProgressState {
  return updateProgress((progress) => {
    const previous: LessonProgress = progress.lessons[slug] ?? {};
    return {
      ...progress,
      lessons: {
        ...progress.lessons,
        [slug]: { ...previous, lastVisitedAt: now.toISOString() },
      },
    };
  });
}

export function markLessonComplete(slug: string, now: Date = new Date()): ProgressState {
  return updateProgress((progress) => {
    const previous: LessonProgress = progress.lessons[slug] ?? {};
    const key = toDateKey(now);
    return {
      ...progress,
      lessons: {
        ...progress.lessons,
        [slug]: {
          ...previous,
          lastVisitedAt: previous.lastVisitedAt ?? now.toISOString(),
          completedAt: now.toISOString(),
        },
      },
      activity: {
        ...progress.activity,
        [key]: (progress.activity[key] ?? 0) + 1,
      },
    };
  });
}

export function saveDiagnostic(result: DiagnosticResult): ProgressState {
  return updateProgress((progress) => ({ ...progress, diagnostic: result }));
}

/** 模考记录最多保留的条数：覆盖 200 套试卷的完成状态并容纳常用重做记录。 */
export const MAX_MOCK_ATTEMPTS = 500;

/** 模考记录按 attemptId upsert；没有 attemptId 时直接新增。最多保留 MAX_MOCK_ATTEMPTS 条。 */
export function recordMockAttempt(attempt: MockAttemptRecord): ProgressState {
  return updateProgress((progress) => {
    const exists = attempt.attemptId && progress.mockAttempts.some((item) => item.attemptId === attempt.attemptId);
    const rest = exists
      ? progress.mockAttempts.filter((item) => item.attemptId !== attempt.attemptId)
      : progress.mockAttempts;
    return {
      ...progress,
      mockAttempts: [attempt, ...rest].slice(0, MAX_MOCK_ATTEMPTS),
    };
  });
}

export function createDefaultMistakes(): MistakeState {
  return { version: 1, items: {} };
}

export function loadMistakes(): MistakeState {
  const raw = readJson<Partial<MistakeState>>(STORAGE_KEYS.mistakes, {});
  return {
    ...createDefaultMistakes(),
    ...raw,
    version: 1,
    items: isPlainRecord(raw.items) ? raw.items : {},
  };
}

export function saveMistakes(state: MistakeState): boolean {
  return writeJson(STORAGE_KEYS.mistakes, state);
}

/**
 * 归档错题：新错题 1 天后首次复习；已有错题重新回到第 1 关，并累计 lapse。
 * 未传错因时默认「待归因」。
 */
export function addMistake(
  questionId: string,
  moduleId: ModuleId,
  errorType: string = DEFAULT_ERROR_TYPE,
  now: Date = new Date(),
): MistakeState {
  const state = loadMistakes();
  const previous = state.items[questionId];
  const nextRecord: MistakeRecord = previous
    ? {
        ...createMistake(questionId, moduleId, errorType || previous.errorType, now),
        createdAt: previous.createdAt,
        lapses: previous.lapses + 1,
      }
    : createMistake(questionId, moduleId, errorType, now);
  const next = {
    ...state,
    items: { ...state.items, [questionId]: nextRecord },
  };
  saveMistakes(next);
  return next;
}

export function reviewMistake(questionId: string, grade: ReviewGrade, now: Date = new Date()): MistakeState {
  const state = loadMistakes();
  const record = state.items[questionId];
  if (!record) return state;
  const nextRecord = scheduleReview(record, grade, now);
  const next = { ...state, items: { ...state.items, [questionId]: nextRecord } };
  saveMistakes(next);
  return next;
}

export function setMistakeErrorType(questionId: string, errorType: string, now: Date = new Date()): MistakeState {
  const state = loadMistakes();
  const record = state.items[questionId];
  if (!record) return state;
  const next = {
    ...state,
    items: {
      ...state.items,
      [questionId]: { ...record, errorType, updatedAt: now.toISOString() },
    },
  };
  saveMistakes(next);
  return next;
}

export function removeMistake(questionId: string): MistakeState {
  const state = loadMistakes();
  const items = { ...state.items };
  delete items[questionId];
  const next = { ...state, items };
  saveMistakes(next);
  return next;
}

export function loadMockSession(): MockSession | null {
  const value = readJson<MockSession | null>(STORAGE_KEYS.mockSession, null);
  if (
    !value ||
    value.version !== 1 ||
    !isPlainRecord(value.answers) ||
    typeof value.paperId !== 'string' ||
    !value.paperId
  ) {
    return null;
  }
  if (!isPlainRecord(value.selfScores)) value.selfScores = {};
  return value;
}

export function saveMockSession(session: MockSession): boolean {
  return writeJson(STORAGE_KEYS.mockSession, session);
}

export function clearMockSession(): void {
  if (!hasBrowserStorage()) return;
  try {
    window.localStorage.removeItem(STORAGE_KEYS.mockSession);
    emitDataChanged(STORAGE_KEYS.mockSession);
  } catch {
    // Ignore storage failures.
  }
}

export function createBackup(now: Date = new Date()): BackupData {
  return {
    format: 'gaokao-physics-baodian-backup',
    version: 1,
    exportedAt: now.toISOString(),
    settings: loadSettings(),
    progress: loadProgress(),
    mistakes: loadMistakes(),
    mockSession: loadMockSession(),
  };
}

export function isBackupData(value: unknown): value is BackupData {
  if (!value || typeof value !== 'object') return false;
  const data = value as Partial<BackupData>;
  const settings = data.settings as Partial<AppSettings> | undefined;
  const progress = data.progress as Partial<ProgressState> | undefined;
  const mistakes = data.mistakes as Partial<MistakeState> | undefined;
  return (
    data.format === 'gaokao-physics-baodian-backup' &&
    data.version === 1 &&
    Boolean(settings) &&
    settings?.version === 1 &&
    Boolean(progress) &&
    progress?.version === 1 &&
    typeof progress?.attempts === 'object' &&
    progress?.attempts !== null &&
    typeof progress?.lessons === 'object' &&
    progress?.lessons !== null &&
    Array.isArray(progress?.mockAttempts) &&
    Boolean(mistakes) &&
    mistakes?.version === 1 &&
    typeof mistakes?.items === 'object' &&
    mistakes?.items !== null
  );
}

export function restoreBackup(backup: BackupData): {
  settings: boolean;
  progress: boolean;
  mistakes: boolean;
  mockSession: boolean;
} {
  const result = {
    settings: writeJson(STORAGE_KEYS.settings, backup.settings),
    progress: writeJson(STORAGE_KEYS.progress, backup.progress),
    mistakes: writeJson(STORAGE_KEYS.mistakes, backup.mistakes),
    mockSession:
      backup.mockSession === null
        ? (clearMockSession(), true)
        : writeJson(STORAGE_KEYS.mockSession, backup.mockSession),
  };
  emitDataChanged();
  return result;
}

export function resetAllData(): void {
  if (!hasBrowserStorage()) return;
  try {
    Object.values(STORAGE_KEYS).forEach((key) => window.localStorage.removeItem(key));
    emitDataChanged();
  } catch {
    // Ignore storage failures.
  }
}

export function dataBytes(): number {
  if (!hasBrowserStorage()) return 0;
  try {
    return Object.values(STORAGE_KEYS).reduce((total, key) => {
      const value = window.localStorage.getItem(key);
      return total + (value ? new Blob([value]).size : 0);
    }, 0);
  } catch {
    return 0;
  }
}
