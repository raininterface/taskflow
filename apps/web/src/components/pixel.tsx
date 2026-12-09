import { useEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import type { Priority, Status } from '@taskflow/shared';

/** Pixel matrices for priority (monochrome signal) and status glyphs. */
export const PATTERNS = {
  LOW: ['000', '010', '000'],
  NORMAL: ['010', '111', '010'],
  HIGH: ['111', '111', '111'],
  BACKLOG: ['10101', '00000', '10001', '00000', '10101'],
  TODO: ['01110', '10001', '10001', '10001', '01110'],
  IN_PROGRESS: ['01110', '11001', '11001', '11001', '01110'],
  IN_REVIEW: ['01110', '11101', '11101', '11101', '01110'],
  DONE: ['00001', '00011', '10110', '11100', '01000'],
} as const;
export type PatternName = keyof typeof PATTERNS;

const STEP = 5;
/** Whole-glyph pop: first and last cell start at most this far apart, so the glyph reads as one gesture. */
const POP_SPAN_MS = 260;
const PRIORITY_PATTERNS: Record<string, true> = { LOW: true, NORMAL: true, HIGH: true };
const INACTIVE = 'var(--color-pixel-off)';

interface PixelMarkProps {
  pattern: PatternName;
  size?: number;
  color?: string;
  /** Hide inactive cells (status glyphs draw only their active cells). */
  showInactive?: boolean;
  /** Accessible name; the mark is decorative (aria-hidden) when omitted. */
  label?: string;
  className?: string;
  /** Increment to replay the one-shot "pop" of the active cells (used when the value changes). */
  popKey?: number;
  /** Endless diagonal wave from top-left to bottom-right. The more active cells, the longer the cycle. */
  loop?: boolean;
}

/** Counts value changes after the first render, so a glyph can pop once when its value really changes. */
export function useChangeKey(value: unknown): number {
  const prev = useRef(value);
  const [n, setN] = useState(0);
  useEffect(() => { if (prev.current !== value) { prev.current = value; setN((c) => c + 1); } }, [value]);
  return n;
}

export function PixelMark({ pattern, size = 16, color = 'var(--color-fg)', showInactive = true, label, className, popKey = 0, loop = false }: PixelMarkProps) {
  const rows = PATTERNS[pattern];
  const n = rows.length;
  const a11y = label ? { role: 'img' as const, 'aria-label': label } : { 'aria-hidden': true as const };
  // Pop order: priority glyphs grow outward from the centre (a level rising), status glyphs draw in reading order.
  const c = (n - 1) / 2;
  const active = rows.flatMap((row, y) => [...row].flatMap((v, x) => (v === '1' ? [{ x, y }] : [])));
  const order = [...active].sort((a, b) => (pattern in PRIORITY_PATTERNS ? Math.hypot(a.x - c, a.y - c) - Math.hypot(b.x - c, b.y - c) : a.y * n + a.x - (b.y * n + b.x)));
  // Wave: cells light up along the top-left -> bottom-right diagonals; the cycle grows with the cell count.
  const diags = active.map((a) => a.x + a.y);
  const d0 = Math.min(...diags);
  const dSpan = Math.max(1, Math.max(...diags) - d0);
  const cycle = 1700 + active.length * 70;
  const waveDelay = (x: number, y: number) => Math.round(((x + y - d0) / dSpan) * cycle * 0.42);
  const delayOf = (x: number, y: number) => {
    const i = order.findIndex((o) => o.x === x && o.y === y);
    return order.length > 1 ? Math.round((i / (order.length - 1)) * POP_SPAN_MS) : 0;
  };
  return (
    <svg key={popKey} {...a11y} className={`shrink-0 ${popKey > 0 ? 'px-changed' : ''} ${loop ? 'px-loop' : ''} ${className ?? ''}`} style={loop ? ({ '--cycle': `${cycle}ms` } as CSSProperties) : undefined} width={size} height={size} viewBox={`0 0 ${n * STEP} ${n * STEP}`} data-pixel={pattern}>
      {rows.flatMap((row, y) =>
        [...row].map((v, x) => {
          const on = v === '1';
          if (!on && !showInactive) return null;
          return <rect key={`${x}-${y}`} className={on ? 'px-cell' : undefined} style={on ? ({ '--d': `${delayOf(x, y)}ms`, '--w': `${waveDelay(x, y)}ms` } as CSSProperties) : undefined} x={x * STEP + 1} y={y * STEP + 1} width={3} height={3} fill={on ? color : INACTIVE} data-on={on} />;
        }),
      )}
    </svg>
  );
}

/**
 * TaskFlow mark: three cells (no tile) that climb from bottom-left to top-right,
 * brighter at each step (to do -> in progress -> done). Same geometry as public/favicon.svg.
 */
export const LOGO_CELLS = [
  { x: 3, y: 15, opacity: 0.45 },
  { x: 9, y: 9, opacity: 0.72 },
  { x: 15, y: 3, opacity: 1 },
] as const;

export function Logo({ size = 24, label, className, loop = false }: { size?: number; label?: string; className?: string; loop?: boolean }) {
  const a11y = label ? { role: 'img' as const, 'aria-label': label } : { 'aria-hidden': true as const };
  return (
    <svg {...a11y} className={`shrink-0 ${loop ? 'px-loop' : ''} ${className ?? ''}`} style={loop ? ({ '--cycle': '2200ms' } as CSSProperties) : undefined} width={size} height={size} viewBox="0 0 24 24" data-logo>
      {LOGO_CELLS.map((c, i) => <rect key={c.x} className="px-cell" style={{ '--w': `${i * 260}ms` } as CSSProperties} x={c.x} y={c.y} width="6" height="6" rx="1.5" fill="var(--color-fg)" opacity={c.opacity} />)}
    </svg>
  );
}

/** Logo + wordmark. */
export function Brand({ size = 24, className = '', loop = false }: { size?: number; className?: string; loop?: boolean }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <Logo size={size} loop={loop} />
      <span className="text-[15px] font-semibold tracking-tight">TaskFlow</span>
    </span>
  );
}

export const PRIORITY_LABEL: Record<Priority, string> = { LOW: 'Low', NORMAL: 'Normal', HIGH: 'High' };
export const STATUS_LABEL: Record<Status, string> = { BACKLOG: 'Backlog', TODO: 'To do', IN_PROGRESS: 'In progress', IN_REVIEW: 'In review', DONE: 'Done' };
export const STATUS_COLOR: Record<Status, string> = {
  BACKLOG: 'var(--color-st-backlog)', TODO: 'var(--color-st-todo)', IN_PROGRESS: 'var(--color-st-progress)',
  IN_REVIEW: 'var(--color-st-review)', DONE: 'var(--color-st-done)',
};

export function PriorityIcon({ priority, size = 14, withLabel = false }: { priority: Priority; size?: number; withLabel?: boolean }) {
  const popKey = useChangeKey(priority);
  return (
    <span className="inline-flex items-center gap-1.5">
      <PixelMark pattern={priority} size={size} color="var(--color-fg-2)" popKey={popKey} label={withLabel ? undefined : `Priority: ${PRIORITY_LABEL[priority]}`} />
      {withLabel && <span>{PRIORITY_LABEL[priority]}</span>}
    </span>
  );
}

export function StatusIcon({ status, size = 16, withLabel = false }: { status: Status; size?: number; withLabel?: boolean }) {
  const popKey = useChangeKey(status);
  return (
    <span className="inline-flex items-center gap-2">
      <PixelMark pattern={status} size={size} color={STATUS_COLOR[status]} showInactive={false} popKey={popKey} loop={status === 'IN_PROGRESS'} label={withLabel ? undefined : `Status: ${STATUS_LABEL[status]}`} />
      {withLabel && <span>{STATUS_LABEL[status]}</span>}
    </span>
  );
}

/** Project marker colour: monochrome. Projects are told apart by their initial, not by hue. */
const PROJECT_COLORS = ['#c9c9d1'];
export function projectColor(id: string): string {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PROJECT_COLORS[h % PROJECT_COLORS.length]!;
}

/** Project marker: a tinted tile with the project's initial, so projects are told apart by their initial. */
export function ProjectMarker({ id, name, size = 18 }: { id: string; name?: string; size?: number }) {
  const color = projectColor(id);
  const letter = (name?.trim()[0] ?? '').toUpperCase();
  return (
    <span
      aria-hidden="true"
      className="inline-grid shrink-0 place-items-center font-semibold leading-none"
      style={{
        width: size, height: size, borderRadius: Math.max(4, Math.round(size * 0.28)), fontSize: Math.round(size * 0.56),
        color, background: `color-mix(in srgb, ${color} 16%, transparent)`, boxShadow: `inset 0 0 0 1px color-mix(in srgb, ${color} 28%, transparent)`,
      }}
    >
      {letter || <span className="size-[40%] rounded-[2px]" style={{ background: color }} />}
    </span>
  );
}

/** Loading indicator: the three logo cells pulse in sequence (static under reduced motion). */
export function Loader({ label = 'Loading', size = 24 }: { label?: string; size?: number }) {
  return (
    <span role="status" aria-label={label} className="inline-flex" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
        {LOGO_CELLS.map((c) => <rect key={c.x} className="loader-px" x={c.x} y={c.y} width="6" height="6" rx="1.5" fill="var(--color-accent)" />)}
      </svg>
      <span className="sr-only">{label}</span>
    </span>
  );
}
