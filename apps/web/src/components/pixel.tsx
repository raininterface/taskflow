import type { Priority, Status } from '@taskflow/shared';

/** Pixel matrices. Priority and logo patterns are fixed by the brand and must not change. */
export const PATTERNS = {
  logo: ['001', '010', '100'],
  LOW: ['000', '010', '000'],
  NORMAL: ['010', '111', '010'],
  HIGH: ['111', '111', '111'],
  TODO: ['01110', '10001', '10001', '10001', '01110'],
  IN_PROGRESS: ['01110', '11001', '11001', '11001', '01110'],
  DONE: ['00001', '00011', '10110', '11100', '01000'],
} as const;
export type PatternName = keyof typeof PATTERNS;

const STEP = 5;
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
}

export function PixelMark({ pattern, size = 16, color = 'var(--color-fg)', showInactive = true, label, className }: PixelMarkProps) {
  const rows = PATTERNS[pattern];
  const n = rows.length;
  const radius = pattern === 'logo' ? 0.3 : 0;
  const a11y = label ? { role: 'img' as const, 'aria-label': label } : { 'aria-hidden': true as const };
  return (
    <svg {...a11y} className={`shrink-0 ${className ?? ''}`} width={size} height={size} viewBox={`0 0 ${n * STEP} ${n * STEP}`} data-pixel={pattern}>
      {rows.flatMap((row, y) =>
        [...row].map((v, x) => {
          const on = v === '1';
          if (!on && !showInactive) return null;
          return <rect key={`${x}-${y}`} x={x * STEP + 1} y={y * STEP + 1} width={3} height={3} rx={radius} fill={on ? color : INACTIVE} data-on={on} />;
        }),
      )}
    </svg>
  );
}

export const PRIORITY_LABEL: Record<Priority, string> = { LOW: 'Low', NORMAL: 'Normal', HIGH: 'High' };
export const STATUS_LABEL: Record<Status, string> = { TODO: 'To do', IN_PROGRESS: 'In progress', DONE: 'Done' };
export const STATUS_COLOR: Record<Status, string> = {
  TODO: 'var(--color-st-todo)', IN_PROGRESS: 'var(--color-st-progress)', DONE: 'var(--color-st-done)',
};

export function PriorityIcon({ priority, size = 15, withLabel = false }: { priority: Priority; size?: number; withLabel?: boolean }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <PixelMark pattern={priority} size={size} color="#dedede" label={withLabel ? undefined : `Priority: ${PRIORITY_LABEL[priority]}`} />
      {withLabel && <span>{PRIORITY_LABEL[priority]}</span>}
    </span>
  );
}

export function StatusIcon({ status, size = 16, withLabel = false }: { status: Status; size?: number; withLabel?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <PixelMark pattern={status} size={size} color={STATUS_COLOR[status]} showInactive={false} label={withLabel ? undefined : `Status: ${STATUS_LABEL[status]}`} />
      {withLabel && <span>{STATUS_LABEL[status]}</span>}
    </span>
  );
}

const PROJECT_COLORS = ['#7498d9', '#a181ba', '#79a58b', '#d5a45c', '#cd7070', '#6fb3b8'];
export function projectColor(id: string): string {
  let h = 0;
  for (const c of id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return PROJECT_COLORS[h % PROJECT_COLORS.length]!;
}

export function ProjectMarker({ id, size = 20 }: { id: string; size?: number }) {
  return <PixelMark pattern="logo" size={size} color={projectColor(id)} />;
}

/** Loading indicator: the three active logo pixels pulse (static under reduced motion). */
export function Loader({ label = 'Loading', size = 24 }: { label?: string; size?: number }) {
  return (
    <span role="status" aria-label={label} className="inline-flex" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox="0 0 15 15" aria-hidden="true">
        {[[11, 1], [6, 6], [1, 11]].map(([x, y], i) => (
          <rect key={i} className="loader-px" x={x} y={y} width={3} height={3} rx={0.3} fill="var(--color-fg)" />
        ))}
      </svg>
      <span className="sr-only">{label}</span>
    </span>
  );
}
