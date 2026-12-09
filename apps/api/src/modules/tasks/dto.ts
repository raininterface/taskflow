import { isOverdue, todayInParis } from '@taskflow/shared';
import type { TaskDto } from '@taskflow/shared';

export const serializeDate = (d: Date | null): string | null => (d ? d.toISOString().slice(0, 10) : null);
export const toDate = (s: string | null | undefined): Date | null | undefined =>
  s === undefined ? undefined : s === null ? null : new Date(`${s}T00:00:00Z`);

export interface TaskRow {
  id: string; number: number; projectId: string; assigneeId: string | null; title: string;
  description: string | null; status: TaskDto['status']; priority: TaskDto['priority'];
  dueDate: Date | null; labels: string[]; createdById: string; createdAt: Date; updatedAt: Date;
  project: { name: string; keyPrefix: string };
  assignee: { id: string; name: string } | null;
}

export function taskDto(t: TaskRow, today: string): TaskDto {
  const dueDate = serializeDate(t.dueDate);
  return {
    id: t.id, key: `${t.project.keyPrefix}-${t.number}`, projectId: t.projectId, projectName: t.project.name,
    assigneeId: t.assigneeId, assignee: t.assignee ? { id: t.assignee.id, name: t.assignee.name } : null,
    title: t.title, description: t.description, status: t.status, priority: t.priority,
    dueDate, labels: t.labels, overdue: isOverdue({ dueDate, status: t.status }, today),
    createdById: t.createdById, createdAt: t.createdAt.toISOString(), updatedAt: t.updatedAt.toISOString(),
  };
}
export const todayFor = (now: Date) => todayInParis(now);
export const taskInclude = {
  project: { select: { name: true, keyPrefix: true } },
  assignee: { select: { id: true, name: true } },
} as const;
