import type { ModuleId } from '../../modules';
import type { Question, QuestionTier, ScoringPoint } from '../../types';

export type Vars = Record<string, number>;

export interface NumericSpec {
  lessonId: string;
  stem: (v: Vars) => string;
  vars: (i: number) => Vars;
  value: (v: Vars) => number;
  unit?: string;
  distractors?: (v: Vars, value: number) => number[];
  solution: (v: Vars, value: number) => string;
  hint: string;
  mistake: string;
  estimatedSeconds?: number;
}

export interface MultiSpec {
  lessonId: string;
  stem: (v: Vars) => string;
  vars: (i: number) => Vars;
  statements: (v: Vars) => Array<{ text: string; correct: boolean }>;
  solution: (v: Vars) => string;
  hint: string;
  mistake: string;
  estimatedSeconds?: number;
}

export interface SolveStep {
  ask: string | ((v: Vars) => string);
  value: (v: Vars) => number;
  unit?: string;
  solution: (v: Vars, value: number) => string;
}

export interface SolveSpec {
  lessonId: string;
  stem: (v: Vars) => string;
  vars: (i: number) => Vars;
  steps: SolveStep[];
  hint: string;
  mistake: string;
  estimatedSeconds?: number;
}

export interface GenerateConfig {
  moduleId: ModuleId;
  startId: number;
  numericSpecs: NumericSpec[];
  multiSpecs: MultiSpec[];
  solveSpecs: SolveSpec[];
  solveCounts: number[];
  solveScores: number[];
  singleTiers: QuestionTier[];
  fillTiers: QuestionTier[];
  multiTiers: QuestionTier[];
  solveTiers: QuestionTier[];
}

export function fmt(value: number): string {
  if (!Number.isFinite(value)) return '0';
  const abs = Math.abs(value);
  if (abs !== 0 && abs < 0.01) {
    const [mantissa, exponent] = value.toExponential(2).split('e');
    return `${Number(mantissa)} \\times 10^{${Number(exponent)}}`;
  }
  const rounded = Number(value.toFixed(2));
  return String(rounded);
}

function unitSuffix(unit?: string): string {
  if (!unit) return '';
  return unit.startsWith('\\') ? `\\,${unit}` : `\\,\\mathrm{${unit}}`;
}

function mathAnswer(value: number, unit?: string): string {
  return `$${fmt(value)}${unitSuffix(unit)}$`;
}

function latexScientific(value: number): string {
  const abs = Math.abs(value);
  if (abs === 0) return '0';
  let exponent = Math.floor(Math.log10(abs));
  let mantissa = Number((abs / 10 ** exponent).toPrecision(3));
  if (mantissa >= 10) {
    mantissa = 1;
    exponent += 1;
  }
  return `${value < 0 ? '-' : ''}${mantissa} \\times 10^{${exponent}}`;
}

function cleanDecimalToken(token: string): string {
  const value = Number(token);
  if (!Number.isFinite(value)) return token;
  const cleaned = Math.abs(value) >= 1 ? Number(value.toFixed(2)) : Number(value.toPrecision(3));
  if (cleaned === 0) return '0';
  if (Math.abs(cleaned) < 0.01) return latexScientific(cleaned);
  const text = String(cleaned);
  return /e/i.test(text) ? latexScientific(cleaned) : text;
}

/** 清理模板插值产生的浮点噪声（如 0.15000000000000002）与 JS 科学计数法（如 5e-7）。 */
export function sanitizeText(text: string): string {
  if (!text) return text;
  return text
    .replace(/-?\d+(?:\.\d+)?e[+-]?\d+/gi, (match) => {
      const value = Number(match);
      return Number.isFinite(value) ? latexScientific(value) : match;
    })
    .replace(/-?\d+\.\d{3,}/g, (match) => cleanDecimalToken(match));
}

function sanitizeQuestion(question: Question): Question {
  return {
    ...question,
    stem: sanitizeText(question.stem),
    options: question.options?.map((option) => sanitizeText(option)),
    answer: sanitizeText(question.answer),
    hint: sanitizeText(question.hint),
    solution: sanitizeText(question.solution),
    commonMistake: sanitizeText(question.commonMistake),
    scoringPoints: question.scoringPoints?.map((point) => ({
      ...point,
      text: sanitizeText(point.text),
    })),
  };
}

function uniqueNumericTexts(value: number, candidates: number[]): string[] {
  const texts = [value, ...candidates].map((item) => fmt(item));
  let bump = 1;
  while (new Set(texts).size < texts.length) {
    const seen = new Set<string>();
    let duplicate = -1;
    for (let index = 0; index < texts.length; index += 1) {
      if (seen.has(texts[index])) {
        duplicate = index;
        break;
      }
      seen.add(texts[index]);
    }
    texts[duplicate] = fmt(value + bump);
    bump += 1;
  }
  return texts;
}

export function tierPlan(basic: number, medium: number, hard: number): QuestionTier[] {
  return [
    ...Array.from({ length: basic }, () => 'basic' as const),
    ...Array.from({ length: medium }, () => 'medium' as const),
    ...Array.from({ length: hard }, () => 'hard' as const),
  ];
}

export const STANDARD_SINGLE_TIERS = tierPlan(24, 24, 15);
export const STANDARD_FILL_TIERS = tierPlan(12, 10, 6);
export const STANDARD_MULTI_TIERS = tierPlan(8, 12, 8);
export const STANDARD_SOLVE_TIERS = tierPlan(10, 12, 21);
export const EXPERIMENT_SOLVE_TIERS = tierPlan(10, 16, 21);

function difficultyFor(tier: QuestionTier, index: number): 1 | 2 | 3 | 4 | 5 {
  if (tier === 'basic') return index % 2 === 0 ? 1 : 2;
  if (tier === 'medium') return index % 2 === 0 ? 2 : 3;
  return index % 2 === 0 ? 4 : 5;
}

function scalePoints(items: Array<{ text: string; weight: number }>, total: number): ScoringPoint[] {
  const sum = items.reduce((acc, item) => acc + item.weight, 0);
  const raw = items.map((item) => (item.weight * total) / sum);
  const scores = raw.map((value) => Math.max(1, Math.floor(value)));
  let remainder = total - scores.reduce((acc, value) => acc + value, 0);
  const order = raw
    .map((value, index) => ({ index, fraction: value - Math.floor(value) }))
    .sort((a, b) => b.fraction - a.fraction);
  let cursor = 0;
  while (remainder > 0) {
    scores[order[cursor % order.length].index] += 1;
    remainder -= 1;
    cursor += 1;
  }
  while (remainder < 0) {
    const index = scores.findIndex((value) => value > 1);
    if (index < 0) break;
    scores[index] -= 1;
    remainder += 1;
  }
  return items.map((item, index) => ({ text: item.text, score: scores[index] }));
}

function buildSingle(
  spec: NumericSpec,
  variant: number,
  id: string,
  moduleId: ModuleId,
  tier: QuestionTier,
  difficulty: 1 | 2 | 3 | 4 | 5,
): Question {
  const v = spec.vars(variant);
  const value = spec.value(v);
  const candidates = spec.distractors
    ? spec.distractors(v, value)
    : [value * 0.5, value * 1.5, value + 10];
  const texts = uniqueNumericTexts(value, candidates);
  const correctIndex = variant % 4;
  const others = texts.filter((_, index) => index !== 0);
  const ordered = others.slice();
  ordered.splice(correctIndex, 0, texts[0]);
  const letter = String.fromCharCode(65 + correctIndex);
  return {
    id,
    moduleId,
    lessonId: spec.lessonId,
    tier,
    type: 'single',
    difficulty,
    stem: spec.stem(v),
    options: ordered.map((text) => (spec.unit ? `$${text}${unitSuffix(spec.unit)}$` : `$${text}$`)),
    correctIndices: [correctIndex],
    answer: `${letter}（${mathAnswer(value, spec.unit)}）`,
    score: 4,
    estimatedSeconds: spec.estimatedSeconds ?? 60,
    hint: spec.hint,
    solution: `${spec.solution(v, value)}\n\n因此正确选项为 ${letter}。`,
    commonMistake: spec.mistake,
    source: '原创精编',
  };
}

function buildFill(
  spec: NumericSpec,
  variant: number,
  id: string,
  moduleId: ModuleId,
  tier: QuestionTier,
  difficulty: 1 | 2 | 3 | 4 | 5,
): Question {
  const v = spec.vars(variant);
  const value = spec.value(v);
  return {
    id,
    moduleId,
    lessonId: spec.lessonId,
    tier,
    type: 'fill',
    difficulty,
    stem: spec.stem(v),
    answer: mathAnswer(value, spec.unit),
    acceptableAnswers: [fmt(value), `${fmt(value)}${spec.unit ?? ''}`],
    score: 4,
    estimatedSeconds: spec.estimatedSeconds ?? 70,
    hint: spec.hint,
    solution: spec.solution(v, value),
    commonMistake: spec.mistake,
    source: '原创精编',
  };
}

function buildMulti(
  spec: MultiSpec,
  variant: number,
  id: string,
  moduleId: ModuleId,
  tier: QuestionTier,
  difficulty: 1 | 2 | 3 | 4 | 5,
): Question {
  const v = spec.vars(variant);
  const statements = spec.statements(v);
  if (statements.length !== 4) {
    throw new Error(`${id} 的多选题必须恰好有 4 个选项`);
  }
  const correctIndices = statements
    .map((statement, index) => (statement.correct ? index : -1))
    .filter((index) => index >= 0);
  if (correctIndices.length < 2 || correctIndices.length > 3) {
    throw new Error(`${id} 的多选题必须有 2–3 个正确选项`);
  }
  const letters = correctIndices.map((index) => String.fromCharCode(65 + index)).join('');
  return {
    id,
    moduleId,
    lessonId: spec.lessonId,
    tier,
    type: 'multi',
    difficulty,
    stem: spec.stem(v),
    options: statements.map((statement) => statement.text),
    correctIndices,
    answer: letters,
    score: 6,
    estimatedSeconds: spec.estimatedSeconds ?? 110,
    hint: spec.hint,
    solution: spec.solution(v),
    commonMistake: spec.mistake,
    source: '原创精编',
  };
}

function buildSolve(
  spec: SolveSpec,
  variant: number,
  id: string,
  moduleId: ModuleId,
  tier: QuestionTier,
  difficulty: 1 | 2 | 3 | 4 | 5,
  score: number,
): Question {
  const v = spec.vars(variant);
  const values = spec.steps.map((step) => step.value(v));
  const answer = spec.steps
    .map((step, index) => `（${index + 1}）${mathAnswer(values[index], step.unit)}`)
    .join('；');
  const solution = spec.steps
    .map((step, index) => `（${index + 1}）${step.solution(v, values[index])}`)
    .join('\n\n');
  const points = scalePoints(
    [
      ...spec.steps.map((step, index) => ({
        text: `${typeof step.ask === 'function' ? step.ask(v) : step.ask}，得到 ${mathAnswer(values[index], step.unit)}`,
        weight: 2,
      })),
      { text: '单位、方向与结果合理性检验正确', weight: 1 },
    ],
    score,
  );
  return {
    id,
    moduleId,
    lessonId: spec.lessonId,
    tier,
    type: 'solve',
    difficulty,
    stem: `${spec.stem(v)}\n\n${spec.steps
      .map((step, index) => `（${index + 1}）${typeof step.ask === 'function' ? step.ask(v) : step.ask}；`)
      .join('\n\n')}`,
    answer,
    score,
    estimatedSeconds: spec.estimatedSeconds ?? 300,
    hint: spec.hint,
    solution,
    commonMistake: spec.mistake,
    scoringPoints: points,
    source: '原创精编',
  };
}

export function generateModuleQuestions(config: GenerateConfig): Question[] {
  if (config.numericSpecs.length !== 3) throw new Error('每个模块需要 3 个数值题模板');
  if (config.multiSpecs.length !== 2) throw new Error('每个模块需要 2 个多选题模板');
  if (config.solveSpecs.length !== 4) throw new Error('每个模块需要 4 个解答题模板');
  if (config.singleTiers.length !== 63) throw new Error('单选难度计划长度应为 63');
  if (config.fillTiers.length !== 28) throw new Error('填空难度计划长度应为 28');
  if (config.multiTiers.length !== 28) throw new Error('多选难度计划长度应为 28');
  const solveTotal = config.solveCounts.reduce((acc, value) => acc + value, 0);
  if (config.solveTiers.length !== solveTotal) throw new Error('解答题难度计划长度不匹配');
  if (config.solveScores.length !== solveTotal) throw new Error('解答题分值计划长度不匹配');

  const moduleIndex = Number(config.moduleId === 'mechanics' ? 1 : config.moduleId === 'curvilinear' ? 2 : config.moduleId === 'energy-momentum' ? 3 : config.moduleId === 'electricity' ? 4 : config.moduleId === 'magnetism' ? 5 : config.moduleId === 'waves-optics' ? 6 : config.moduleId === 'thermal-modern' ? 7 : 8);
  const prefix = `m${moduleIndex}-`;
  let cursor = config.startId;
  const nextId = (): string => `${prefix}${String(cursor++).padStart(2, '0')}`;
  const questions: Question[] = [];

  let tierCursor = 0;
  for (let specIndex = 0; specIndex < 3; specIndex += 1) {
    for (let variant = 0; variant < 21; variant += 1) {
      const tier = config.singleTiers[tierCursor];
      questions.push(
        buildSingle(
          config.numericSpecs[specIndex],
          variant,
          nextId(),
          config.moduleId,
          tier,
          difficultyFor(tier, tierCursor),
        ),
      );
      tierCursor += 1;
    }
  }

  tierCursor = 0;
  for (let specIndex = 0; specIndex < 2; specIndex += 1) {
    for (let variant = 0; variant < 14; variant += 1) {
      const tier = config.fillTiers[tierCursor];
      questions.push(
        buildFill(
          config.numericSpecs[specIndex],
          21 + variant,
          nextId(),
          config.moduleId,
          tier,
          difficultyFor(tier, tierCursor),
        ),
      );
      tierCursor += 1;
    }
  }

  tierCursor = 0;
  for (let specIndex = 0; specIndex < 2; specIndex += 1) {
    for (let variant = 0; variant < 14; variant += 1) {
      const tier = config.multiTiers[tierCursor];
      questions.push(
        buildMulti(
          config.multiSpecs[specIndex],
          variant,
          nextId(),
          config.moduleId,
          tier,
          difficultyFor(tier, tierCursor),
        ),
      );
      tierCursor += 1;
    }
  }

  tierCursor = 0;
  let scoreCursor = 0;
  for (let specIndex = 0; specIndex < 4; specIndex += 1) {
    for (let variant = 0; variant < config.solveCounts[specIndex]; variant += 1) {
      const tier = config.solveTiers[tierCursor];
      questions.push(
        buildSolve(
          config.solveSpecs[specIndex],
          variant,
          nextId(),
          config.moduleId,
          tier,
          difficultyFor(tier, tierCursor),
          config.solveScores[scoreCursor],
        ),
      );
      tierCursor += 1;
      scoreCursor += 1;
    }
  }

  return questions.map(sanitizeQuestion);
}
