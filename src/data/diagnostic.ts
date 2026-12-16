/**
 * 满分诊断：从精编题库中抽取 16 道客观题，每个模块 2 题（基础 1 题 + 中档 1 题）。
 * 抽题顺序按模块排列，保证诊断过程覆盖八个模块。
 */
export const DIAGNOSTIC_QUESTION_IDS = [
  'm1-01',
  'm1-03',
  'm2-01',
  'm2-06',
  'm3-02',
  'm3-07',
  'm4-05',
  'm4-03',
  'm5-01',
  'm5-07',
  'm6-02',
  'm6-03',
  'm7-05',
  'm7-03',
  'm8-01',
  'm8-07',
] as const;

export const DIAGNOSTIC_META = {
  title: '满分诊断',
  shortTitle: '满分诊断',
  description:
    '覆盖八大模块与基础、中档两个层级，每个模块 2 道题。用 16 道题找出最该先补的三个漏洞，并生成 14 天修复计划。',
  durationMinutes: 20,
  questionCount: DIAGNOSTIC_QUESTION_IDS.length,
};
