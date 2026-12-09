import { Router } from 'express';
import { addDays, DUE_SOON_DAYS } from '@taskflow/shared';
import type { DashboardDto, Status } from '@taskflow/shared';
import type { Deps } from '../../app/deps.js';
import { me, requireAuth } from '../../middleware/auth.js';
import { taskDto, taskInclude, todayFor } from '../tasks/dto.js';

const d = (s: string) => new Date(`${s}T00:00:00Z`);

export function dashboardRouter({ db, clock }: Deps) {
  const r = Router();
  r.use(requireAuth);
  r.get('/', async (req, res) => {
    const userId = me(req).id;
    const today = todayFor(clock());
    const memberships = await db.projectMember.findMany({ where: { userId }, select: { projectId: true } });
    const scope = { projectId: { in: memberships.map((m) => m.projectId) } };
    const overdueWhere = { ...scope, status: { not: 'DONE' as const }, dueDate: { lt: d(today) } };
    const soonWhere = {
      ...scope, status: { not: 'DONE' as const },
      dueDate: { gte: d(today), lte: d(addDays(today, DUE_SOON_DAYS)) },
    };
    const order = [{ dueDate: 'asc' as const }, { id: 'asc' as const }];
    const [groups, overdueCount, dueSoonCount, overdue, dueSoon] = await Promise.all([
      db.task.groupBy({ by: ['status'], where: scope, _count: { _all: true } }),
      db.task.count({ where: overdueWhere }),
      db.task.count({ where: soonWhere }),
      db.task.findMany({ where: overdueWhere, include: taskInclude, orderBy: order, take: 10 }),
      db.task.findMany({ where: soonWhere, include: taskInclude, orderBy: order, take: 10 }),
    ]);
    const counts: Record<Status, number> = { BACKLOG: 0, TODO: 0, IN_PROGRESS: 0, IN_REVIEW: 0, DONE: 0 };
    for (const g of groups) counts[g.status] = g._count._all;
    const body: DashboardDto = {
      counts, total: Object.values(counts).reduce((a, b) => a + b, 0), overdueCount, dueSoonCount,
      overdue: overdue.map((t) => taskDto(t, today)), dueSoon: dueSoon.map((t) => taskDto(t, today)), today,
    };
    res.json(body);
  });
  return r;
}
