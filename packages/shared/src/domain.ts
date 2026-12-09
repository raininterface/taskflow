import type { Status, Role } from './schemas.js';

export const APP_TIMEZONE = 'Europe/Paris';
export const DUE_SOON_DAYS = 7;

/** Current calendar date (YYYY-MM-DD) in Europe/Paris for the given instant. */
export function todayInParis(now: Date): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: APP_TIMEZONE, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(now);
  return parts; // en-CA => YYYY-MM-DD
}

export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/** Overdue: dueDate strictly before today and not DONE. */
export function isOverdue(task: { dueDate: string | null; status: Status }, today: string): boolean {
  return task.dueDate !== null && task.status !== 'DONE' && task.dueDate < today;
}

/** Due soon: today..today+7 inclusive, not DONE. */
export function isDueSoon(task: { dueDate: string | null; status: Status }, today: string): boolean {
  if (task.dueDate === null || task.status === 'DONE') return false;
  return task.dueDate >= today && task.dueDate <= addDays(today, DUE_SOON_DAYS);
}

export function countByStatus(tasks: { status: Status }[]): Record<Status, number> {
  const c: Record<Status, number> = { BACKLOG: 0, TODO: 0, IN_PROGRESS: 0, IN_REVIEW: 0, DONE: 0 };
  for (const t of tasks) c[t.status] += 1;
  return c;
}

export type Action =
  | 'project:read' | 'project:update' | 'project:delete'
  | 'member:list' | 'member:manage'
  | 'task:read' | 'task:write';
export type Actor = Role | null; // null = not a member

const MATRIX: Record<Action, Role[]> = {
  'project:read': ['ADMIN', 'MEMBER'],
  'project:update': ['ADMIN'],
  'project:delete': ['ADMIN'],
  'member:list': ['ADMIN', 'MEMBER'],
  'member:manage': ['ADMIN'],
  'task:read': ['ADMIN', 'MEMBER'],
  'task:write': ['ADMIN', 'MEMBER'],
};

export function can(role: Actor, action: Action): boolean {
  return role !== null && MATRIX[action].includes(role);
}

/** Normalizes the free-text search term: trimmed; empty means no search. */
export function normalizeSearch(s: string | undefined): string | undefined {
  const t = s?.trim();
  return t ? t : undefined;
}

export interface FilterSpec {
  search?: string;
  families: { field: string; values: string[] }[];
}
/** Builds a filter spec: AND between families, OR inside a family; empty families dropped. */
export function buildFilterSpec(q: {
  search?: string; status?: string[]; priority?: string[]; projectId?: string[]; assignee?: string[]; due?: string[];
}): FilterSpec {
  const families = (['status', 'priority', 'projectId', 'assignee', 'due'] as const)
    .map((field) => ({ field, values: [...new Set(q[field] ?? [])] }))
    .filter((f) => f.values.length > 0);
  const search = normalizeSearch(q.search);
  return search ? { search: search.toLowerCase(), families } : { families };
}
