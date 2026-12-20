import { useCallback, useEffect, useRef, useState, type PointerEvent as ReactPointerEvent } from 'react';
import {
  appendPoint,
  clearScratch,
  loadScratch,
  saveScratch,
  type ScratchStroke,
} from '../lib/scratch';

interface Props {
  /** 草稿纸快照标识：同一标识刷新后恢复，切换到新模考/新题自动清空旧笔迹 */
  storageKey: string;
  label?: string;
}

type PenColor = 'blue' | 'red' | 'ink';
type PenSize = 'fine' | 'bold';

const PEN_COLORS: Record<PenColor, { value: string; label: string }> = {
  blue: { value: '#1f57c3', label: '蓝笔' },
  red: { value: '#c34535', label: '红笔' },
  ink: { value: '#12263a', label: '墨笔' },
};

const PEN_WIDTHS: Record<PenSize, number> = { fine: 0.005, bold: 0.01 };
const ERASER_WIDTH = 0.035;
const MIN_SEGMENT = 0.002;

function isTouchLike(event: ReactPointerEvent<HTMLCanvasElement>): boolean {
  return event.pointerType === 'touch' || event.pointerType === 'pen';
}

export default function ScratchPad({ storageKey, label = '草稿纸' }: Props) {
  const [open, setOpen] = useState(false);
  const [color, setColor] = useState<PenColor>('blue');
  const [size, setSize] = useState<PenSize>('fine');
  const [eraser, setEraser] = useState(false);
  const [strokeCount, setStrokeCount] = useState(0);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokesRef = useRef<ScratchStroke[]>([]);
  const drawingRef = useRef<{ pointerId: number; stroke: ScratchStroke } | null>(null);

  const currentWidth = eraser ? ERASER_WIDTH : PEN_WIDTHS[size];
  const currentColor = PEN_COLORS[color].value;

  const paintStroke = useCallback((ctx: CanvasRenderingContext2D, stroke: ScratchStroke, width: number, height: number) => {
    const lineWidth = Math.max(1, stroke.width * width);
    ctx.save();
    ctx.globalCompositeOperation = stroke.erase ? 'destination-out' : 'source-over';
    ctx.strokeStyle = stroke.color;
    ctx.fillStyle = stroke.color;
    ctx.lineWidth = lineWidth;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (stroke.points.length === 1) {
      const [x, y] = stroke.points[0];
      ctx.beginPath();
      ctx.arc(x * width, y * height, Math.max(0.7, lineWidth / 2), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.beginPath();
      stroke.points.forEach(([x, y], index) => {
        const px = x * width;
        const py = y * height;
        if (index === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      });
      ctx.stroke();
    }
    ctx.restore();
  }, []);

  const redraw = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext?.('2d');
    if (!ctx) return;
    const width = canvas.clientWidth || 1;
    const height = canvas.clientHeight || 1;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    const pixelWidth = Math.max(1, Math.round(width * dpr));
    const pixelHeight = Math.max(1, Math.round(height * dpr));
    if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
      canvas.width = pixelWidth;
      canvas.height = pixelHeight;
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);
    for (const stroke of strokesRef.current) {
      paintStroke(ctx, stroke, width, height);
    }
  }, [paintStroke]);

  useEffect(() => {
    if (!open) return;
    strokesRef.current = loadScratch(storageKey);
    setStrokeCount(strokesRef.current.length);
    drawingRef.current = null;

    const canvas = canvasRef.current;
    if (!canvas) return;
    const handleResize = () => redraw();
    handleResize();
    window.addEventListener('resize', handleResize);
    let observer: ResizeObserver | undefined;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(handleResize);
      observer.observe(canvas);
    }
    return () => {
      window.removeEventListener('resize', handleResize);
      observer?.disconnect();
    };
  }, [open, storageKey, redraw]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  const persist = () => {
    saveScratch(storageKey, strokesRef.current);
  };

  const pointFromEvent = (event: ReactPointerEvent<HTMLCanvasElement>): [number, number] => {
    const canvas = event.currentTarget;
    const rect = canvas.getBoundingClientRect();
    const x = rect.width > 0 ? (event.clientX - rect.left) / rect.width : 0;
    const y = rect.height > 0 ? (event.clientY - rect.top) / rect.height : 0;
    return [Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y))];
  };

  const handlePointerDown = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    if (event.button !== 0 && !isTouchLike(event)) return;
    if (drawingRef.current) return;
    event.preventDefault();
    const point = pointFromEvent(event);
    const stroke: ScratchStroke = {
      color: currentColor,
      width: currentWidth,
      erase: eraser,
      points: [point],
    };
    strokesRef.current = [...strokesRef.current, stroke];
    drawingRef.current = { pointerId: event.pointerId, stroke };
    setStrokeCount(strokesRef.current.length);
    try {
      event.currentTarget.setPointerCapture(event.pointerId);
    } catch {
      // 某些浏览器不支持 pointer capture，不影响基础书写。
    }
    const canvas = event.currentTarget;
    const ctx = canvas.getContext?.('2d');
    if (ctx) {
      paintStroke(ctx, stroke, canvas.clientWidth || 1, canvas.clientHeight || 1);
    }
  };

  const handlePointerMove = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const active = drawingRef.current;
    if (!active || active.pointerId !== event.pointerId) return;
    event.preventDefault();
    const events =
      typeof event.nativeEvent.getCoalescedEvents === 'function'
        ? event.nativeEvent.getCoalescedEvents()
        : [];
    const samples = events.length > 0 ? events : [event.nativeEvent];
    const canvas = event.currentTarget;
    const ctx = canvas.getContext?.('2d');
    const width = canvas.clientWidth || 1;
    const height = canvas.clientHeight || 1;
    const rect = canvas.getBoundingClientRect();
    let last = active.stroke.points[active.stroke.points.length - 1];
    for (const sample of samples) {
      const x = rect.width > 0 ? (sample.clientX - rect.left) / rect.width : 0;
      const y = rect.height > 0 ? (sample.clientY - rect.top) / rect.height : 0;
      const point: [number, number] = [Math.min(1, Math.max(0, x)), Math.min(1, Math.max(0, y))];
      if (!appendPoint(active.stroke, point, MIN_SEGMENT)) continue;
      if (ctx) {
        const lineWidth = Math.max(1, active.stroke.width * width);
        ctx.save();
        ctx.globalCompositeOperation = active.stroke.erase ? 'destination-out' : 'source-over';
        ctx.strokeStyle = active.stroke.color;
        ctx.lineWidth = lineWidth;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.beginPath();
        ctx.moveTo(last[0] * width, last[1] * height);
        ctx.lineTo(point[0] * width, point[1] * height);
        ctx.stroke();
        ctx.restore();
      }
      last = point;
    }
  };

  const finishStroke = (event: ReactPointerEvent<HTMLCanvasElement>) => {
    const active = drawingRef.current;
    if (!active || active.pointerId !== event.pointerId) return;
    drawingRef.current = null;
    try {
      event.currentTarget.releasePointerCapture(event.pointerId);
    } catch {
      // ignore
    }
    persist();
  };

  const undo = () => {
    if (strokesRef.current.length === 0) return;
    strokesRef.current = strokesRef.current.slice(0, -1);
    setStrokeCount(strokesRef.current.length);
    redraw();
    persist();
  };

  const handleClear = () => {
    if (strokesRef.current.length === 0) return;
    if (typeof window !== 'undefined' && typeof window.confirm === 'function') {
      if (!window.confirm('清空草稿纸上的全部笔迹？')) return;
    }
    strokesRef.current = [];
    setStrokeCount(0);
    redraw();
    clearScratch(storageKey);
  };

  return (
    <div className={`scratchpad${open ? ' is-open' : ''}`} aria-label={label}>
      {!open && (
        <button
          type="button"
          className="scratchpad__toggle btn btn--ink"
          onClick={() => setOpen(true)}
          aria-label={`打开${label}`}
          aria-expanded={false}
        >
          <span aria-hidden="true">✎</span>
          {label}
        </button>
      )}
      {open && (
        <section className="scratchpad__panel paper-card" aria-label={`${label}面板`}>
          <header className="scratchpad__head">
            <div>
              <span className="eyebrow">Scratchpad</span>
              <strong>草稿纸 · 自由书写</strong>
            </div>
            <button
              type="button"
              className="scratchpad__close"
              onClick={() => setOpen(false)}
              aria-label="收起草稿纸"
            >
              收起
            </button>
          </header>

          <div className="scratchpad__tools" role="toolbar" aria-label="画笔工具">
            <div className="scratchpad__group" role="group" aria-label="笔色">
              {(Object.keys(PEN_COLORS) as PenColor[]).map((key) => (
                <button
                  key={key}
                  type="button"
                  className={`scratchpad__tool${!eraser && color === key ? ' is-active' : ''}`}
                  onClick={() => {
                    setColor(key);
                    setEraser(false);
                  }}
                  aria-pressed={!eraser && color === key}
                  aria-label={PEN_COLORS[key].label}
                >
                  <i
                    className="scratchpad__swatch"
                    style={{ background: PEN_COLORS[key].value }}
                    aria-hidden="true"
                  ></i>
                  {PEN_COLORS[key].label}
                </button>
              ))}
            </div>
            <div className="scratchpad__group" role="group" aria-label="笔迹粗细">
              {(
                [
                  ['fine', '细'],
                  ['bold', '粗'],
                ] as Array<[PenSize, string]>
              ).map(([key, text]) => (
                <button
                  key={key}
                  type="button"
                  className={`scratchpad__tool${size === key ? ' is-active' : ''}`}
                  onClick={() => setSize(key)}
                  aria-pressed={size === key}
                  aria-label={`${text}笔迹`}
                >
                  {text}
                </button>
              ))}
              <button
                type="button"
                className={`scratchpad__tool${eraser ? ' is-active' : ''}`}
                onClick={() => setEraser(true)}
                aria-pressed={eraser}
                aria-label="橡皮擦"
              >
                橡皮
              </button>
            </div>
            <div className="scratchpad__group" role="group" aria-label="撤销与清空">
              <button
                type="button"
                className="scratchpad__tool"
                onClick={undo}
                disabled={strokeCount === 0}
                aria-label="撤销上一笔"
              >
                撤销
              </button>
              <button
                type="button"
                className="scratchpad__tool scratchpad__tool--danger"
                onClick={handleClear}
                disabled={strokeCount === 0}
                aria-label="清空草稿纸"
              >
                清空
              </button>
            </div>
          </div>

          <div className="scratchpad__board">
            <canvas
              ref={canvasRef}
              className="scratchpad__canvas"
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={finishStroke}
              onPointerCancel={finishStroke}
              onLostPointerCapture={finishStroke}
              aria-label="草稿纸画布：按住鼠标或触控笔自由书写"
            />
            {strokeCount === 0 && (
              <span className="scratchpad__empty" aria-hidden="true">
                按住拖动，写下方程、受力图或竖式计算
              </span>
            )}
          </div>
          <p className="form-note scratchpad__note">
            笔迹按本次作答保存在本机，收起后继续计时；切换试卷或开始新模考时自动换一张新草稿纸。
          </p>
        </section>
      )}
    </div>
  );
}
