import type { Paper } from './types';

/**
 * 原创精编仿真卷（一）：参照新高考物理 100 分制 15 题结构编写。
 * 7 单选 × 4 + 3 多选 × 6 + 2 实验 × 8 + 3 计算（10 + 12 + 16）= 100 分。
 */
export const MOCK_PAPER: Paper = {
  id: 'full-score-physics-01',
  title: '高考物理满分仿真卷（一）',
  subtitle: '100 分 · 75 分钟 · 原创精编',
  durationMinutes: 75,
  totalScore: 100,
  intro:
    '本卷参照新高考物理 100 分制结构编写：7 道单选、3 道多选、2 道实验、3 道计算，共 15 题。多选题全部选对得 6 分，选对但不全得 3 分，有错选得 0 分；实验题与计算题在交卷后按评分点自评。请按真实考试节奏作答：先易后难，卡题超过 3 分钟先跳过；考试中可随时回看修改，答案会自动保存在本机。',
  sections: [
    {
      id: 'single',
      title: '一、单项选择题',
      instruction: '本题共 7 小题，每小题 4 分，共 28 分。在每小题给出的四个选项中，只有一项符合题目要求。',
      questionIds: ['m1-06', 'm2-01', 'm3-06', 'm4-05', 'm5-06', 'm6-05', 'm7-05'],
      pointsByQuestion: {
        'm1-06': 4,
        'm2-01': 4,
        'm3-06': 4,
        'm4-05': 4,
        'm5-06': 4,
        'm6-05': 4,
        'm7-05': 4,
      },
    },
    {
      id: 'multi',
      title: '二、多项选择题',
      instruction:
        '本题共 3 小题，每小题 6 分，共 18 分。每小题有多个选项符合题目要求。全部选对得 6 分，选对但不全得 3 分，有选错或不答得 0 分。',
      questionIds: ['m1-03', 'm4-03', 'm6-03'],
      pointsByQuestion: {
        'm1-03': 6,
        'm4-03': 6,
        'm6-03': 6,
      },
    },
    {
      id: 'experiment',
      title: '三、实验题',
      instruction: '本题共 2 小题，每小题 8 分，共 16 分。请写出必要的文字说明、公式和结果；交卷后按评分点自评。',
      questionIds: ['m8-04', 'm8-08'],
      pointsByQuestion: {
        'm8-04': 8,
        'm8-08': 8,
      },
    },
    {
      id: 'calculation',
      title: '四、计算题',
      instruction:
        '本题共 3 小题，共 38 分（10 分 + 12 分 + 16 分）。请写出必要的文字说明、原始方程和重要演算步骤，只写最后答案不得分；交卷后按评分点自评。',
      questionIds: ['m3-08', 'm4-08', 'm5-08'],
      pointsByQuestion: {
        'm3-08': 10,
        'm4-08': 12,
        'm5-08': 16,
      },
    },
  ],
};

export const PAPERS: Paper[] = [MOCK_PAPER];

export function paperQuestionIds(paper: Paper): string[] {
  return paper.sections.flatMap((section) => section.questionIds);
}

export function paperPoints(paper: Paper, questionId: string): number {
  for (const section of paper.sections) {
    const index = section.questionIds.indexOf(questionId);
    if (index !== -1) return section.pointsByQuestion[questionId] ?? 0;
  }
  return 0;
}

export function computedPaperTotal(paper: Paper): number {
  return paper.sections.reduce(
    (total, section) =>
      total +
      section.questionIds.reduce(
        (sectionTotal, questionId) => sectionTotal + (section.pointsByQuestion[questionId] ?? 0),
        0,
      ),
    0,
  );
}
