import type { ModuleId } from './modules';

export type QuestionType = 'single' | 'multi' | 'fill' | 'solve';
export type QuestionTier = 'basic' | 'medium' | 'hard';

export interface ScoringPoint {
  text: string;
  score: number;
}

export interface Question {
  id: string;
  moduleId: ModuleId;
  lessonId: string;
  tier: QuestionTier;
  type: QuestionType;
  difficulty: 1 | 2 | 3 | 4 | 5;
  stem: string;
  options?: string[];
  /** 客观选择题的正确选项下标（从 0 开始）；单选的数组长度为 1。 */
  correctIndices?: number[];
  /** 用于展示的参考答案。 */
  answer: string;
  acceptableAnswers?: string[];
  /** 本题默认分值；仿真卷可以覆盖为试卷分值。 */
  score: number;
  estimatedSeconds: number;
  hint: string;
  solution: string;
  commonMistake: string;
  /** 解答题评分点，分值之和必须等于 score。 */
  scoringPoints?: ScoringPoint[];
  source: '原创精编';
}

export interface ScoringPointView extends ScoringPoint {
  textHtml: string;
}

export interface QuestionView
  extends Omit<
    Question,
    'options' | 'stem' | 'solution' | 'hint' | 'commonMistake' | 'scoringPoints'
  > {
  stemHtml: string;
  solutionHtml: string;
  answerHtml: string;
  hintHtml: string;
  commonMistakeHtml: string;
  optionsHtml?: string[];
  scoringPointsHtml?: ScoringPointView[];
}

export type GradableQuestion = Pick<
  Question,
  'id' | 'type' | 'correctIndices' | 'answer' | 'acceptableAnswers' | 'score'
>;

export interface PaperSection {
  id: string;
  title: string;
  instruction: string;
  questionIds: string[];
  pointsByQuestion: Record<string, number>;
}

export interface Paper {
  id: string;
  title: string;
  subtitle: string;
  durationMinutes: number;
  totalScore: number;
  intro: string;
  sections: PaperSection[];
}

export interface FormulaItem {
  id: string;
  moduleId: ModuleId;
  title: string;
  /** LaTeX 公式，不带两侧的 $$，渲染时以展示模式输出 */
  formula: string;
  plain: string;
  condition: string;
  caution: string;
}

export interface FormulaView extends Omit<FormulaItem, 'formula'> {
  formulaHtml: string;
}
