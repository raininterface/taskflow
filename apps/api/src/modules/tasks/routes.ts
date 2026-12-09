import { Router } from 'express';
import { createTaskSchema, paginationSchema, taskQuerySchema, updateTaskSchema } from '@taskflow/shared';
import type { ActivityDto, Paginated, TaskDto } from '@taskflow/shared';
import type { Deps } from '../../app/deps.js';
import { me, requireAuth } from '../../middleware/auth.js';
import { parse } from '../../middleware/validate.js';
import { invalid, notFound } from '../../errors.js';
import { authorize, isUuid, roleIn } from '../projects/access.js';
import { buildTaskWhere } from './filters.js';
import { taskDto, taskInclude, toDate, todayFor } from './dto.js';

export function tasksRouter({ db, clock }: Deps) {
  const r = Router();
  r.use(requireAuth);

  const taskId = (v: string) => { if (!isUuid(v)) throw notFound('Task'); return v; };

  async function loadVisible(id: string, userId: string) {
    const task = await db.task.findUnique({ where: { id }, include: taskInclude });
    if (!task) throw notFound('Task');
    if ((await roleIn(db, task.projectId, userId)) === null) throw notFound('Task');
    return task;
  }

  r.get('/', async (req, res) => {
    const q = parse(taskQuerySchema, req.query);
    const userId = me(req).id;
    const memberships = await db.projectMember.findMany({ where: { userId }, select: { projectId: true } });
    const where = buildTaskWhere(q, userId, memberships.map((m) => m.projectId), todayFor(clock()));
    const [total, rows] = await Promise.all([
      db.task.count({ where }),
      db.task.findMany({
        where, include: taskInclude, orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        skip: (q.page - 1) * q.limit, take: q.limit,
      }),
    ]);
    const today = todayFor(clock());
    const body: Paginated<TaskDto> = { items: rows.map((t) => taskDto(t, today)), page: q.page, limit: q.limit, total };
    res.json(body);
  });

  r.post('/', async (req, res) => {
    const input = parse(createTaskSchema, req.body);
    const userId = me(req).id;
    await authorize(db, input.projectId, userId, 'task:write');
    if (input.assigneeId && (await roleIn(db, input.projectId, input.assigneeId)) === null) {
      throw invalid('Assignee must be a project member', { assigneeId: ['Assignee must be a project member'] });
    }
    const created = await db.$transaction(async (tx) => {
      const p = await tx.project.update({ where: { id: input.projectId }, data: { taskCounter: { increment: 1 } } });
      const t = await tx.task.create({
        data: {
          projectId: input.projectId, number: p.taskCounter, title: input.title,
          description: input.description ?? null, status: input.status, priority: input.priority,
          dueDate: toDate(input.dueDate) ?? null, labels: input.labels,
          assigneeId: input.assigneeId ?? null, createdById: userId,
        },
        include: taskInclude,
      });
      await tx.activityEvent.create({ data: { taskId: t.id, actorId: userId, type: 'CREATED', metadata: {} } });
      return t;
    });
    res.status(201).json(taskDto(created, todayFor(clock())));
  });

  r.get('/:id', async (req, res) => {
    const t = await loadVisible(taskId(req.params.id), me(req).id);
    res.json(taskDto(t, todayFor(clock())));
  });

  r.patch('/:id', async (req, res) => {
    const id = taskId(req.params.id);
    const userId = me(req).id;
    const input = parse(updateTaskSchema, req.body);
    const before = await loadVisible(id, userId);
    if (input.assigneeId && (await roleIn(db, before.projectId, input.assigneeId)) === null) {
      throw invalid('Assignee must be a project member', { assigneeId: ['Assignee must be a project member'] });
    }
    const beforeDue = before.dueDate?.toISOString().slice(0, 10) ?? null;
    const data: Record<string, unknown> = {};
    const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);
    if (input.title !== undefined && input.title !== before.title) data.title = input.title;
    if (input.description !== undefined && input.description !== before.description) data.description = input.description;
    if (input.status !== undefined && input.status !== before.status) data.status = input.status;
    if (input.priority !== undefined && input.priority !== before.priority) data.priority = input.priority;
    if (input.dueDate !== undefined && input.dueDate !== beforeDue) data.dueDate = toDate(input.dueDate);
    if (input.labels !== undefined && !same(input.labels, before.labels)) data.labels = input.labels;
    if (input.assigneeId !== undefined && input.assigneeId !== before.assigneeId) data.assigneeId = input.assigneeId;

    if (Object.keys(data).length === 0) {
      res.json(taskDto(before, todayFor(clock())));
      return;
    }
    const updated = await db.$transaction(async (tx) => {
      // Re-check membership of the new assignee inside the transaction (race with member removal).
      if (data.assigneeId) {
        const m = await tx.projectMember.findUnique({
          where: { projectId_userId: { projectId: before.projectId, userId: data.assigneeId as string } },
        });
        if (!m) throw invalid('Assignee must be a project member', { assigneeId: ['Assignee must be a project member'] });
      }
      const t = await tx.task.update({ where: { id }, data, include: taskInclude });
      const events: { type: 'STATUS_CHANGED' | 'PRIORITY_CHANGED' | 'ASSIGNEE_CHANGED'; metadata: object }[] = [];
      if ('status' in data) events.push({ type: 'STATUS_CHANGED', metadata: { from: before.status, to: t.status } });
      if ('priority' in data) events.push({ type: 'PRIORITY_CHANGED', metadata: { from: before.priority, to: t.priority } });
      if ('assigneeId' in data) {
        events.push({
          type: 'ASSIGNEE_CHANGED',
          metadata: { from: before.assignee?.name ?? null, to: t.assignee?.name ?? null, toId: t.assigneeId },
        });
      }
      if (events.length) {
        await tx.activityEvent.createMany({ data: events.map((e) => ({ taskId: id, actorId: userId, ...e })) });
      }
      return t;
    });
    res.json(taskDto(updated, todayFor(clock())));
  });

  r.delete('/:id', async (req, res) => {
    const id = taskId(req.params.id);
    await loadVisible(id, me(req).id);
    await db.task.delete({ where: { id } });
    res.status(204).end();
  });

  r.get('/:id/activity', async (req, res) => {
    const id = taskId(req.params.id);
    const { page, limit } = parse(paginationSchema, req.query);
    await loadVisible(id, me(req).id);
    const where = { taskId: id };
    const [total, rows] = await Promise.all([
      db.activityEvent.count({ where }),
      db.activityEvent.findMany({
        where, include: { actor: { select: { id: true, name: true } } },
        orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], skip: (page - 1) * limit, take: limit,
      }),
    ]);
    const items: ActivityDto[] = rows.map((e) => ({
      id: e.id, taskId: e.taskId, actor: e.actor, type: e.type,
      metadata: e.metadata as Record<string, unknown>, createdAt: e.createdAt.toISOString(),
    }));
    res.json({ items, page, limit, total } satisfies Paginated<ActivityDto>);
  });

  return r;
}
