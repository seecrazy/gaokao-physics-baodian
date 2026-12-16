import { describe, expect, it } from 'vitest';
import { getQuestion } from '../../data/questions';
import {
  autoGrade,
  correctAnswerLabel,
  formatChoiceAnswer,
  formatChoiceLetter,
  gradeMulti,
  gradeObjective,
  isFillCorrect,
  isSingleCorrect,
  normalizeAnswer,
  responseText,
} from '../quiz';

describe('normalizeAnswer', () => {
  it('统一全角字符、空白与常见符号', () => {
    expect(normalizeAnswer('  １０  ')).toBe('10');
    expect(normalizeAnswer('5√2')).toBe('5√2');
    expect(normalizeAnswer('根号2')).toBe('√2');
    expect(normalizeAnswer('\\sqrt{2}')).toBe('√2');
    expect(normalizeAnswer('\\frac{1}{2}')).toBe('1/2');
    expect(normalizeAnswer('2.0×10^3')).toBe('2.0*10^3');
    expect(normalizeAnswer('−3')).toBe('-3');
  });

  it('容忍常见单位后缀，但不吞掉没有数值的文本', () => {
    expect(normalizeAnswer('10 m/s^2')).toBe('10');
    expect(normalizeAnswer('10m/s')).toBe('10');
    expect(normalizeAnswer('$10\\,\\mathrm{m}$')).toBe('10');
    expect(normalizeAnswer('200 Ω')).toBe('200');
    expect(normalizeAnswer('8 次')).toBe('8');
    expect(normalizeAnswer('45°')).toBe('45');
    expect(normalizeAnswer('速度')).toBe('速度');
  });

  it('空值与空白安全', () => {
    expect(normalizeAnswer('')).toBe('');
    expect(normalizeAnswer('   ')).toBe('');
  });
});

describe('客观题判分', () => {
  it('填空题使用可接受答案集合', () => {
    const q = getQuestion('m1-02');
    expect(q.type).toBe('fill');
    expect(isFillCorrect(q, '10')).toBe(true);
    expect(isFillCorrect(q, '$10\\,\\mathrm{m}$')).toBe(true);
    expect(isFillCorrect(q, '10 m')).toBe(true);
    expect(isFillCorrect(q, '18')).toBe(false);
    expect(isFillCorrect(q, '')).toBe(false);
    expect(isFillCorrect(getQuestion('m1-01'), '10')).toBe(false);
  });

  it('单位后缀与根号写法都能匹配', () => {
    const current = getQuestion('m5-07');
    expect(isFillCorrect(current, '7.07')).toBe(true);
    expect(isFillCorrect(current, '5√2')).toBe(true);
    expect(isFillCorrect(current, '5sqrt2')).toBe(true);
    expect(isFillCorrect(current, '7.2')).toBe(false);

    const resistance = getQuestion('m8-07');
    expect(isFillCorrect(resistance, '200')).toBe(true);
    expect(isFillCorrect(resistance, '200Ω')).toBe(true);
    expect(isFillCorrect(resistance, '200 ω')).toBe(true);
  });

  it('单选只接受唯一正确选项', () => {
    const q = getQuestion('m1-01');
    expect(q.correctIndices).toEqual([1]);
    expect(isSingleCorrect(q, [1])).toBe(true);
    expect(isSingleCorrect(q, [0])).toBe(false);
    expect(isSingleCorrect(q, [0, 1])).toBe(false);
    expect(isSingleCorrect(q, undefined)).toBe(false);
    expect(isSingleCorrect(getQuestion('m1-03'), [0])).toBe(false);
  });

  it('多选：全对满分、少选无错得一半、错选或空选 0 分', () => {
    const q = getQuestion('m1-03');
    expect(gradeMulti(q, [0, 1])).toBe('correct');
    expect(gradeMulti(q, [1, 0])).toBe('correct');
    expect(gradeMulti(q, [0])).toBe('partial');
    expect(gradeMulti(q, [1])).toBe('partial');
    expect(gradeMulti(q, [0, 2])).toBe('incorrect');
    expect(gradeMulti(q, [2])).toBe('incorrect');
    expect(gradeMulti(q, [])).toBe('incorrect');
    expect(gradeMulti(q, undefined)).toBe('incorrect');

    expect(gradeObjective(q, { selected: [0, 1] })).toEqual({ status: 'correct', awarded: 6, max: 6 });
    expect(gradeObjective(q, { selected: [0] })).toEqual({ status: 'partial', awarded: 3, max: 6 });
    expect(gradeObjective(q, { selected: [0, 2] })).toEqual({ status: 'incorrect', awarded: 0, max: 6 });
  });

  it('gradeObjective 覆盖单选、填空、解答题', () => {
    const single = getQuestion('m1-01');
    expect(gradeObjective(single, { selected: [1] })).toEqual({ status: 'correct', awarded: 4, max: 4 });
    expect(gradeObjective(single, { selected: [0] })).toEqual({ status: 'incorrect', awarded: 0, max: 4 });

    const fill = getQuestion('m1-02');
    expect(gradeObjective(fill, { text: '10' })).toEqual({ status: 'correct', awarded: 4, max: 4 });
    expect(gradeObjective(fill, { text: '18' })).toEqual({ status: 'incorrect', awarded: 0, max: 4 });

    const solve = getQuestion('m1-04');
    expect(solve.type).toBe('solve');
    expect(gradeObjective(solve, { text: '随便写' })).toEqual({ status: 'pending', awarded: 0, max: 10 });
    expect(gradeObjective(solve, undefined)).toEqual({ status: 'pending', awarded: 0, max: 10 });
  });

  it('autoGrade 对解答题返回 null', () => {
    expect(autoGrade(getQuestion('m1-01'), { selected: [1] })).toBe(true);
    expect(autoGrade(getQuestion('m1-01'), { selected: [0] })).toBe(false);
    expect(autoGrade(getQuestion('m1-02'), { text: '10' })).toBe(true);
    expect(autoGrade(getQuestion('m1-03'), { selected: [0] })).toBe(false);
    expect(autoGrade(getQuestion('m1-04'), { text: '步骤' })).toBeNull();
  });
});

describe('答案展示辅助函数', () => {
  it('选项字母与多选排序', () => {
    expect(formatChoiceLetter(0)).toBe('A');
    expect(formatChoiceLetter(3)).toBe('D');
    expect(formatChoiceAnswer([2, 0])).toBe('AC');
    expect(formatChoiceAnswer([1])).toBe('B');
    expect(formatChoiceAnswer([])).toBe('未作答');
    expect(formatChoiceAnswer(undefined)).toBe('未作答');
  });

  it('correctAnswerLabel 与 responseText', () => {
    expect(correctAnswerLabel(getQuestion('m1-03'))).toBe('AB');
    expect(correctAnswerLabel(getQuestion('m1-01'))).toBe('B');
    expect(correctAnswerLabel(getQuestion('m1-02'))).toBe('$10\\,\\mathrm{m}$');

    const single = getQuestion('m1-01');
    const fill = getQuestion('m1-02');
    expect(responseText(single, { selected: [1] })).toBe('B');
    expect(responseText(single, { selected: [] })).toBe('未作答');
    expect(responseText(single, undefined)).toBe('未作答');
    expect(responseText(fill, { text: ' 10 m ' })).toBe('10 m');
    expect(responseText(fill, { text: '   ' })).toBe('未作答');
  });
});
