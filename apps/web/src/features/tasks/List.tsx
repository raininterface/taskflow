import { Link, useLocation } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { STATUSES } from '@taskflow/shared';
import type { Status, TaskDto } from '@taskflow/shared';
import { PriorityIcon, PRIORITY_LABEL, ProjectMarker, STATUS_LABEL, StatusIcon } from '../../components/pixel.tsx';
import { Avatar } from '../../components/ui/feedback.tsx';
import { ChoiceMenu } from '../../components/ui/overlays.tsx';
import { DueDate, statusChoices } from './parts.tsx';

function Row({ task, selected, pending, onStatus }: { task: TaskDto; selected: boolean; pending: boolean; onStatus: (s: Status) => void }) {
  const loc = useLocation();
  return (
    <li
      data-testid="task-row" data-task-id={task.id} aria-busy={pending || undefined}
      className={`t-hover px-host relative grid min-h-11 grid-cols-[28px_80px_minmax(0,1fr)_88px_136px_24px] items-center gap-3 border-b border-line px-3 text-[13px] last:border-b-0 max-md:min-h-14 max-md:grid-cols-[36px_minmax(0,1fr)_24px] ${selected ? 'bg-accent/[0.07]' : 'hover:bg-hover'} ${pending ? 'opacity-70' : ''}`}
    >
      <ChoiceMenu
        label={`Change status of ${task.key}`} choices={statusChoices} value={task.status} onChange={onStatus} disabled={pending}
        trigger={<button aria-label={`Status: ${STATUS_LABEL[task.status]}. Change status of ${task.key}`} className="t-press relative z-10 grid size-7 place-items-center rounded-sm hover:bg-selected max-md:size-9"><StatusIcon status={task.status} size={14} /></button>}
      />
      <span className="flex items-center gap-2 font-mono text-[11px] text-fg-3 max-md:hidden"><ProjectMarker id={task.projectId} name={task.projectName} size={14} />{task.key}</span>
      <span className="min-w-0">
        <Link to={`/tasks/${task.id}`} state={{ background: loc }} data-task-link className="block truncate rounded-xs after:absolute after:inset-0 after:content-['']">{task.title}</Link>
        <span className="mt-0.5 flex items-center gap-3 text-xs text-fg-2 md:hidden">
          <span className="flex items-center gap-1.5 font-mono text-[11px] text-fg-3"><ProjectMarker id={task.projectId} name={task.projectName} size={12} />{task.key}</span>
          <DueDate task={task} />
        </span>
      </span>
      <span className="inline-flex items-center gap-1.5 text-xs text-fg-2 max-md:hidden"><PriorityIcon priority={task.priority} size={12} />{PRIORITY_LABEL[task.priority]}</span>
      <span className="tnum text-xs text-fg-2 max-md:hidden"><DueDate task={task} /></span>
      {task.assignee ? <Avatar name={task.assignee.name} /> : <span />}
    </li>
  );
}

export function TaskList({ tasks, selectedId, pendingIds, onStatus, onAdd }: {
  tasks: TaskDto[]; selectedId?: string; pendingIds: Set<string>; onStatus: (t: TaskDto, s: Status) => void; onAdd: (s: Status) => void;
}) {
  return (
    <div className="overflow-hidden rounded-md border border-line">
      {STATUSES.map((s) => {
        const rows = tasks.filter((t) => t.status === s);
        return (
          <section key={s} aria-label={STATUS_LABEL[s]} data-testid={`group-${s}`}>
            <header className="flex h-10 items-center gap-2 border-b border-line bg-white/[0.025] px-3 text-[13px] font-medium">
              <span className="grid w-7 place-items-center"><StatusIcon status={s} size={14} /></span>{STATUS_LABEL[s]}<span className="tnum text-xs font-normal text-fg-3">{rows.length}</span>
              <button aria-label={`Add task to ${STATUS_LABEL[s]}`} onClick={() => onAdd(s)} className="t-press ml-auto grid size-7 place-items-center rounded-sm text-fg-3 hover:bg-selected hover:text-fg max-md:size-9"><Plus size={14} /></button>
            </header>
            {rows.length > 0 && (
              <ul>{rows.map((t) => <Row key={t.id} task={t} selected={t.id === selectedId} pending={pendingIds.has(t.id)} onStatus={(st) => onStatus(t, st)} />)}</ul>
            )}
          </section>
        );
      })}
    </div>
  );
}
