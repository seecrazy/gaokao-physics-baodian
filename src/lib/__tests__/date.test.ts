import { describe, expect, it } from 'vitest';
import {
  addDays,
  addDaysToKey,
  daysBetween,
  formatClock,
  formatDateLong,
  formatDateShort,
  formatDateTime,
  formatDuration,
  relativeDayLabel,
  startOfLocalDay,
  toDateKey,
} from '../date';

describe('本地日期工具', () => {
  it('toDateKey 使用本地日期并补零', () => {
    expect(toDateKey(new Date(2026, 0, 5, 23, 59))).toBe('2026-01-05');
    expect(toDateKey(new Date(2026, 11, 15, 0, 0))).toBe('2026-12-15');
  });

  it('startOfLocalDay 清空时分秒', () => {
    const start = startOfLocalDay(new Date(2026, 11, 15, 18, 42, 33));
    expect(start.getFullYear()).toBe(2026);
    expect(start.getMonth()).toBe(11);
    expect(start.getDate()).toBe(15);
    expect(start.getHours()).toBe(0);
    expect(start.getMinutes()).toBe(0);
    expect(start.getSeconds()).toBe(0);
  });

  it('addDays 与 addDaysToKey 跨月跨年正确', () => {
    const nye = new Date(2026, 11, 31, 15, 0);
    expect(toDateKey(addDays(nye, 1))).toBe('2027-01-01');
    expect(addDaysToKey(nye, 1)).toBe('2027-01-01');
    expect(addDaysToKey(nye, -31)).toBe('2026-11-30');
    // 输入日期对象不被修改
    expect(toDateKey(nye)).toBe('2026-12-31');
  });

  it('daysBetween 忽略具体时刻', () => {
    expect(daysBetween(new Date(2026, 11, 15, 23, 30), new Date(2026, 11, 16, 0, 5))).toBe(1);
    expect(daysBetween(new Date(2026, 11, 18, 8, 0), new Date(2026, 11, 15, 22, 0))).toBe(-3);
    expect(daysBetween(new Date(2026, 11, 15, 1, 0), new Date(2026, 11, 15, 23, 0))).toBe(0);
  });

  it('日期格式化', () => {
    const date = new Date(2026, 11, 15, 9, 5);
    expect(formatDateShort(date)).toBe('12 月 15 日');
    expect(formatDateLong(date)).toBe('2026 年 12 月 15 日');
    expect(formatDateTime(date.toISOString())).toBe('2026 年 12 月 15 日 09:05');
    expect(formatDateTime('not-a-date')).toBe('—');
  });

  it('时长与时钟格式化', () => {
    expect(formatDuration(0)).toBe('0 秒');
    expect(formatDuration(45)).toBe('45 秒');
    expect(formatDuration(75)).toBe('1 分 15 秒');
    expect(formatDuration(3661)).toBe('1 小时 1 分');
    expect(formatDuration(-5)).toBe('0 秒');

    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(75)).toBe('01:15');
    expect(formatClock(4500)).toBe('75:00');
    expect(formatClock(-10)).toBe('00:00');
  });

  it('relativeDayLabel 覆盖逾期、今天、明天、一周内与更远日期', () => {
    const today = new Date(2026, 11, 15, 10, 0);
    expect(relativeDayLabel('2026-12-14', today)).toBe('逾期 1 天');
    expect(relativeDayLabel('2026-12-15', today)).toBe('今天');
    expect(relativeDayLabel('2026-12-16', today)).toBe('明天');
    expect(relativeDayLabel('2026-12-18', today)).toBe('3 天后');
    expect(relativeDayLabel('2026-12-22', today)).toBe('7 天后');
    expect(relativeDayLabel('2026-12-23', today)).toBe('12 月 23 日');
    expect(relativeDayLabel('2027-01-02', today)).toBe('1 月 2 日');
  });
});
