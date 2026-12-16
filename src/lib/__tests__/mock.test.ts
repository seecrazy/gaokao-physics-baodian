import { describe, expect, it } from 'vitest';
import { MOCK_PAPER, paperPoints, paperQuestionIds } from '../../data/papers';
import { QUESTIONS, getQuestion } from '../../data/questions';
import type { Paper } from '../../data/types';
import {
  maxPaperScore,
  paperEntries,
  scoreMock,
  validatePaper,
} from '../mock';
import type { MockResponses, SelfScores } from '../types';

const entries = paperEntries(MOCK_PAPER);
const solveIds = entries
  .filter((entry) => getQuestion(entry.questionId).type === 'solve')
  .map((entry) => entry.questionId);

function allCorrectResponses(): MockResponses {
  const responses: MockResponses = {};
  for (const entry of entries) {
    const q = getQuestion(entry.questionId);
    if (q.type === 'single' || q.type === 'multi') {
      responses[q.id] = { selected: q.correctIndices };
    } else if (q.type === 'fill') {
      responses[q.id] = { text: q.answer };
    }
  }
  return responses;
}

function fullSelfScores(): SelfScores {
  const scores: SelfScores = {};
  for (const entry of entries) {
    if (getQuestion(entry.questionId).type === 'solve') scores[entry.questionId] = entry.points;
  }
  return scores;
}

describe('试卷结构', () => {
  it('15 题、4 个大题、满分 100 分', () => {
    expect(MOCK_PAPER.totalScore).toBe(100);
    expect(MOCK_PAPER.durationMinutes).toBe(75);
    expect(MOCK_PAPER.sections).toHaveLength(4);
    expect(maxPaperScore(MOCK_PAPER)).toBe(100);
    expect(entries).toHaveLength(15);
    expect(entries.map((entry) => entry.number)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    expect(paperQuestionIds(MOCK_PAPER)).toHaveLength(15);
    expect(new Set(paperQuestionIds(MOCK_PAPER)).size).toBe(15);
    expect(validatePaper(MOCK_PAPER, QUESTIONS)).toEqual([]);
  });

  it('大题题量与分值：7×4 + 3×6 + 2×8 + 10+12+16', () => {
    const [single, multi, experiment, calculation] = MOCK_PAPER.sections;
    expect(single.questionIds).toHaveLength(7);
    expect(multi.questionIds).toHaveLength(3);
    expect(experiment.questionIds).toHaveLength(2);
    expect(calculation.questionIds).toHaveLength(3);

    for (const id of single.questionIds) expect(paperPoints(MOCK_PAPER, id)).toBe(4);
    for (const id of multi.questionIds) expect(paperPoints(MOCK_PAPER, id)).toBe(6);
    for (const id of experiment.questionIds) expect(paperPoints(MOCK_PAPER, id)).toBe(8);
    expect(calculation.questionIds.map((id) => paperPoints(MOCK_PAPER, id))).toEqual([10, 12, 16]);
    expect(paperPoints(MOCK_PAPER, 'not-in-paper')).toBe(0);
    expect(paperEntries(MOCK_PAPER)[0]).toMatchObject({ number: 1, sectionId: 'single', points: 4 });
  });

  it('解答题恰好 5 题（实验 2 + 计算 3）', () => {
    expect(solveIds).toHaveLength(5);
    for (const entry of entries) {
      const q = getQuestion(entry.questionId);
      if (entry.sectionId === 'experiment' || entry.sectionId === 'calculation') {
        expect(q.type).toBe('solve');
      }
    }
  });

  it('validatePaper 能发现重复题、缺题、空大题与分值错误', () => {
    const broken: Paper = {
      id: 'broken',
      title: '问题卷',
      subtitle: '',
      durationMinutes: 10,
      totalScore: 99,
      intro: '',
      sections: [
        {
          id: 's1',
          title: '一',
          instruction: '',
          questionIds: ['m1-01', 'm1-01', 'missing-id'],
          pointsByQuestion: { 'm1-01': 4 },
        },
        {
          id: 's2',
          title: '二',
          instruction: '',
          questionIds: [],
          pointsByQuestion: {},
        },
        {
          id: 's3',
          title: '三',
          instruction: '',
          questionIds: ['m1-02'],
          pointsByQuestion: { 'm1-02': 0 },
        },
      ],
    };
    const errors = validatePaper(broken, QUESTIONS);
    expect(errors.some((message) => message.includes('重复题目'))).toBe(true);
    expect(errors.some((message) => message.includes('缺少题目 missing-id'))).toBe(true);
    expect(errors.some((message) => message.includes('空大题'))).toBe(true);
    expect(errors.some((message) => message.includes('m1-02 分值无效'))).toBe(true);
    expect(errors.some((message) => message.includes('试卷标注 99 分'))).toBe(true);
  });
});

describe('scoreMock 整卷判分', () => {
  it('全对 + 自评满分 = 100 分，客观 46 + 自评 54', () => {
    const result = scoreMock(MOCK_PAPER, QUESTIONS, allCorrectResponses(), fullSelfScores());
    expect(result.total).toBe(100);
    expect(result.maxScore).toBe(100);
    expect(result.autoScore).toBe(46);
    expect(result.selfScore).toBe(54);
    expect(result.percent).toBe(100);
    expect(result.pendingSolveIds).toEqual([]);
    expect(result.wrongIds).toEqual([]);
    expect(result.questionScores).toHaveLength(15);
    expect(result.questionScores.every((item) => item.pending === false && item.correct === true)).toBe(true);
    expect(result.byModule.reduce((sum, item) => sum + item.maxScore, 0)).toBe(100);
    expect(result.byModule.reduce((sum, item) => sum + item.score, 0)).toBe(100);
  });

  it('解答题未自评时标记 pending，不计入总分也不进错题', () => {
    const result = scoreMock(MOCK_PAPER, QUESTIONS, allCorrectResponses(), {});
    expect(result.autoScore).toBe(46);
    expect(result.selfScore).toBe(0);
    expect(result.total).toBe(46);
    expect(result.percent).toBe(46);
    expect(result.pendingSolveIds).toEqual(solveIds);
    expect(result.wrongIds).toEqual([]);
    const pending = result.questionScores.filter((item) => item.pending);
    expect(pending).toHaveLength(5);
    expect(pending.every((item) => item.awarded === 0 && item.auto === false)).toBe(true);
  });

  it('解答题部分得分：高于满分被截断，低于满分进入错题', () => {
    const selfScores: SelfScores = {
      'm3-08': 10,
      'm4-08': 6, // 满分 12，部分得分
      'm5-08': 999, // 超出按 16 计
    };
    const result = scoreMock(MOCK_PAPER, QUESTIONS, allCorrectResponses(), selfScores);
    expect(result.selfScore).toBe(10 + 16 + 6);
    expect(result.total).toBe(46 + 32);
    expect(result.pendingSolveIds).toEqual(['m8-04', 'm8-08']);
    expect(result.wrongIds).toEqual(['m4-08']);

    const partial = result.questionScores.find((item) => item.questionId === 'm4-08');
    expect(partial).toMatchObject({ points: 12, awarded: 6, pending: false, correct: false, auto: false });
    const capped = result.questionScores.find((item) => item.questionId === 'm5-08');
    expect(capped).toMatchObject({ points: 16, awarded: 16, correct: true });
  });

  it('负数自评按 0 处理', () => {
    const result = scoreMock(MOCK_PAPER, QUESTIONS, allCorrectResponses(), {
      ...fullSelfScores(),
      'm3-08': -5,
      'm4-08': -1,
    });
    expect(result.questionScores.find((item) => item.questionId === 'm3-08')?.awarded).toBe(0);
    expect(result.questionScores.find((item) => item.questionId === 'm4-08')?.awarded).toBe(0);
    expect(result.total).toBe(100 - 10 - 12);
  });

  it('多选少选得一半分，有错选得 0 分', () => {
    const responses: MockResponses = { 'm1-03': { selected: [0] } };
    const result = scoreMock(MOCK_PAPER, QUESTIONS, responses, {});
    const multi = result.questionScores.find((item) => item.questionId === 'm1-03');
    expect(multi).toMatchObject({ points: 6, awarded: 3, correct: false, pending: false, auto: true });
    expect(result.autoScore).toBe(3);
    expect(result.total).toBe(3);
    expect(result.wrongIds).toContain('m1-03');

    const wrongChoice = scoreMock(MOCK_PAPER, QUESTIONS, { 'm1-03': { selected: [0, 2] } }, {});
    expect(wrongChoice.questionScores.find((item) => item.questionId === 'm1-03')?.awarded).toBe(0);
    expect(wrongChoice.autoScore).toBe(0);
  });

  it('未作答的客观题记 0 分并全部进入错题列表', () => {
    const result = scoreMock(MOCK_PAPER, QUESTIONS, {}, {});
    expect(result.autoScore).toBe(0);
    expect(result.total).toBe(0);
    expect(result.percent).toBe(0);
    expect(result.pendingSolveIds).toEqual(solveIds);
    const objectiveCount = result.questionScores.filter((item) => item.auto).length;
    expect(objectiveCount).toBe(10);
    expect(result.wrongIds).toHaveLength(10);
    expect(result.byModule.reduce((sum, item) => sum + item.score, 0)).toBe(0);
  });

  it('缺少题目时抛出明确错误', () => {
    expect(() => scoreMock(MOCK_PAPER, [], {}, {})).toThrow(/missing question/i);
  });
});
