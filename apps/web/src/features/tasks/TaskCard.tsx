import { Link, useLocation } from 'react-router-dom';
import { motion } from 'motion/react';
import { useDraggable } from '@dnd-kit/core';
import { ChevronDown } from 'lucide-react';
import type { Status, TaskDto } from '@taskflow/shared';
import { PriorityIcon, PRIORITY_LABEL, StatusIcon } from '../../components/pixel.tsx';
import { Avatar } from '../../components/ui/feedback.tsx';
import { ChoiceMenu } from '../../components/ui/overlays.tsx';
import { DueDate, statusChoices } from './parts.tsx';

interface Props {
  task: TaskDto; selected: boolean; pending: boolean; onStatus: (s: Status) => void; overlay?: boolean;
}

export function TaskCardView({ task, selected, pending, onStatus, overlay }: Props) {
  const loc = useLocation();
  return (
    <motion.article
      layoutId={overlay ? undefined : `card-${task.id}`} layout={overlay ? false : 'position'}
      transition={{ type: 'spring', stiffness: 500, damping: 40, duration: 0.18 }}
      aria-busy={pending || undefined} data-testid="task-card" data-task-id={task.id}
      className={`t-hover group px-host relative flex min-h-[100px] flex-col gap-2 rounded-md border bg-raised px-3 py-2.5 ${selected ? 'border-accent/70' : 'border-line hover:border-line-strong'} ${pending ? 'opacity-70' : ''}`}
    >
      <div className="flex items-center gap-2">
        <span className="font-mono text-[11px] text-fg-3">{task.key}</span>
        <div className="grow" />
        {task.assignee && <Avatar name={task.assignee.name} />}
      </div>
      <h3 className="line-clamp-2 min-h-5 text-[13px] font-medium leading-snug">
        <Link to={`/tasks/${task.id}`} state={{ background: loc }} data-task-link className="after:absolute after:inset-0 after:content-[''] focus-visible:outline-none focus-visible:after:rounded-md focus-visible:after:outline focus-visible:after:outline-2 focus-visible:after:outline-focus">{task.title}</Link>
      </h3>
      <div className="relative z-10 mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-fg-2">
        <span className="inline-flex items-center gap-1.5"><PriorityIcon priority={task.priority} size={12} />{PRIORITY_LABEL[task.priority]}</span>
        <DueDate task={task} />
        <ChoiceMenu
          label={`Change status of ${task.key}`} choices={statusChoices} value={task.status} onChange={onStatus} disabled={pending}
          trigger={
            <button aria-label={`Status: ${statusChoices.find((c) => c.value === task.status)?.text}. Change status of ${task.key}`}
              className="t-press ml-auto inline-flex h-6 items-center gap-1 rounded-xs px-1 text-fg-3 hover:bg-selected hover:text-fg max-md:h-9 max-md:px-2">
              <StatusIcon status={task.status} size={13} /><ChevronDown size={12} aria-hidden="true" />
            </button>
          }
        />
      </div>
    </motion.article>
  );
}

export function DraggableCard(props: Props) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id: props.task.id, data: { status: props.task.status }, disabled: props.pending });
  // Keyboard/touch alternative to dragging: the status menu on each card.
  const { role: _role, tabIndex: _tab, ...rest } = attributes;
  return (
    <div ref={setNodeRef} {...rest} {...listeners} className={`touch-manipulation ${isDragging ? 'opacity-40' : ''}`}>
      <TaskCardView {...props} />
    </div>
  );
}
