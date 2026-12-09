import type { CSSProperties } from 'react';
import { CheckSquare, Home, ListTodo, Users } from 'lucide-react';
import type { Priority, Status } from '@taskflow/shared';
import { Logo, PRIORITY_LABEL, PriorityIcon, ProjectMarker, STATUS_LABEL, StatusIcon } from '../../components/pixel.tsx';
import { Avatar } from '../../components/ui/feedback.tsx';

/* ---------- Pixel-art flowers (decorative) ---------- */

const COLORS: Record<string, string> = { P: '#ececee', V: '#b39cf5', Y: '#e3a64b', G: '#56c08a', L: '#3f9a6c' };

const FLOWERS: Record<string, string[]> = {
  daisy: [
    '..P.P.P..', '...PPP...', '.PPPYPPP.', '...PPP...', '..P.P.P..', '....G....', '....G....', '.LL.G....', '..LLG....', '....G.LL.', '....GLL..', '....G....',
  ],
  tulip: [
    '.V.V.V.', '.VVVVV.', '.VVVVV.', '..VVV..', '...G...', '.L.G...', '.LLG...', '...G.LL', '...GLL.', '...G...',
  ],
  sprout: ['LL.LL', 'LLGLL', '..G..', '..G..', '..G..', '..G..'],
  bud: ['..Y..', '.YPY.', '..Y..', '..G..', 'L.G..', 'LLG..', '..G.L', '..GLL', '..G..'],
};

const CELL = 6;

/** One pixel flower. The cells sway in a wave from the stem up; the cycle grows with the number of cells. */
function PixelFlower({ kind, delay = 0 }: { kind: keyof typeof FLOWERS; delay?: number }) {
  const rows = FLOWERS[kind]!;
  const h = rows.length;
  const w = Math.max(...rows.map((r) => r.length));
  const count = rows.join('').replace(/\./g, '').length;
  const cycle = 2600 + count * 70;
  return (
    <svg aria-hidden="true" width={w * CELL} height={h * CELL} viewBox={`0 0 ${w * CELL} ${h * CELL}`} shapeRendering="crispEdges" className="px-loop shrink-0" style={{ '--cycle': `${cycle}ms` } as CSSProperties}>
      {rows.flatMap((row, y) => [...row].map((ch, x) => ch === '.' ? null : (
        <rect
          key={`${x}-${y}`} className="px-cell" x={x * CELL} y={y * CELL} width={CELL} height={CELL} fill={COLORS[ch]}
          style={{ '--w': `${delay + Math.round(((h - 1 - y) / (h - 1)) * cycle * 0.4)}ms` } as CSSProperties}
        />
      )))}
    </svg>
  );
}

export function FlowerRow() {
  return (
    <div aria-hidden="true" className="pointer-events-none flex items-end gap-7 opacity-90">
      <PixelFlower kind="sprout" delay={200} />
      <PixelFlower kind="daisy" />
      <PixelFlower kind="bud" delay={500} />
      <PixelFlower kind="tulip" delay={300} />
      <PixelFlower kind="sprout" delay={800} />
    </div>
  );
}

/* ---------- App window mock (built from the real glyph/avatar components) ---------- */

interface Card { key: string; title: string; who: string; priority: Priority; due: string; late?: boolean }
const BOARD: { status: Status; cards: Card[] }[] = [
  { status: 'BACKLOG', cards: [{ key: 'WEB-11', title: 'Plan Q1 roadmap', who: 'Ana Lima', priority: 'LOW', due: 'Jan 08' }] },
  { status: 'TODO', cards: [
    { key: 'WEB-7', title: 'Write release notes', who: 'Bo Chen', priority: 'NORMAL', due: 'Fri' },
    { key: 'WEB-8', title: 'Book user interviews', who: 'Ana Lima', priority: 'HIGH', due: 'Mon' },
  ] },
  { status: 'IN_PROGRESS', cards: [
    { key: 'WEB-4', title: 'Fix sign-up email', who: 'Sam Ortiz', priority: 'HIGH', due: 'Yesterday', late: true },
    { key: 'WEB-5', title: 'New pricing page', who: 'Ana Lima', priority: 'NORMAL', due: 'Today' },
  ] },
  { status: 'IN_REVIEW', cards: [{ key: 'WEB-3', title: 'Onboarding checklist', who: 'Bo Chen', priority: 'NORMAL', due: 'Wed' }] },
  { status: 'DONE', cards: [{ key: 'WEB-1', title: 'Ship onboarding', who: 'Bo Chen', priority: 'HIGH', due: 'Tue' }] },
];

function MiniNav({ icon, label, active }: { icon: React.ReactNode; label: string; active?: boolean }) {
  return <div className={`flex h-7 items-center gap-2 rounded-sm px-2 text-[11px] ${active ? 'bg-selected text-fg' : 'text-fg-2'}`}><span className="grid size-3.5 place-items-center">{icon}</span>{label}</div>;
}

/** Decorative copy of the real product screen: same sidebar, top bar, columns and cards. Hidden from assistive tech. */
export function AppWindow() {
  return (
    <div aria-hidden="true" className="pointer-events-none select-none overflow-hidden rounded-xl border border-line-strong bg-canvas shadow-float" style={{ width: 1080 }}>
      <div className="flex h-[640px]">
        <aside className="flex w-[170px] shrink-0 flex-col gap-1 p-3">
          <div className="mb-3 flex items-center gap-2 pl-1"><Logo size={16} /><span className="text-[12px] font-semibold">TaskFlow</span></div>
          <MiniNav icon={<Home size={12} />} label="Overview" />
          <MiniNav icon={<CheckSquare size={12} />} label="My tasks" />
          <MiniNav icon={<ListTodo size={12} />} label="All tasks" />
          <MiniNav icon={<Users size={12} />} label="Team" />
          <div className="mb-1 mt-4 px-2 text-[10px] text-fg-3">Projects</div>
          <div className="flex h-7 items-center gap-2 rounded-sm bg-selected px-2 text-[11px]"><ProjectMarker id="w" name="Website" size={14} />Website</div>
          <div className="flex h-7 items-center gap-2 px-2 text-[11px] text-fg-2"><ProjectMarker id="a" name="API" size={14} />API</div>
        </aside>
        <div className="mt-2 flex min-w-0 flex-1 flex-col rounded-tl-lg border-l border-t border-line bg-surface">
          <div className="flex h-9 items-center border-b border-line px-4 text-[11px] text-fg-2">Projects <span className="mx-1.5 text-fg-3">/</span> <span className="font-medium text-fg">Website</span></div>
          <div className="flex items-center gap-2.5 px-5 pb-3 pt-4">
            <ProjectMarker id="w" name="Website" size={24} />
            <div><div className="text-[15px] font-semibold leading-tight">Website</div><div className="text-[10px] text-fg-2">7 tasks · 3 members</div></div>
          </div>
          <div className="flex gap-2.5 overflow-hidden px-5">
            {BOARD.map((col) => (
              <div key={col.status} className="flex w-[196px] shrink-0 flex-col gap-1.5 rounded-lg border border-line bg-white/[0.015] p-1">
                <div className="flex h-7 items-center gap-1.5 px-2 text-[11px] font-medium"><StatusIcon status={col.status} size={11} />{STATUS_LABEL[col.status]}<span className="tnum ml-auto rounded-xs bg-white/[0.06] px-1 text-[10px] text-fg-2">{col.cards.length}</span></div>
                {col.cards.map((c) => (
                  <div key={c.key} className="flex flex-col gap-1.5 rounded-md border border-line bg-raised px-2.5 py-2">
                    <div className="flex items-center"><span className="font-mono text-[9px] text-fg-3">{c.key}</span><div className="grow" /><Avatar name={c.who} size={16} /></div>
                    <div className="text-[11px] font-medium leading-snug">{c.title}</div>
                    <div className="flex items-center gap-2.5 text-[10px] text-fg-2">
                      <span className="inline-flex items-center gap-1"><PriorityIcon priority={c.priority} size={10} />{PRIORITY_LABEL[c.priority]}</span>
                      <span className={c.late ? 'text-danger' : c.due === 'Today' ? 'text-warning' : ''}>{c.due}</span>
                    </div>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
