import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  appendPoint,
  clearScratch,
  loadScratch,
  MAX_POINTS_PER_STROKE,
  MAX_SCRATCH_STROKES,
  parseScratchSnapshot,
  sanitizeStrokes,
  saveScratch,
  SCRATCH_FALLBACK_COLOR,
  serializeScratchSnapshot,
  type ScratchPoint,
  type ScratchStroke,
} from '../scratch';
import { STORAGE_KEYS } from '../storage';

interface WindowHarness {
  store: Map<string, string>;
}

function installWindow(): WindowHarness {
  const store = new Map<string, string>();
  const localStorage = {
    getItem: (key: string) => (store.has(key) ? (store.get(key) as string) : null),
    setItem: (key: string, value: string) => {
      store.set(key, String(value));
    },
    removeItem: (key: string) => {
      store.delete(key);
    },
    clear: () => store.clear(),
    key: (index: number) => Array.from(store.keys())[index] ?? null,
    get length() {
      return store.size;
    },
  };
  Object.defineProperty(globalThis, 'window', {
    value: { localStorage },
    configurable: true,
    writable: true,
  });
  return { store };
}

const sampleStroke = (overrides: Partial<ScratchStroke> = {}): ScratchStroke => ({
  color: '#1f57c3',
  width: 0.005,
  erase: false,
  points: [
    [0.1, 0.2],
    [0.3, 0.4],
  ],
  ...overrides,
});

describe('草稿纸纯逻辑', () => {
  let harness: WindowHarness;

  beforeEach(() => {
    harness = installWindow();
  });

  afterEach(() => {
    Reflect.deleteProperty(globalThis, 'window');
  });

  it('sanitizeStrokes 丢弃非法笔迹并夹紧坐标、宽度与颜色', () => {
    const result = sanitizeStrokes([
      null,
      { color: 'red', width: 0.004, points: [[0.5, 0.5]] },
      {
        color: '#c34535',
        width: 99,
        erase: true,
        points: [
          [2, -1],
          ['0.25', '0.75'],
          [Number.NaN, 0.2],
          'bad',
        ],
      },
      { color: '#1f57c3', width: -5, points: [] },
    ]);

    expect(result).toHaveLength(2);
    expect(result[0]).toEqual({
      color: SCRATCH_FALLBACK_COLOR,
      width: 0.004,
      erase: false,
      points: [[0.5, 0.5]],
    });
    expect(result[1]).toEqual({
      color: '#c34535',
      width: 0.06,
      erase: true,
      points: [
        [1, 0],
        [0.25, 0.75],
      ],
    });
  });

  it('sanitizeStrokes 限制笔迹条数与单条点数', () => {
    const manyPoints: ScratchPoint[] = Array.from({ length: MAX_POINTS_PER_STROKE + 20 }, (_, index) => [
      (index % 100) / 100,
      Math.floor(index / 100) / 100,
    ]);
    const manyStrokes = Array.from({ length: MAX_SCRATCH_STROKES + 10 }, () =>
      sampleStroke({ points: [[0.1, 0.1]] }),
    );

    expect(sanitizeStrokes([sampleStroke({ points: manyPoints })])[0].points).toHaveLength(
      MAX_POINTS_PER_STROKE,
    );
    expect(sanitizeStrokes(manyStrokes)).toHaveLength(MAX_SCRATCH_STROKES);
  });

  it('序列化与解析只接受同版本同 key 的快照', () => {
    const strokes = [sampleStroke(), sampleStroke({ erase: true, color: '#c34535' })];
    const raw = serializeScratchSnapshot('mock:abc', strokes);
    expect(parseScratchSnapshot(raw, 'mock:abc')).toEqual(strokes);
    expect(parseScratchSnapshot(raw, 'mock:other')).toEqual([]);
    expect(parseScratchSnapshot('{broken', 'mock:abc')).toEqual([]);
    expect(parseScratchSnapshot(JSON.stringify({ version: 2, key: 'mock:abc', strokes }), 'mock:abc')).toEqual(
      [],
    );
    expect(parseScratchSnapshot(JSON.stringify({ version: 1, key: 'mock:abc', strokes: 'bad' }), 'mock:abc')).toEqual(
      [],
    );
    expect(parseScratchSnapshot(null, 'mock:abc')).toEqual([]);
  });

  it('loadScratch / saveScratch / clearScratch 按 key 读写并保护其他 key', () => {
    expect(loadScratch('mock:a')).toEqual([]);
    const strokes = [sampleStroke({ points: [[0, 0], [0.5, 0.5]] })];
    expect(saveScratch('mock:a', strokes)).toBe(true);
    expect(harness.store.has(STORAGE_KEYS.scratch)).toBe(true);
    expect(loadScratch('mock:a')).toEqual(strokes);
    expect(loadScratch('mock:b')).toEqual([]);

    expect(clearScratch('mock:b')).toBe(false);
    expect(loadScratch('mock:a')).toEqual(strokes);

    expect(clearScratch('mock:a')).toBe(true);
    expect(harness.store.has(STORAGE_KEYS.scratch)).toBe(false);
    expect(loadScratch('mock:a')).toEqual([]);
  });

  it('损坏的本地存储不会抛出异常', () => {
    harness.store.set(STORAGE_KEYS.scratch, '{broken');
    expect(loadScratch('mock:a')).toEqual([]);
    harness.store.set(STORAGE_KEYS.scratch, JSON.stringify({ version: 1, key: 'mock:a', strokes: [] }));
    expect(clearScratch('mock:a')).toBe(true);
    expect(harness.store.has(STORAGE_KEYS.scratch)).toBe(false);
  });

  it('appendPoint 过滤过近点并限制单条笔迹最大点数', () => {
    const stroke = sampleStroke({ points: [[0.5, 0.5]] });
    expect(appendPoint(stroke, [0.5005, 0.5])).toBe(false);
    expect(appendPoint(stroke, [0.6, 0.5])).toBe(true);
    expect(stroke.points).toEqual([
      [0.5, 0.5],
      [0.6, 0.5],
    ]);

    const full = sampleStroke({
      points: Array.from({ length: MAX_POINTS_PER_STROKE }, (_, index) => [
        (index % 200) / 200,
        Math.floor(index / 200) / 200,
      ]),
    });
    expect(appendPoint(full, [0.9, 0.9])).toBe(false);
    expect(full.points).toHaveLength(MAX_POINTS_PER_STROKE);
  });
});
