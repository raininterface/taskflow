import { Router } from 'express';
import {
  addMemberSchema, createProjectSchema, paginationSchema, updateMemberSchema, updateProjectSchema,
} from '@taskflow/shared';
import type { MemberDto, ProjectDto, Role } from '@taskflow/shared';
import type { Deps } from '../../app/deps.js';
import { me, requireAuth } from '../../middleware/auth.js';
import { parse } from '../../middleware/validate.js';
import { conflict, invalid, notFound } from '../../errors.js';
import { authorize, isUuid } from './access.js';
import { serializeDate, toDate } from '../tasks/dto.js';

const SERIALIZABLE = { isolationLevel: 'Serializable' as const };

function keyPrefix(name: string) {
  const p = name.replace(/[^a-zA-Z0-9]/g, '').slice(0, 3).toUpperCase();
  return p || 'TSK';
}

export function projectsRouter({ db }: Deps) {
  const r = Router();
  r.use(requireAuth);

  const toDto = (
    p: { id: string; name: string; description: string | null; dueDate: Date | null; createdAt: Date; updatedAt: Date },
    role: Role, memberCount: number, taskCount: number, doneCount: number,
  ): ProjectDto => ({
    id: p.id, name: p.name, description: p.description, dueDate: serializeDate(p.dueDate),
    createdAt: p.createdAt.toISOString(), updatedAt: p.updatedAt.toISOString(),
    role, memberCount, taskCount, doneCount,
  });

  async function loadDto(projectId: string, userId: string): Promise<ProjectDto> {
    const m = await db.projectMember.findUnique({
      where: { projectId_userId: { projectId, userId } },
      include: { project: { include: { _count: { select: { members: true, tasks: true } } } } },
    });
    if (!m) throw notFound('Project');
    const done = await db.task.count({ where: { projectId, status: 'DONE' } });
    return toDto(m.project, m.role, m.project._count.members, m.project._count.tasks, done);
  }

  r.get('/', async (req, res) => {
    const { page, limit } = parse(paginationSchema, req.query);
    const userId = me(req).id;
    const where = { userId };
    const [total, memberships] = await Promise.all([
      db.projectMember.count({ where }),
      db.projectMember.findMany({
        where, orderBy: [{ project: { createdAt: 'asc' } }, { projectId: 'asc' }],
        skip: (page - 1) * limit, take: limit,
        include: { project: { include: { _count: { select: { members: true, tasks: true } } } } },
      }),
    ]);
    const ids = memberships.map((m) => m.projectId);
    const done = await db.task.groupBy({
      by: ['projectId'], where: { projectId: { in: ids }, status: 'DONE' }, _count: { _all: true },
    });
    const doneMap = new Map(done.map((d) => [d.projectId, d._count._all]));
    res.json({
      items: memberships.map((m) =>
        toDto(m.project, m.role, m.project._count.members, m.project._count.tasks, doneMap.get(m.projectId) ?? 0)),
      page, limit, total,
    });
  });

  r.post('/', async (req, res) => {
    const input = parse(createProjectSchema, req.body);
    const project = await db.project.create({
      data: {
        name: input.name, description: input.description ?? null, dueDate: toDate(input.dueDate),
        keyPrefix: keyPrefix(input.name),
        members: { create: { userId: me(req).id, role: 'ADMIN' } },
      },
    });
    res.status(201).json(await loadDto(project.id, me(req).id));
  });

  const projectId = (v: string) => { if (!isUuid(v)) throw notFound('Project'); return v; };

  r.get('/:id', async (req, res) => {
    res.json(await loadDto(projectId(req.params.id), me(req).id));
  });

  r.patch('/:id', async (req, res) => {
    const id = projectId(req.params.id);
    await authorize(db, id, me(req).id, 'project:update');
    const input = parse(updateProjectSchema, req.body);
    await db.project.update({
      where: { id },
      data: {
        name: input.name, description: input.description,
        dueDate: input.dueDate === undefined ? undefined : toDate(input.dueDate),
      },
    });
    res.json(await loadDto(id, me(req).id));
  });

  r.delete('/:id', async (req, res) => {
    const id = projectId(req.params.id);
    await authorize(db, id, me(req).id, 'project:delete');
    await db.project.delete({ where: { id } }); // FK cascade: members, tasks, activity
    res.status(204).end();
  });

  // ---- members ----
  const memberDto = (m: { userId: string; role: Role; createdAt: Date; user: { name: string; email: string } }): MemberDto => ({
    userId: m.userId, name: m.user.name, email: m.user.email, role: m.role, createdAt: m.createdAt.toISOString(),
  });

  r.get('/:id/members', async (req, res) => {
    const id = projectId(req.params.id);
    await authorize(db, id, me(req).id, 'member:list');
    const members = await db.projectMember.findMany({
      where: { projectId: id }, include: { user: true }, orderBy: [{ createdAt: 'asc' }, { userId: 'asc' }],
    });
    res.json({ items: members.map(memberDto) });
  });

  r.post('/:id/members', async (req, res) => {
    const id = projectId(req.params.id);
    await authorize(db, id, me(req).id, 'member:manage');
    const input = parse(addMemberSchema, req.body);
    const user = await db.user.findUnique({ where: { email: input.email } });
    if (!user) throw invalid('No account with this email', { email: ['No account with this email'] });
    try {
      const m = await db.projectMember.create({
        data: { projectId: id, userId: user.id, role: input.role }, include: { user: true },
      });
      res.status(201).json(memberDto(m));
    } catch (e) {
      if ((e as { code?: string }).code === 'P2002') throw conflict('User is already a member', { email: ['Already a member'] });
      throw e;
    }
  });

  r.patch('/:id/members/:userId', async (req, res) => {
    const id = projectId(req.params.id);
    await authorize(db, id, me(req).id, 'member:manage');
    const { role } = parse(updateMemberSchema, req.body);
    const target = req.params.userId;
    if (!isUuid(target)) throw notFound('Member');
    const updated = await db.$transaction(async (tx) => {
      const current = await tx.projectMember.findUnique({
        where: { projectId_userId: { projectId: id, userId: target } }, include: { user: true },
      });
      if (!current) throw notFound('Member');
      if (current.role === 'ADMIN' && role !== 'ADMIN') {
        const admins = await tx.projectMember.count({ where: { projectId: id, role: 'ADMIN' } });
        if (admins <= 1) throw conflict('A project needs at least one admin');
      }
      return tx.projectMember.update({
        where: { projectId_userId: { projectId: id, userId: target } }, data: { role }, include: { user: true },
      });
    }, SERIALIZABLE);
    res.json(memberDto(updated));
  });

  r.delete('/:id/members/:userId', async (req, res) => {
    const id = projectId(req.params.id);
    const target = req.params.userId;
    if (!isUuid(target)) throw notFound('Member');
    // Admins manage everyone; any member may leave on their own.
    if (target !== me(req).id) await authorize(db, id, me(req).id, 'member:manage');
    else await authorize(db, id, me(req).id, 'project:read');
    await db.$transaction(async (tx) => {
      const current = await tx.projectMember.findUnique({
        where: { projectId_userId: { projectId: id, userId: target } },
      });
      if (!current) throw notFound('Member');
      if (current.role === 'ADMIN') {
        const admins = await tx.projectMember.count({ where: { projectId: id, role: 'ADMIN' } });
        if (admins <= 1) throw conflict('A project needs at least one admin');
      }
      await tx.task.updateMany({ where: { projectId: id, assigneeId: target }, data: { assigneeId: null } });
      await tx.projectMember.delete({ where: { projectId_userId: { projectId: id, userId: target } } });
    }, SERIALIZABLE);
    res.status(204).end();
  });

  return r;
}
