import { STORAGE_KEYS } from './storage';

export type ScratchPoint = [number, number];

export interface ScratchStroke {
  /** 颜色或自定义笔迹样式的 CSS 颜色值 */
  color: string;
  /** 线宽，按画布 CSS 宽度的比例存储（0.005 在 360px 宽时约为 1.8px） */
  width: number;
  /** 是否为橡皮擦笔迹（重绘时使用 destination-out 合成） */
  erase: boolean;
  /** 归一化坐标点 [x, y]，取值 0..1，与画布像素尺寸解耦 */
  points: ScratchPoint[];
}

export interface ScratchSnapshot {
  version: 1;
  key: string;
  strokes: ScratchStroke[];
}

export const MAX_SCRATCH_STROKES = 400;
export const MAX_POINTS_PER_STROKE = 1500;
export const SCRATCH_FALLBACK_COLOR = '#12263a';
export const SCRATCH_DEFAULT_WIDTH = 0.004;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function sanitizePoint(value: unknown): ScratchPoint | null {
  if (!Array.isArray(value) || value.length < 2) return null;
  const x = Number(value[0]);
  const y = Number(value[1]);
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null;
  return [clamp01(x), clamp01(y)];
}

export function sanitizeStrokes(value: unknown): ScratchStroke[] {
  if (!Array.isArray(value)) return [];
  const strokes: ScratchStroke[] = [];
  for (const item of value) {
    if (!isRecord(item) || !Array.isArray(item.points)) continue;
    const points: ScratchPoint[] = [];
    for (const rawPoint of item.points) {
      const point = sanitizePoint(rawPoint);
      if (point) points.push(point);
      if (points.length >= MAX_POINTS_PER_STROKE) break;
    }
    if (points.length === 0) continue;
    const color =
      typeof item.color === 'string' && /^#[0-9a-fA-F]{3,8}$/.test(item.color)
        ? item.color
        : SCRATCH_FALLBACK_COLOR;
    const widthNumber = Number(item.width);
    const width = Number.isFinite(widthNumber)
      ? Math.min(0.06, Math.max(0.001, widthNumber))
      : SCRATCH_DEFAULT_WIDTH;
    strokes.push({
      color,
      width,
      erase: item.erase === true,
      points,
    });
    if (strokes.length >= MAX_SCRATCH_STROKES) break;
  }
  return strokes;
}

export function parseScratchSnapshot(raw: string | null, key: string): ScratchStroke[] {
  if (!raw) return [];
  try {
    const data: unknown = JSON.parse(raw);
    if (!isRecord(data) || data.version !== 1 || data.key !== key) return [];
    return sanitizeStrokes(data.strokes);
  } catch {
    return [];
  }
}

export function serializeScratchSnapshot(key: string, strokes: ScratchStroke[]): string {
  const snapshot: ScratchSnapshot = {
    version: 1,
    key,
    strokes: sanitizeStrokes(strokes),
  };
  return JSON.stringify(snapshot);
}

function scratchStorage(): Storage | null {
  try {
    return typeof window !== 'undefined' && window.localStorage ? window.localStorage : null;
  } catch {
    return null;
  }
}

export function loadScratch(key: string): ScratchStroke[] {
  const storage = scratchStorage();
  if (!storage) return [];
  try {
    return parseScratchSnapshot(storage.getItem(STORAGE_KEYS.scratch), key);
  } catch {
    return [];
  }
}

export function saveScratch(key: string, strokes: ScratchStroke[]): boolean {
  const storage = scratchStorage();
  if (!storage) return false;
  try {
    storage.setItem(STORAGE_KEYS.scratch, serializeScratchSnapshot(key, strokes));
    return true;
  } catch {
    return false;
  }
}

export function clearScratch(key: string): boolean {
  const storage = scratchStorage();
  if (!storage) return false;
  try {
    const raw = storage.getItem(STORAGE_KEYS.scratch);
    if (raw) {
      const data: unknown = JSON.parse(raw);
      if (isRecord(data) && data.key !== key) return false;
    }
    storage.removeItem(STORAGE_KEYS.scratch);
    return true;
  } catch {
    return false;
  }
}

/**
 * 追加一个归一化坐标点；与上一个点距离过近时忽略，返回是否追加成功。
 * 超过单条笔迹最大点数时截断，避免长时间书写占用过多存储。
 */
export function appendPoint(stroke: ScratchStroke, point: ScratchPoint, minDistance = 0.002): boolean {
  const last = stroke.points[stroke.points.length - 1];
  if (last) {
    const dx = point[0] - last[0];
    const dy = point[1] - last[1];
    if (dx * dx + dy * dy < minDistance * minDistance) return false;
  }
  if (stroke.points.length >= MAX_POINTS_PER_STROKE) return false;
  stroke.points.push([clamp01(point[0]), clamp01(point[1])]);
  return true;
}
