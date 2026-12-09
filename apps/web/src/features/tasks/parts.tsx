import { Calendar } from 'lucide-react';
import type { Status, TaskDto } from '@taskflow/shared';
import { STATUSES } from '@taskflow/shared';
import { STATUS_LABEL, StatusIcon } from '../../components/pixel.tsx';
import type { Choice } from '../../components/ui/overlays.tsx';
import { formatDate } from '../../lib/format.ts';

export const statusChoices: Choice<Status>[] = STATUSES.map((s) => ({
  value: s, text: STATUS_LABEL[s], label: <StatusIcon status={s} size={14} withLabel />,
}));

export function DueDate({ task }: { task: Pick<TaskDto, 'dueDate' | 'overdue'> }) {
  if (!task.dueDate) return null;
  return (
    <span className={`inline-flex items-center gap-1.5 ${task.overdue ? 'text-danger' : ''}`} data-overdue={task.overdue || undefined}>
      <Calendar size={14} aria-hidden="true" />
      <time dateTime={task.dueDate}>{formatDate(task.dueDate)}</time>
      {task.overdue && <span className="text-[11px] font-medium uppercase tracking-wide">Overdue</span>}
    </span>
  );
}
