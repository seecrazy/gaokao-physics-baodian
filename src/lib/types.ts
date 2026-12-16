import type { ModuleId } from '../data/modules';
import type { QuestionTier } from '../data/types';

export type LearningGoal = 'foundation' | 'steady' | 'full';

export interface AppSettings {
  version: 1;
  goal: LearningGoal;
  updatedAt: string;
}

export interface AttemptRecord {
  attempts: number;
  correct: number;
  lastAt: string;
  lastCorrect: boolean;
}

export interface LessonProgress {
  completedAt?: string;
  lastVisitedAt?: string;
}

export type PlanTaskType = 'lesson' | 'practice' | 'review' | 'formula' | 'mock' | 'diagnose';

export interface PlanDay {
  day: number;
  title: string;
  description: string;
  minutes: number;
  /** 站内路径（不带 base），由界面用 withBase 拼接 */
  href: string;
  linkLabel: string;
  taskType: PlanTaskType;
  moduleId?: ModuleId;
  lessonSlug?: string;
}

export interface DiagnosticModuleResult {
  moduleId: ModuleId;
  correct: number;
  total: number;
}

export type DiagnosticTier = Extract<QuestionTier, 'basic' | 'medium'>;

export interface DiagnosticResult {
  completedAt: string;
  correct: number;
  total: number;
  percent: number;
  byTier: Record<DiagnosticTier, { correct: number; total: number }>;
  byModule: DiagnosticModuleResult[];
  wrongIds: string[];
  plan: PlanDay[];
}

export interface MockAttemptRecord {
  attemptId?: string;
  paperId: string;
  paperTitle: string;
  startedAt: string;
  completedAt: string;
  durationSeconds: number;
  score: number;
  maxScore: number;
  percent: number;
  byModule: Array<{ moduleId: ModuleId; score: number; maxScore: number }>;
  wrongIds: string[];
}

export interface ProgressState {
  version: 1;
  attempts: Record<string, AttemptRecord>;
  lessons: Record<string, LessonProgress>;
  activity: Record<string, number>;
  diagnostic?: DiagnosticResult;
  mockAttempts: MockAttemptRecord[];
}

export type ReviewGrade = 'again' | 'hard' | 'good';

export interface MistakeRecord {
  questionId: string;
  moduleId: ModuleId;
  errorType: string;
  stage: number;
  lapses: number;
  createdAt: string;
  updatedAt: string;
  nextReviewAt: string;
  reviewCount: number;
}

export interface MistakeState {
  version: 1;
  items: Record<string, MistakeRecord>;
}

export type QuestionResponse = {
  /** 选择题选中的选项下标（单选长度为 1，多选可多选） */
  selected?: number[];
  text?: string;
};

export type MockResponses = Record<string, QuestionResponse>;
export type SelfScores = Record<string, number>;

export interface MockSession {
  version: 1;
  attemptId?: string;
  paperId: string;
  startedAt: string;
  endsAt: string;
  answers: MockResponses;
  selfScores: SelfScores;
  /** 解答题自评时勾选的评分点下标，用于刷新后恢复勾选状态 */
  selfChecks?: Record<string, number[]>;
  submitted: boolean;
  submittedAt?: string;
  attemptSaved?: boolean;
}

export interface BackupData {
  format: 'gaokao-physics-baodian-backup';
  version: 1;
  exportedAt: string;
  settings: AppSettings;
  progress: ProgressState;
  mistakes: MistakeState;
  mockSession: MockSession | null;
}
