import type { Prisma } from '../../generated/prisma/client.js';
import { addDays, buildFilterSpec, DUE_SOON_DAYS } from '@taskflow/shared';
import type { TaskQuery } from '@taskflow/shared';

/** Prisma `contains` passes % and _ through to LIKE; escape them so search is literal. */
export const escapeLike = (s: string) => s.replace(/[\\%_]/g, (c) => `\\${c}`);

const d = (s: string) => new Date(`${s}T00:00:00Z`);

/** Translates validated query params into a Prisma where, scoped to accessible projects. */
export function buildTaskWhere(
  q: Partial<TaskQuery>, userId: string, accessibleProjectIds: string[], today: string,
): Prisma.TaskWhereInput {
  const spec = buildFilterSpec(q);
  const and: Prisma.TaskWhereInput[] = [{ projectId: { in: accessibleProjectIds } }];
  if (spec.search) and.push({ title: { contains: escapeLike(spec.search), mode: 'insensitive' } });
  for (const f of spec.families) {
    switch (f.field) {
      case 'status': and.push({ status: { in: f.values as never[] } }); break;
      case 'priority': and.push({ priority: { in: f.values as never[] } }); break;
      case 'projectId': and.push({ projectId: { in: f.values } }); break;
      case 'assignee':
        and.push({
          OR: f.values.map((v) => (v === 'me' ? { assigneeId: userId } : v === 'none' ? { assigneeId: null } : { assigneeId: v })),
        });
        break;
      case 'due':
        and.push({
          OR: f.values.map((v): Prisma.TaskWhereInput => {
            if (v === 'overdue') return { dueDate: { lt: d(today) }, status: { not: 'DONE' } };
            if (v === 'today') return { dueDate: d(today) };
            if (v === 'week') return { dueDate: { gte: d(today), lte: d(addDays(today, DUE_SOON_DAYS)) }, status: { not: 'DONE' } };
            return { dueDate: null };
          }),
        });
        break;
    }
  }
  return { AND: and };
}
