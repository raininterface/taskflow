import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import { login, makeApp, resetDb, seedWorld, testDb } from '../fixtures/index.ts';
import type { World } from '../fixtures/index.ts';

const db = testDb();
const app = makeApp(db);
let w: World;
beforeEach(async () => { await resetDb(db); w = await seedWorld(db); });
afterAll(() => db.$disconnect());

const titles = (res: { body: { items: { title: string }[] } }) => res.body.items.map((t) => t.title).sort();

describe('TASK', () => {
  it('I-08 creates a task with defaults and no description', async () => {
    const s = await login(app, 'alice@example.test');
    const res = await s.post('/api/tasks', { projectId: w.projectA.id, title: '  New thing  ' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: 'New thing', description: null, status: 'TODO', priority: 'NORMAL', dueDate: null, labels: [],
      assigneeId: null, key: 'ALP-7', overdue: false,
    });
    const row = await db.task.findUniqueOrThrow({ where: { id: res.body.id } });
    expect(row).toMatchObject({ createdById: w.alice.id, status: 'TODO', priority: 'NORMAL', number: 7 });
    const events = await db.activityEvent.findMany({ where: { taskId: row.id } });
    expect(events.map((e) => e.type)).toEqual(['CREATED']);
  });

  it('I-09 status patch updates updatedAt and logs one event; a no-op logs nothing', async () => {
    const s = await login(app, 'alice@example.test');
    const id = w.tasks.noDue!.id;
    const before = await db.task.findUniqueOrThrow({ where: { id } });
    const res = await s.patch(`/api/tasks/${id}`, { status: 'IN_PROGRESS' });
    expect(res.status).toBe(200);
    const after = await db.task.findUniqueOrThrow({ where: { id } });
    expect(after.status).toBe('IN_PROGRESS');
    expect(after.updatedAt.getTime()).toBeGreaterThan(before.updatedAt.getTime());
    const events = await db.activityEvent.findMany({ where: { taskId: id } });
    expect(events).toHaveLength(1);
    expect(events[0]).toMatchObject({ type: 'STATUS_CHANGED', actorId: w.alice.id, metadata: { from: 'TODO', to: 'IN_PROGRESS' } });

    const noop = await s.patch(`/api/tasks/${id}`, { status: 'IN_PROGRESS', priority: 'NORMAL' });
    expect(noop.status).toBe(200);
    expect(await db.activityEvent.count({ where: { taskId: id } })).toBe(1);
    expect((await db.task.findUniqueOrThrow({ where: { id } })).updatedAt.getTime()).toBe(after.updatedAt.getTime());

    const act = await s.get(`/api/tasks/${id}/activity`);
    expect(act.body.total).toBe(1);
    expect(act.body.items[0]).toMatchObject({ type: 'STATUS_CHANGED', actor: { id: w.alice.id } });
  });

  it('I-10 combined filters return the exact expected set', async () => {
    const s = await login(app, 'alice@example.test');
    const all = await s.get('/api/tasks');
    expect(all.body.total).toBe(6); // project B excluded
    expect(titles(await s.get('/api/tasks?search=LOGIN'))).toEqual(['Fix Login bug']);
    expect(titles(await s.get('/api/tasks?status=TODO,IN_PROGRESS&priority=HIGH'))).toEqual(['Fix Login bug']);
    expect(titles(await s.get(`/api/tasks?projectId=${w.projectA.id}&assignee=${w.bob.id}&due=overdue`))).toEqual(['Fix Login bug']);
    expect(titles(await s.get('/api/tasks?assignee=me'))).toEqual(['Write docs']);
    expect(titles(await s.get('/api/tasks?due=today'))).toEqual(['Write docs']);
    expect(titles(await s.get('/api/tasks?due=week'))).toEqual(['Release checklist', 'Write docs']);
    expect(titles(await s.get('/api/tasks?due=none'))).toEqual(['Someday task']);
    expect(titles(await s.get('/api/tasks?status=DONE,IN_PROGRESS'))).toEqual(['Old finished task', 'Write docs']);
    const empty = await s.get('/api/tasks?search=login&status=DONE');
    expect(empty.body).toMatchObject({ items: [], total: 0 });
    const page = await s.get('/api/tasks?limit=2&page=2');
    expect(page.body.items).toHaveLength(2);
    expect((await s.get('/api/tasks?limit=101')).status).toBe(422);
  });

  it('I-11 dashboard aggregates are recomputed after a mutation and exclude other projects', async () => {
    const s = await login(app, 'alice@example.test');
    const first = (await s.get('/api/dashboard')).body;
    expect(first.counts).toEqual({ BACKLOG: 0, TODO: 4, IN_PROGRESS: 1, IN_REVIEW: 0, DONE: 1 });
    expect(first).toMatchObject({ total: 6, overdueCount: 1, dueSoonCount: 2, today: '2026-12-09' });
    await s.patch(`/api/tasks/${w.tasks.overdue!.id}`, { status: 'DONE' });
    const created = await s.post('/api/tasks', { projectId: w.projectA.id, title: 'Late', dueDate: '2026-12-01' });
    expect(created.body.overdue).toBe(true);
    const second = (await s.get('/api/dashboard')).body;
    expect(second.counts).toEqual({ BACKLOG: 0, TODO: 4, IN_PROGRESS: 1, IN_REVIEW: 0, DONE: 2 });
    expect(second.overdueCount).toBe(1);
    expect(second.overdue.map((t: { title: string }) => t.title)).toEqual(['Late']);
    const charlie = await login(app, 'charlie@example.test');
    expect((await charlie.get('/api/dashboard')).body).toMatchObject({ total: 1, overdueCount: 1 });
  });
});
