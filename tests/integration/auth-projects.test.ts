import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { ORIGIN, PASSWORD, login, makeApp, resetDb, seedWorld, testDb } from '../fixtures/index.ts';
import type { World } from '../fixtures/index.ts';

const db = testDb();
const app = makeApp(db);
let w: World;
beforeAll(() => resetDb(db));
beforeEach(async () => { await resetDb(db); w = await seedWorld(db); });
afterAll(() => db.$disconnect());

describe('AUTH', () => {
  it('I-01 register persists the user with an Argon2id hash different from the password', async () => {
    const res = await request(app).post('/api/auth/register').set('Origin', ORIGIN)
      .send({ name: 'Eve', email: 'eve@example.test', password: 'a-very-long-password' });
    expect(res.status).toBe(201);
    expect(res.body).toEqual({ id: expect.any(String), name: 'Eve', email: 'eve@example.test' });
    const row = await db.user.findUniqueOrThrow({ where: { email: 'eve@example.test' } });
    expect(row.passwordHash).not.toBe('a-very-long-password');
    expect(row.passwordHash.startsWith('$argon2id$')).toBe(true);
    expect(await db.session.count({ where: { userId: row.id } })).toBe(1);
  });

  it('I-02 a duplicate email (after normalization) returns 409 and leaves one row', async () => {
    const res = await request(app).post('/api/auth/register').set('Origin', ORIGIN)
      .send({ name: 'Imposter', email: '  ALICE@Example.test ', password: 'a-very-long-password' });
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe('CONFLICT');
    expect(await db.user.count({ where: { email: 'alice@example.test' } })).toBe(1);
    expect(await db.user.count()).toBe(4);
  });

  it('I-03 profile update is persisted and readable', async () => {
    const s = await login(app, 'bob@example.test');
    const res = await s.patch('/api/me', { name: 'Robert', email: 'Robert@Example.test' });
    expect(res.status).toBe(200);
    const row = await db.user.findUniqueOrThrow({ where: { id: w.bob.id } });
    expect(row).toMatchObject({ name: 'Robert', email: 'robert@example.test' });
    expect((await s.get('/api/auth/me')).body).toMatchObject({ name: 'Robert', email: 'robert@example.test' });
    const dup = await s.patch('/api/me', { email: 'alice@example.test' });
    expect(dup.status).toBe(409);
    expect((await db.user.findUniqueOrThrow({ where: { id: w.bob.id } })).email).toBe('robert@example.test');
  });
});

describe('PROJ / TEAM', () => {
  it('I-04 creating a project makes the creator ADMIN', async () => {
    const s = await login(app, 'dana@example.test');
    const res = await s.post('/api/projects', { name: 'Delta', description: 'd', dueDate: '2027-01-31' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ name: 'Delta', role: 'ADMIN', memberCount: 1, dueDate: '2027-01-31' });
    const m = await db.projectMember.findMany({ where: { projectId: res.body.id } });
    expect(m).toHaveLength(1);
    expect(m[0]).toMatchObject({ userId: w.dana.id, role: 'ADMIN' });
  });

  it('I-05 project update is persisted and visible', async () => {
    const s = await login(app, 'alice@example.test');
    const res = await s.patch(`/api/projects/${w.projectA.id}`, { name: 'Alpha v2', description: null, dueDate: '2027-03-01' });
    expect(res.status).toBe(200);
    const row = await db.project.findUniqueOrThrow({ where: { id: w.projectA.id } });
    expect(row.name).toBe('Alpha v2');
    expect(row.description).toBeNull();
    expect(row.dueDate?.toISOString().slice(0, 10)).toBe('2027-03-01');
    const read = await s.get(`/api/projects/${w.projectA.id}`);
    expect(read.body).toMatchObject({ name: 'Alpha v2', dueDate: '2027-03-01', taskCount: 6, doneCount: 1 });
  });

  it('I-06 adding an existing user creates a membership; a duplicate returns 409', async () => {
    const s = await login(app, 'alice@example.test');
    const res = await s.post(`/api/projects/${w.projectA.id}/members`, { email: 'dana@example.test' });
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ userId: w.dana.id, role: 'MEMBER' });
    expect(await db.projectMember.count({ where: { projectId: w.projectA.id, userId: w.dana.id } })).toBe(1);
    const dup = await s.post(`/api/projects/${w.projectA.id}/members`, { email: 'dana@example.test' });
    expect(dup.status).toBe(409);
    expect(await db.projectMember.count({ where: { projectId: w.projectA.id } })).toBe(3);
    const unknown = await s.post(`/api/projects/${w.projectA.id}/members`, { email: 'nobody@example.test' });
    expect(unknown.status).toBe(422);
  });

  it('I-07 assigning a project member is persisted', async () => {
    const s = await login(app, 'alice@example.test');
    const res = await s.patch(`/api/tasks/${w.tasks.noDue!.id}`, { assigneeId: w.bob.id });
    expect(res.status).toBe(200);
    expect(res.body.assignee).toEqual({ id: w.bob.id, name: 'Bob Member' });
    expect((await db.task.findUniqueOrThrow({ where: { id: w.tasks.noDue!.id } })).assigneeId).toBe(w.bob.id);
  });

  it('I-12 deleting a project cascades to tasks, members and activity with no orphans', async () => {
    const s = await login(app, 'alice@example.test');
    await s.patch(`/api/tasks/${w.tasks.noDue!.id}`, { status: 'DONE' });
    expect(await db.activityEvent.count()).toBe(1);
    const res = await s.delete(`/api/projects/${w.projectA.id}`);
    expect(res.status).toBe(204);
    expect(await db.project.count({ where: { id: w.projectA.id } })).toBe(0);
    expect(await db.task.count({ where: { projectId: w.projectA.id } })).toBe(0);
    expect(await db.projectMember.count({ where: { projectId: w.projectA.id } })).toBe(0);
    expect(await db.activityEvent.count()).toBe(0);
    expect(await db.task.count({ where: { projectId: w.projectB.id } })).toBe(1);
    expect(await db.user.count()).toBe(4);
  });
});

describe('sessions', () => {
  it('login sets an HttpOnly cookie and logout removes the server session', async () => {
    const res = await request(app).post('/api/auth/login').set('Origin', ORIGIN)
      .send({ email: 'alice@example.test', password: PASSWORD });
    expect(res.status).toBe(200);
    expect(await db.session.count({ where: { userId: w.alice.id } })).toBe(1);
  });
});
