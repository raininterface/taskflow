import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { ORIGIN, PASSWORD, NOW, login, makeApp, resetDb, seedWorld, testDb } from '../fixtures/index.ts';
import type { World } from '../fixtures/index.ts';

const db = testDb();
const app = makeApp(db);
let w: World;
beforeEach(async () => { await resetDb(db); w = await seedWorld(db); });
afterAll(() => db.$disconnect());

describe('error envelope and transport', () => {
  it('returns 400 for invalid JSON and 413 for oversized bodies', async () => {
    const bad = await request(app).post('/api/auth/login').set('Origin', ORIGIN).set('Content-Type', 'application/json').send('{not json');
    expect(bad.status).toBe(400);
    expect(bad.body.error.code).toBe('INVALID_JSON');
    const big = await request(app).post('/api/auth/login').set('Origin', ORIGIN).send({ email: 'a@b.co', password: 'x'.repeat(200_000) });
    expect(big.status).toBe(413);
  });
  it('returns the JSON 404 envelope for unknown routes and 422 with field errors', async () => {
    expect((await request(app).get('/api/nope')).body.error.code).toBe('NOT_FOUND');
    const res = await request(app).post('/api/auth/register').set('Origin', ORIGIN).send({ name: '', email: 'x', password: 'short' });
    expect(res.status).toBe(422);
    expect(Object.keys(res.body.error.fieldErrors).sort()).toEqual(['email', 'name', 'password']);
  });
  it('health reports ok', async () => {
    expect((await request(app).get('/api/health')).body).toEqual({ status: 'ok' });
  });
});

describe('sessions', () => {
  it('rejects and deletes an expired session; renews a session older than 24h (sliding expiration)', async () => {
    const s = await login(app, 'alice@example.test');
    const row = await db.session.findFirstOrThrow({ where: { userId: w.alice.id } });
    // Sliding renewal: renewedAt > 24h ago relative to the fixed clock.
    await db.session.update({ where: { id: row.id }, data: { renewedAt: new Date(NOW.getTime() - 25 * 3600_000), expiresAt: new Date(NOW.getTime() + 3600_000) } });
    const res = await s.get('/api/auth/me');
    expect(res.status).toBe(200);
    expect(res.headers['set-cookie']?.[0]).toMatch(/tf_session=/);
    const renewed = await db.session.findUniqueOrThrow({ where: { id: row.id } });
    expect(renewed.expiresAt.getTime()).toBe(NOW.getTime() + 7 * 24 * 3600_000);
    // Expired session
    await db.session.update({ where: { id: row.id }, data: { expiresAt: new Date(NOW.getTime() - 1000) } });
    expect((await s.get('/api/auth/me')).status).toBe(401);
    expect(await db.session.count({ where: { id: row.id } })).toBe(0);
  });
  it('allows signing in again while a session cookie is present (no CSRF token needed for login)', async () => {
    const s = await login(app, 'alice@example.test');
    const again = await s.agent.post('/api/auth/login').set('Origin', ORIGIN).send({ email: 'bob@example.test', password: PASSWORD });
    expect(again.status).toBe(200);
    expect(again.body.email).toBe('bob@example.test');
  });
});

describe('projects, members and tasks edge cases', () => {
  it('lists projects with pagination and counts', async () => {
    const s = await login(app, 'alice@example.test');
    const res = await s.get('/api/projects?limit=1');
    expect(res.body).toMatchObject({ page: 1, limit: 1, total: 1 });
    expect(res.body.items[0]).toMatchObject({ name: 'Alpha', role: 'ADMIN', memberCount: 2, taskCount: 6, doneCount: 1 });
  });
  it('returns 404 for malformed ids and unknown members', async () => {
    const s = await login(app, 'alice@example.test');
    expect((await s.get('/api/projects/not-a-uuid')).status).toBe(404);
    expect((await s.get('/api/tasks/not-a-uuid')).status).toBe(404);
    expect((await s.patch(`/api/projects/${w.projectA.id}/members/not-a-uuid`, { role: 'ADMIN' })).status).toBe(404);
    expect((await s.patch(`/api/projects/${w.projectA.id}/members/${w.dana.id}`, { role: 'ADMIN' })).status).toBe(404);
    expect((await s.delete(`/api/projects/${w.projectA.id}/members/${w.dana.id}`)).status).toBe(404);
  });
  it('promotes a member to admin, then the former sole admin may be demoted', async () => {
    const s = await login(app, 'alice@example.test');
    expect((await s.patch(`/api/projects/${w.projectA.id}/members/${w.bob.id}`, { role: 'ADMIN' })).body.role).toBe('ADMIN');
    expect((await s.patch(`/api/projects/${w.projectA.id}/members/${w.alice.id}`, { role: 'MEMBER' })).status).toBe(200);
  });
  it('lets a plain member leave a project and unassigns their tasks', async () => {
    const bob = await login(app, 'bob@example.test');
    expect((await bob.delete(`/api/projects/${w.projectA.id}/members/${w.bob.id}`)).status).toBe(204);
    expect((await bob.get(`/api/projects/${w.projectA.id}`)).status).toBe(404);
    expect((await db.task.findUniqueOrThrow({ where: { id: w.tasks.overdue!.id } })).assigneeId).toBeNull();
  });
  it('updates every task field, de-duplicates labels and logs priority and assignee events', async () => {
    const s = await login(app, 'alice@example.test');
    const id = w.tasks.noDue!.id;
    const res = await s.patch(`/api/tasks/${id}`, { title: ' Renamed ', description: 'Text', priority: 'HIGH', dueDate: '2026-12-10', labels: ['A', 'a', 'B'], assigneeId: w.bob.id });
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: 'Renamed', priority: 'HIGH', dueDate: '2026-12-10', labels: ['a', 'b'], overdue: false });
    const unassign = await s.patch(`/api/tasks/${id}`, { assigneeId: null, dueDate: null, description: null });
    expect(unassign.body).toMatchObject({ assigneeId: null, dueDate: null, description: null });
    const events = await s.get(`/api/tasks/${id}/activity`);
    expect(events.body.items.map((e: { type: string }) => e.type).sort()).toEqual(['ASSIGNEE_CHANGED', 'ASSIGNEE_CHANGED', 'PRIORITY_CHANGED']);
    expect((await s.patch(`/api/tasks/${id}`, {})).status).toBe(422);
    expect((await s.patch(`/api/tasks/${id}`, { dueDate: '2026-02-30' })).status).toBe(422);
  });
  it('rejects task creation outside accessible projects, with invalid data, and supports filters by assignee none and uuid', async () => {
    const s = await login(app, 'alice@example.test');
    expect((await s.post('/api/tasks', { projectId: w.projectA.id, title: '   ' })).status).toBe(422);
    expect((await s.post('/api/tasks', { projectId: w.projectB.id, title: 'x' })).status).toBe(404);
    expect((await s.get('/api/tasks?assignee=none')).body.total).toBe(4);
    expect((await s.get(`/api/tasks?assignee=${w.bob.id}&priority=HIGH,LOW`)).body.total).toBe(1);
    expect((await s.get('/api/tasks?status=NOPE')).status).toBe(422);
  });
  it('rejects profile updates without fields and with invalid values', async () => {
    const s = await login(app, 'alice@example.test');
    expect((await s.patch('/api/me', {})).status).toBe(422);
    expect((await s.patch('/api/me', { email: 'bad' })).status).toBe(422);
    expect((await s.patch(`/api/projects/${w.projectA.id}`, {})).status).toBe(422);
  });
});
