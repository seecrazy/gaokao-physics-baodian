import type { ModuleId } from '../modules';
import type { Question, QuestionTier, QuestionType } from '../types';
import { mechanicsQuestions } from './mechanics';
import { mechanicsExtraQuestions } from './mechanics-extra';
import { curvilinearQuestions } from './curvilinear';
import { curvilinearExtraQuestions } from './curvilinear-extra';
import { energyQuestions } from './energy';
import { energyExtraQuestions } from './energy-extra';
import { electricityQuestions } from './electricity';
import { electricityExtraQuestions } from './electricity-extra';
import { magnetismQuestions } from './magnetism';
import { magnetismExtraQuestions } from './magnetism-extra';
import { wavesQuestions } from './waves';
import { wavesExtraQuestions } from './waves-extra';
import { thermalQuestions } from './thermal';
import { thermalExtraQuestions } from './thermal-extra';
import { experimentsQuestions } from './experiments';
import { experimentsExtraQuestions } from './experiments-extra';
import { mechanicsGeneratedQuestions } from './generated/mechanics-generated';
import { curvilinearGeneratedQuestions } from './generated/curvilinear-generated';
import { energyGeneratedQuestions } from './generated/energy-generated';
import { electricityGeneratedQuestions } from './generated/electricity-generated';
import { magnetismGeneratedQuestions } from './generated/magnetism-generated';
import { wavesGeneratedQuestions } from './generated/waves-generated';
import { thermalGeneratedQuestions } from './generated/thermal-generated';
import { experimentsGeneratedQuestions } from './generated/experiments-generated';

export const QUESTIONS: Question[] = [
  ...mechanicsQuestions,
  ...mechanicsExtraQuestions,
  ...mechanicsGeneratedQuestions,
  ...curvilinearQuestions,
  ...curvilinearExtraQuestions,
  ...curvilinearGeneratedQuestions,
  ...energyQuestions,
  ...energyExtraQuestions,
  ...energyGeneratedQuestions,
  ...electricityQuestions,
  ...electricityExtraQuestions,
  ...electricityGeneratedQuestions,
  ...magnetismQuestions,
  ...magnetismExtraQuestions,
  ...magnetismGeneratedQuestions,
  ...wavesQuestions,
  ...wavesExtraQuestions,
  ...wavesGeneratedQuestions,
  ...thermalQuestions,
  ...thermalExtraQuestions,
  ...thermalGeneratedQuestions,
  ...experimentsQuestions,
  ...experimentsExtraQuestions,
  ...experimentsGeneratedQuestions,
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
