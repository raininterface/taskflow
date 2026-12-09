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
      className={`flex min-h-[320px] min-w-[260px] flex-col gap-2 rounded-md border p-2 ${isOver ? 'border-focus/60 bg-[#161a22]' : 'border-line bg-[#141414]'}`}
    >
      <header className="flex items-center gap-2 px-1.5 pb-1.5 pt-1 text-[13px] font-medium">
        <StatusIcon status={status} size={17} />{STATUS_LABEL[status]}
        <span className="ml-auto min-w-[22px] rounded-xs bg-[#262626] px-1.5 text-center text-[11px] text-fg-2" aria-label={`${tasks.length} tasks`}>{tasks.length}</span>
      </header>
      <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto scroll-thin">{children}</div>
      <Button variant="ghost" size="sm" className="justify-start text-fg-3" onClick={onAdd}><Plus size={14} aria-hidden="true" />Add task<span className="sr-only"> to {STATUS_LABEL[status]}</span></Button>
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
        <div className="relative grid min-h-[480px] grid-cols-3 gap-2.5 max-[1023px]:grid-cols-[repeat(3,minmax(260px,1fr))] max-[1023px]:overflow-x-auto">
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
          {active && <div className="rotate-1 cursor-grabbing"><TaskCardView task={active} selected={false} pending={false} onStatus={() => undefined} overlay /></div>}
        </DragOverlay>
      </DndContext>
    </LayoutGroup>
  );
}
