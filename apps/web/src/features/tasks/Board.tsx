import { useCallback, useEffect, useRef, useState } from 'react';
import { DndContext, DragOverlay, MouseSensor, TouchSensor, useDroppable, useSensor, useSensors } from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { LayoutGroup } from 'motion/react';
import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp, Plus } from 'lucide-react';
import { STATUSES } from '@taskflow/shared';
import type { Status, TaskDto } from '@taskflow/shared';
import { STATUS_LABEL, StatusIcon } from '../../components/pixel.tsx';
import { Button } from '../../components/ui/button.tsx';
import { DraggableCard, TaskCardView } from './TaskCard.tsx';

function Column({ status, tasks, children, onAdd }: { status: Status; tasks: TaskDto[]; children: React.ReactNode; onAdd: () => void }) {
  const { setNodeRef, isOver } = useDroppable({ id: status });
  return (
    <section
      ref={setNodeRef} aria-label={STATUS_LABEL[status]} data-testid={`column-${status}`}
      className={`t-hover flex min-h-[160px] w-[300px] shrink-0 flex-col gap-1.5 rounded-lg border p-1 ${isOver ? 'border-accent/50 bg-accent/[0.05]' : 'border-line bg-white/[0.015]'}`}
    >
      <header className="flex h-9 items-center gap-2 px-2.5 text-[13px] font-medium">
        <StatusIcon status={status} size={14} />{STATUS_LABEL[status]}
        <span className="tnum ml-auto min-w-[22px] rounded-xs bg-white/[0.06] px-1.5 text-center text-[11px] leading-5 text-fg-2" aria-label={`${tasks.length} tasks`}>{tasks.length}</span>
      </header>
      <div className="flex flex-1 flex-col gap-1.5">{children}</div>
      <Button variant="ghost" size="sm" className="h-8 justify-start rounded-md px-2.5 text-fg-2" onClick={onAdd}><Plus size={14} aria-hidden="true" />Add task<span className="sr-only"> to {STATUS_LABEL[status]}</span></Button>
    </section>
  );
}

/** Which directions still hide content: drives the edge fades and the scroll buttons. */
function useScrollHints(ref: React.RefObject<HTMLDivElement | null>) {
  const [h, setH] = useState({ left: false, right: false, up: false, down: false });
  const measure = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const next = {
      left: el.scrollLeft > 2, right: el.scrollLeft + el.clientWidth < el.scrollWidth - 2,
      up: el.scrollTop > 2, down: el.scrollTop + el.clientHeight < el.scrollHeight - 2,
    };
    setH((p) => (p.left === next.left && p.right === next.right && p.up === next.up && p.down === next.down ? p : next));
  }, [ref]);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    measure();
    el.addEventListener('scroll', measure, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    for (const c of Array.from(el.children)) ro.observe(c);
    return () => { el.removeEventListener('scroll', measure); ro.disconnect(); };
  }, [ref, measure]);
  return h;
}

const FADE = 'pointer-events-none absolute z-10 transition-opacity duration-150 ease-out';
function ScrollButton({ dir, show, onClick, className }: { dir: 'left' | 'right' | 'up' | 'down'; show: boolean; onClick: () => void; className: string }) {
  const Icon = { left: ChevronLeft, right: ChevronRight, up: ChevronUp, down: ChevronDown }[dir];
  return (
    <button
      type="button" tabIndex={-1} aria-label={`Scroll board ${dir}`} onClick={onClick}
      className={`t-press absolute z-20 grid size-8 place-items-center rounded-full border border-line-strong bg-float text-fg-2 shadow-float transition-opacity duration-150 ease-out hover:text-fg ${show ? 'opacity-100' : 'pointer-events-none opacity-0'} ${className}`}
    >
      <Icon size={16} aria-hidden="true" />
    </button>
  );
}

export function Board({ tasks, selectedId, pendingIds, onStatus, onAdd }: {
  tasks: TaskDto[]; selectedId?: string; pendingIds: Set<string>; onStatus: (t: TaskDto, s: Status) => void; onAdd: (s: Status) => void;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
  const scroller = useRef<HTMLDivElement>(null);
  const hint = useScrollHints(scroller);
  const by = (dx: number, dy: number) => scroller.current?.scrollBy({ left: dx, top: dy, behavior: 'smooth' });
  const sensors = useSensors(
    useSensor(MouseSensor, { activationConstraint: { distance: 6 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 8 } }),
  );
  const active = tasks.find((t) => t.id === activeId);
  const onEnd = (e: DragEndEvent) => {
    setActiveId(null);
    const task = tasks.find((t) => t.id === e.active.id);
    const target = e.over?.id as Status | undefined;
    if (task && target && STATUSES.includes(target) && target !== task.status) onStatus(task, target);
  };
  return (
    <LayoutGroup>
      <DndContext sensors={sensors} onDragStart={(e: DragStartEvent) => setActiveId(String(e.active.id))} onDragEnd={onEnd} onDragCancel={() => setActiveId(null)}>
        <div className="relative -mx-8 -mb-12 min-h-0 flex-1 max-lg:-mx-6 max-md:-mx-4">
        <div ref={scroller} data-testid="board-scroll" data-board className="flex h-full items-start gap-3 overflow-auto px-8 pb-8 scroll-thin max-lg:px-6 max-md:px-4 max-md:pb-4">
          {STATUSES.map((s) => {
            const col = tasks.filter((t) => t.status === s);
            return (
              <Column key={s} status={s} tasks={col} onAdd={() => onAdd(s)}>
                {col.map((t) => (
                  <DraggableCard key={t.id} task={t} selected={t.id === selectedId} pending={pendingIds.has(t.id)} onStatus={(st) => onStatus(t, st)} />
                ))}
              </Column>
            );
          })}
        </div>
        <div aria-hidden="true" className={`${FADE} inset-y-0 right-0 w-16 bg-gradient-to-l from-surface to-transparent ${hint.right ? 'opacity-100' : 'opacity-0'}`} />
        <div aria-hidden="true" className={`${FADE} inset-y-0 left-0 w-10 bg-gradient-to-r from-surface to-transparent ${hint.left ? 'opacity-100' : 'opacity-0'}`} />
        <div aria-hidden="true" className={`${FADE} inset-x-0 top-0 h-10 bg-gradient-to-b from-surface to-transparent ${hint.up ? 'opacity-100' : 'opacity-0'}`} />
        <div aria-hidden="true" className={`${FADE} inset-x-0 bottom-0 h-16 bg-gradient-to-t from-surface to-transparent ${hint.down ? 'opacity-100' : 'opacity-0'}`} />
        <ScrollButton dir="right" show={hint.right} onClick={() => by(320, 0)} className="right-3 top-1/2 -translate-y-1/2" />
        <ScrollButton dir="left" show={hint.left} onClick={() => by(-320, 0)} className="left-3 top-1/2 -translate-y-1/2" />
        <ScrollButton dir="down" show={hint.down} onClick={() => by(0, 320)} className="bottom-3 left-1/2 -translate-x-1/2" />
        <ScrollButton dir="up" show={hint.up} onClick={() => by(0, -320)} className="left-1/2 top-3 -translate-x-1/2" />
        </div>
        <DragOverlay dropAnimation={{ duration: 180 }}>
          {active && <div className="rotate-1 cursor-grabbing shadow-float rounded-md"><TaskCardView task={active} selected={false} pending={false} onStatus={() => undefined} overlay /></div>}
        </DragOverlay>
      </DndContext>
    </LayoutGroup>
  );
}
