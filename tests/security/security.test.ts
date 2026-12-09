import { afterAll, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { ORIGIN, PASSWORD, login, makeApp, resetDb, seedWorld, testDb } from '../fixtures/index.ts';
import type { World } from '../fixtures/index.ts';

const db = testDb();
const app = makeApp(db);
let w: World;
beforeEach(async () => { await resetDb(db); w = await seedWorld(db); });
afterAll(() => db.$disconnect());

const snapshot = async () => ({
  tasks: await db.task.findMany({ orderBy: { id: 'asc' } }),
  members: await db.projectMember.findMany({ orderBy: [{ projectId: 'asc' }, { userId: 'asc' }] }),
  events: await db.activityEvent.count(),
});

describe('SEC-01 isolation and authentication', () => {
  it('S-01 GET /tasks without a session returns 401', async () => {
    const res = await request(app).get('/api/tasks');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('UNAUTHENTICATED');
    for (const url of ['/api/projects', '/api/dashboard', '/api/auth/me']) {
      expect((await request(app).get(url)).status, url).toBe(401);
    }
  });

  it('S-02 an outsider reading another project task gets 404 with no data leak', async () => {
    const charlie = await login(app, 'charlie@example.test');
    const res = await charlie.get(`/api/tasks/${w.tasks.overdue!.id}`);
    expect(res.status).toBe(404);
    expect(JSON.stringify(res.body)).not.toContain('Fix Login');
    const unknown = await charlie.get('/api/tasks/00000000-0000-4000-8000-000000000000');
    expect(unknown.status).toBe(404);
    expect(unknown.body).toEqual({ error: { code: 'NOT_FOUND', message: 'Task not found' } });
    expect((await charlie.get(`/api/projects/${w.projectA.id}`)).status).toBe(404);
    expect((await charlie.get(`/api/tasks/${w.tasks.overdue!.id}/activity`)).status).toBe(404);
    const list = await charlie.get('/api/tasks');
    expect(list.body.items.map((t: { title: string }) => t.title)).toEqual(['Secret Bravo task']);
  });

  it('S-03 an outsider cannot PATCH or DELETE another project task; DB unchanged', async () => {
    const charlie = await login(app, 'charlie@example.test');
    const before = await snapshot();
    const id = w.tasks.overdue!.id;
    expect((await charlie.patch(`/api/tasks/${id}`, { title: 'Hacked', status: 'DONE' })).status).toBe(404);
    expect((await charlie.delete(`/api/tasks/${id}`)).status).toBe(404);
    expect((await charlie.post('/api/tasks', { projectId: w.projectA.id, title: 'Injected' })).status).toBe(404);
    expect((await charlie.patch(`/api/projects/${w.projectA.id}`, { name: 'Hacked' })).status).toBe(404);
    expect((await charlie.delete(`/api/projects/${w.projectA.id}`)).status).toBe(404);
    expect(await snapshot()).toEqual(before);
    expect((await db.project.findUniqueOrThrow({ where: { id: w.projectA.id } })).name).toBe('Alpha');
  });

  it('S-11 injection payloads in search and params do not bypass filters or membership', async () => {
    const alice = await login(app, 'alice@example.test');
    const payloads = ["' OR '1'='1", "'; DROP TABLE \"Task\"; --", '%', '_', '*', '\\'];
    for (const p of payloads) {
      const res = await alice.get(`/api/tasks?search=${encodeURIComponent(p)}`);
      expect(res.status, p).toBe(200);
      expect(res.body.total, p).toBe(0);
    }
    const viaProject = await alice.get(`/api/tasks?projectId=${w.projectB.id}`);
    expect(viaProject.body.total).toBe(0); // Bravo is not accessible to Alice
    expect((await alice.get("/api/tasks?projectId=' OR 1=1")).status).toBe(422);
    expect((await alice.get("/api/tasks/1' OR '1'='1")).status).toBe(404);
    expect(await db.task.count()).toBe(7);
  });
});

describe('TEAM authorization', () => {
  it('S-04 a plain member cannot add or remove members (403)', async () => {
    const bob = await login(app, 'bob@example.test');
    const before = await snapshot();
    const add = await bob.post(`/api/projects/${w.projectA.id}/members`, { email: 'dana@example.test' });
    expect(add.status).toBe(403);
    expect((await bob.delete(`/api/projects/${w.projectA.id}/members/${w.alice.id}`)).status).toBe(403);
    expect((await bob.patch(`/api/projects/${w.projectA.id}/members/${w.bob.id}`, { role: 'ADMIN' })).status).toBe(403);
    expect((await bob.patch(`/api/projects/${w.projectA.id}`, { name: 'Mine now' })).status).toBe(403);
    expect((await bob.delete(`/api/projects/${w.projectA.id}`)).status).toBe(403);
    expect(await snapshot()).toEqual(before);
  });

  it('S-05 assigning to a non-member returns 422 and leaves the DB unchanged', async () => {
    const alice = await login(app, 'alice@example.test');
    const before = await snapshot();
    const res = await alice.patch(`/api/tasks/${w.tasks.noDue!.id}`, { assigneeId: w.charlie.id });
    expect(res.status).toBe(422);
    expect(res.body.error.fieldErrors.assigneeId).toBeDefined();
    const create = await alice.post('/api/tasks', { projectId: w.projectA.id, title: 'x', assigneeId: w.charlie.id });
    expect(create.status).toBe(422);
    expect(await snapshot()).toEqual(before);
  });

  it('S-06 the last admin cannot be demoted or removed (409); removing a member unassigns their tasks', async () => {
    const alice = await login(app, 'alice@example.test');
    expect((await alice.patch(`/api/projects/${w.projectA.id}/members/${w.alice.id}`, { role: 'MEMBER' })).status).toBe(409);
    expect((await alice.delete(`/api/projects/${w.projectA.id}/members/${w.alice.id}`)).status).toBe(409);
    expect((await db.projectMember.findUniqueOrThrow({
      where: { projectId_userId: { projectId: w.projectA.id, userId: w.alice.id } },
    })).role).toBe('ADMIN');
    expect((await alice.delete(`/api/projects/${w.projectA.id}/members/${w.bob.id}`)).status).toBe(204);
    expect((await db.task.findUniqueOrThrow({ where: { id: w.tasks.overdue!.id } })).assigneeId).toBeNull();
  });
});

describe('SEC-01 sessions and transport', () => {
  it('S-07 mutations without CSRF token or with a foreign Origin return 403', async () => {
    const alice = await login(app, 'alice@example.test');
    const before = await snapshot();
    const body = { projectId: w.projectA.id, title: 'CSRF' };
    const noToken = await alice.agent.post('/api/tasks').set('Origin', ORIGIN).send(body);
    expect(noToken.status).toBe(403);
    const badToken = await alice.agent.post('/api/tasks').set('Origin', ORIGIN).set('X-CSRF-Token', 'nope').send(body);
    expect(badToken.status).toBe(403);
    const evil = await alice.agent.post('/api/tasks').set('Origin', 'https://evil.example').set('X-CSRF-Token', alice.csrf).send(body);
    expect(evil.status).toBe(403);
    const foreignLogin = await request(app).post('/api/auth/login').set('Origin', 'https://evil.example')
      .send({ email: 'alice@example.test', password: PASSWORD });
    expect(foreignLogin.status).toBe(403);
    expect(await snapshot()).toEqual(before);
  });

  it('S-08 replaying the cookie after logout returns 401', async () => {
    const res = await request(app).post('/api/auth/login').set('Origin', ORIGIN).send({ email: 'alice@example.test', password: PASSWORD });
    const cookie = (res.headers['set-cookie'] as unknown as string[]).map((c) => c.split(';')[0]!).join('; ');
    const csrf = (await request(app).get('/api/auth/csrf').set('Cookie', cookie)).body.csrfToken as string;
    expect((await request(app).get('/api/auth/me').set('Cookie', cookie)).status).toBe(200);
    const out = await request(app).post('/api/auth/logout').set('Cookie', cookie).set('Origin', ORIGIN).set('X-CSRF-Token', csrf);
    expect(out.status).toBe(204);
    expect((await request(app).get('/api/auth/me').set('Cookie', cookie)).status).toBe(401);
    expect(await db.session.count({ where: { userId: w.alice.id } })).toBe(0);
  });

  it('S-09 production cookie is HttpOnly, SameSite=Lax, Secure; DTOs leak no hash or token', async () => {
    const prod = makeApp(db, { secureCookies: true, nodeEnv: 'production' });
    const res = await request(prod).post('/api/auth/login').set('Origin', ORIGIN).send({ email: 'alice@example.test', password: PASSWORD });
    const cookie = (res.headers['set-cookie'] as unknown as string[])[0]!;
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Secure/i);
    expect(cookie).toMatch(/Max-Age=604800/);
    const stored = await db.session.findFirstOrThrow({ where: { userId: w.alice.id } });
    expect(cookie).not.toContain(stored.tokenHash);
    const alice = await login(app, 'alice@example.test');
    const dtos = JSON.stringify([
      res.body, (await alice.get('/api/auth/me')).body, (await alice.get('/api/projects')).body,
      (await alice.get(`/api/projects/${w.projectA.id}/members`)).body, (await alice.get('/api/tasks')).body,
      (await alice.get('/api/dashboard')).body,
    ]);
    for (const secret of ['passwordHash', '$argon2', 'tokenHash', 'csrfToken']) expect(dtos).not.toContain(secret);
    expect(res.headers['x-content-type-options']).toBe('nosniff');
    expect(res.headers['x-powered-by']).toBeUndefined();
  });

  it('S-10 a stored XSS payload is returned verbatim as JSON text, never as HTML', async () => {
    const alice = await login(app, 'alice@example.test');
    const payload = '<img src=x onerror=alert(1)><script>alert(2)</script>';
    const created = await alice.post('/api/tasks', { projectId: w.projectA.id, title: payload, description: payload, labels: ['<b>x</b>'] });
    expect(created.status).toBe(201);
    const read = await alice.get(`/api/tasks/${created.body.id}`);
    expect(read.headers['content-type']).toMatch(/application\/json/);
    expect(read.headers['x-content-type-options']).toBe('nosniff');
    expect(read.body.title).toBe(payload);
    expect(read.body.labels).toEqual(['<b>x</b>']);
  });

  it('S-12 excessive login attempts return 429 and errors do not reveal whether the account exists', async () => {
    const limited = makeApp(db, { rateLimit: { loginMax: 3, registerMax: 10, windowMs: 60_000 } });
    const attempt = (email: string) => request(limited).post('/api/auth/login').set('Origin', ORIGIN).send({ email, password: 'wrong-password-123' });
    const known = await attempt('alice@example.test');
    const unknown = await attempt('ghost@example.test');
    expect(known.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(known.body).toEqual(unknown.body);
    expect(known.body.error.message).toBe('Invalid email or password');
    await attempt('alice@example.test');
    const blocked = await attempt('alice@example.test');
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe('RATE_LIMITED');
    // Even the correct password is refused while limited; no session is created.
    const correct = await request(limited).post('/api/auth/login').set('Origin', ORIGIN).send({ email: 'alice@example.test', password: PASSWORD });
    expect(correct.status).toBe(429);
    expect(await db.session.count()).toBe(0);
  });
});
