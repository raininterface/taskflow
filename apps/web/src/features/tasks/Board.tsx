import { useState } from 'react';
import { DndContext, DragOverlay, MouseSensor, TouchSensor, useDroppable, useSensor, useSensors } from '@dnd-kit/core';
import type { DragEndEvent, DragStartEvent } from '@dnd-kit/core';
import { LayoutGroup } from 'motion/react';
import { Plus } from 'lucide-react';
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

export function Board({ tasks, selectedId, pendingIds, onStatus, onAdd }: {
  tasks: TaskDto[]; selectedId?: string; pendingIds: Set<string>; onStatus: (t: TaskDto, s: Status) => void; onAdd: (s: Status) => void;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);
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
        <div data-testid="board-scroll" data-board className="relative -mx-8 -mb-12 flex min-h-0 flex-1 items-start gap-3 overflow-auto px-8 pb-8 scroll-thin max-lg:-mx-6 max-lg:px-6 max-md:-mx-4 max-md:-mb-12 max-md:px-4 max-md:pb-4">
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
        <DragOverlay dropAnimation={{ duration: 180 }}>
          {active && <div className="rotate-1 cursor-grabbing shadow-float rounded-md"><TaskCardView task={active} selected={false} pending={false} onStatus={() => undefined} overlay /></div>}
        </DragOverlay>
      </DndContext>
    </LayoutGroup>
  );
}
