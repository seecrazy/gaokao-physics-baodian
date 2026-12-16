import type { ModuleId } from '../modules';
import type { Question, QuestionTier, QuestionType } from '../types';
import { mechanicsQuestions } from './mechanics';
import { curvilinearQuestions } from './curvilinear';
import { energyQuestions } from './energy';
import { electricityQuestions } from './electricity';
import { magnetismQuestions } from './magnetism';
import { wavesQuestions } from './waves';
import { thermalQuestions } from './thermal';
import { experimentsQuestions } from './experiments';

export const QUESTIONS: Question[] = [
  ...mechanicsQuestions,
  ...curvilinearQuestions,
  ...energyQuestions,
  ...electricityQuestions,
  ...magnetismQuestions,
  ...wavesQuestions,
  ...thermalQuestions,
  ...experimentsQuestions,
];

export const QUESTION_MAP = new Map<string, Question>(QUESTIONS.map((question) => [question.id, question]));

export function getQuestion(id: string): Question {
  const question = QUESTION_MAP.get(id);
  if (!question) throw new Error(`未知题目：${id}`);
  return question;
}

export function getQuestions(ids: string[]): Question[] {
  return ids.map(getQuestion);
}

export function questionsByModule(moduleId: ModuleId): Question[] {
  return QUESTIONS.filter((question) => question.moduleId === moduleId);
}

export function questionsByLesson(lessonId: string): Question[] {
  return QUESTIONS.filter((question) => question.lessonId === lessonId);
}

export function questionsByType(type: QuestionType): Question[] {
  return QUESTIONS.filter((question) => question.type === type);
}

export function questionsByTier(tier: QuestionTier): Question[] {
  return QUESTIONS.filter((question) => question.tier === tier);
}
