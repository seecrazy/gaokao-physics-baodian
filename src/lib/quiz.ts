import type { GradableQuestion } from '../data/types';
import type { QuestionResponse } from './types';

/**
 * 归一化填空答案：NFKC、去空白、统一符号，并容忍常见单位后缀。
 * 这样“10”“10 m”“$10\,\mathrm{m}$”都能匹配到可接受答案。
 */
export function normalizeAnswer(value: string): string {
  let text = (value ?? '')
    .normalize('NFKC')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, '')
    .replace(/\$/g, '')
    .replace(/[−–—]/g, '-')
    .replace(/[×·]/g, '*')
    .replace(/÷/g, '/')
    .replace(/根号/g, '√')
    .replace(/\\?sqrt\s*\{([^{}]*)\}/g, '√$1')
    .replace(/\\?sqrt/g, '√')
    .replace(/\\?frac\{([^{}]+)\}\{([^{}]+)\}/g, '$1/$2')
    .replace(/\\(?:mathrm|text|mathbf)\{([^{}]*)\}/g, '$1')
    .replace(/\\[,;!]/g, '')
    .replace(/\\left|\\right/g, '')
    .replace(/\\pi/g, 'π')
    .replace(/pi/g, 'π')
    .replace(/[。；;]$/g, '')
    .replace(/[，]/g, ',')
    .replace(/[（]/g, '(')
    .replace(/[）]/g, ')')
    .replace(/°/g, '');

  // Remove a trailing unit only when something numeric remains before it.
  const unitPattern =
    /(?:m\/s\^?2|m\/s²|m\/s|rad\/s|rad|hz|kg|ω|Ω|v|a|n|j|w|m|s|倍|次|度)$/;
  const stripped = text.replace(unitPattern, '');
  if (stripped && stripped !== text && /[0-9√π]/.test(stripped)) {
    text = stripped;
  }
  return text;
}

export function isFillCorrect(question: GradableQuestion, value: string): boolean {
  if (question.type !== 'fill') return false;
  const normalized = normalizeAnswer(value);
  if (!normalized) return false;
  const accepted = new Set(
    [question.answer, ...(question.acceptableAnswers ?? [])].map((item) => normalizeAnswer(item)),
  );
  return accepted.has(normalized);
}

export type ObjectiveStatus = 'correct' | 'partial' | 'incorrect';

export interface QuestionGrade {
  status: ObjectiveStatus | 'pending';
  awarded: number;
  max: number;
}

function correctSet(question: GradableQuestion): Set<number> {
  return new Set(question.correctIndices ?? []);
}

export function isSingleCorrect(question: GradableQuestion, selected: number[] | undefined): boolean {
  if (question.type !== 'single') return false;
  const expected = question.correctIndices ?? [];
  if (!selected || selected.length !== 1 || expected.length !== 1) return false;
  return selected[0] === expected[0];
}

export type MultiResult = 'correct' | 'partial' | 'incorrect';

/**
 * 多选判分：全对满分；少选且无错选得一半分；有错选或未选得 0 分。
 */
export function gradeMulti(question: GradableQuestion, selected: number[] | undefined): MultiResult {
  const chosen = new Set(selected ?? []);
  if (chosen.size === 0) return 'incorrect';
  const expected = correctSet(question);
  for (const index of chosen) {
    if (!expected.has(index)) return 'incorrect';
  }
  if (chosen.size === expected.size) return 'correct';
  return 'partial';
}

export function gradeObjective(
  question: GradableQuestion,
  response: QuestionResponse | undefined,
): QuestionGrade {
  const max = question.score;
  if (question.type === 'single') {
    const ok = isSingleCorrect(question, response?.selected);
    return { status: ok ? 'correct' : 'incorrect', awarded: ok ? max : 0, max };
  }
  if (question.type === 'multi') {
    const result = gradeMulti(question, response?.selected);
    if (result === 'correct') return { status: 'correct', awarded: max, max };
    if (result === 'partial') return { status: 'partial', awarded: max / 2, max };
    return { status: 'incorrect', awarded: 0, max };
  }
  if (question.type === 'fill') {
    const ok = isFillCorrect(question, response?.text ?? '');
    return { status: ok ? 'correct' : 'incorrect', awarded: ok ? max : 0, max };
  }
  return { status: 'pending', awarded: 0, max };
}

/** 通用判分入口：客观题直接给出结果，解答题返回 pending 由自评决定。 */
export function autoGrade(question: GradableQuestion, response: QuestionResponse | undefined): boolean | null {
  const grade = gradeObjective(question, response);
  if (grade.status === 'pending') return null;
  return grade.status === 'correct';
}

export function formatChoiceLetter(index: number): string {
  return String.fromCharCode(65 + index);
}

export function formatChoiceAnswer(selected: number[] | undefined): string {
  if (!selected || selected.length === 0) return '未作答';
  return [...selected]
    .sort((a, b) => a - b)
    .map((index) => formatChoiceLetter(index))
    .join('');
}

export function correctAnswerLabel(question: GradableQuestion): string {
  if (question.type === 'single' || question.type === 'multi') {
    return formatChoiceAnswer(question.correctIndices);
  }
  return question.answer;
}

export function responseText(
  question: GradableQuestion & { options?: string[] },
  response: QuestionResponse | undefined,
): string {
  if (!response) return '未作答';
  if (question.type === 'single' || question.type === 'multi') {
    if (!response.selected || response.selected.length === 0) return '未作答';
    return formatChoiceAnswer(response.selected);
  }
  return response.text?.trim() || '未作答';
}
