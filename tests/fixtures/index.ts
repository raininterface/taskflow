import argon2 from 'argon2';
import request from 'supertest';
import type { Express } from 'express';
import { testDatabaseUrl } from '../../apps/api/src/config/index.ts';
import { loadConfig } from '../../apps/api/src/config/index.ts';
import type { Config } from '../../apps/api/src/config/index.ts';
import { createPrisma } from '../../apps/api/src/db/client.ts';
import type { Db } from '../../apps/api/src/db/client.ts';
import { createApp } from '../../apps/api/src/app/createApp.ts';

/** Fixed clock: 2026-12-09 10:00 Europe/Paris. */
export const NOW = new Date('2026-12-09T09:00:00Z');
export const TODAY = '2026-12-09';
export const PASSWORD = 'correct-horse-battery';
export const ORIGIN = 'http://localhost:5173';

// Cheap Argon2id parameters for fixtures only; production hashing uses defaults.
const FAST = { type: argon2.argon2id, memoryCost: 1024, timeCost: 1, parallelism: 1 } as const;

export function testDb(): Db {
  return createPrisma(testDatabaseUrl());
}

export function makeApp(db: Db, overrides: Partial<Config> = {}, now: Date = NOW): Express {
  const config = { ...loadConfig({ NODE_ENV: 'test', DATABASE_URL: testDatabaseUrl(), WEB_ORIGIN: ORIGIN }), ...overrides };
  return createApp({ db, config, clock: () => now });
}

export async function resetDb(db: Db) {
  await db.$executeRawUnsafe(
    'TRUNCATE "ActivityEvent","Task","ProjectMember","Project","Session","User" RESTART IDENTITY CASCADE',
  );
}

export async function createUser(db: Db, name: string, email: string) {
  return db.user.create({ data: { name, email, passwordHash: await argon2.hash(PASSWORD, FAST) } });
}

export interface World {
  alice: { id: string }; bob: { id: string }; charlie: { id: string }; dana: { id: string };
  projectA: { id: string }; projectB: { id: string };
  tasks: Record<string, { id: string }>;
}

const d = (s: string) => new Date(`${s}T00:00:00Z`);

/** Alice admin of A, Bob member of A, Charlie admin of B, Dana outsider. Dates relative to 2026-12-09. */
export async function seedWorld(db: Db): Promise<World> {
  const [alice, bob, charlie, dana] = await Promise.all([
    createUser(db, 'Alice Admin', 'alice@example.test'),
    createUser(db, 'Bob Member', 'bob@example.test'),
    createUser(db, 'Charlie Other', 'charlie@example.test'),
    createUser(db, 'Dana Outsider', 'dana@example.test'),
  ]);
  const projectA = await db.project.create({
    data: {
      name: 'Alpha', keyPrefix: 'ALP', description: 'Project A',
      members: { create: [{ userId: alice.id, role: 'ADMIN' }, { userId: bob.id, role: 'MEMBER' }] },
    },
  });
  const projectB = await db.project.create({
    data: { name: 'Bravo', keyPrefix: 'BRA', members: { create: [{ userId: charlie.id, role: 'ADMIN' }] } },
  });
  const mk = async (
    key: string, projectId: string, n: number, title: string,
    o: { status?: 'TODO' | 'IN_PROGRESS' | 'DONE'; priority?: 'LOW' | 'NORMAL' | 'HIGH'; due?: string; labels?: string[]; assigneeId?: string; by: string },
  ) => {
    const t = await db.task.create({
      data: {
        projectId, number: n, title, status: o.status ?? 'TODO', priority: o.priority ?? 'NORMAL',
        dueDate: o.due ? d(o.due) : null, labels: o.labels ?? [], assigneeId: o.assigneeId ?? null, createdById: o.by,
      },
    });
    return [key, { id: t.id }] as const;
  };
  const entries = await Promise.all([
    mk('overdue', projectA.id, 1, 'Fix Login bug', { due: '2026-12-08', priority: 'HIGH', labels: ['auth'], assigneeId: bob.id, by: alice.id }),
    mk('today', projectA.id, 2, 'Write docs', { due: '2026-12-09', status: 'IN_PROGRESS', assigneeId: alice.id, by: alice.id }),
    mk('plus7', projectA.id, 3, 'Release checklist', { due: '2026-12-16', priority: 'LOW', by: alice.id }),
    mk('plus8', projectA.id, 4, 'Plan next sprint', { due: '2026-12-17', by: bob.id }),
    mk('doneOverdue', projectA.id, 5, 'Old finished task', { due: '2026-12-01', status: 'DONE', by: alice.id }),
    mk('noDue', projectA.id, 6, 'Someday task', { by: alice.id }),
    mk('b1', projectB.id, 1, 'Secret Bravo task', { due: '2026-12-05', by: charlie.id }),
  ]);
  await db.project.update({ where: { id: projectA.id }, data: { taskCounter: 6 } });
  await db.project.update({ where: { id: projectB.id }, data: { taskCounter: 1 } });
  return { alice, bob, charlie, dana, projectA, projectB, tasks: Object.fromEntries(entries) };
}

export interface Session {
  agent: ReturnType<typeof request.agent>;
  csrf: string;
  userId: string;
  /** Authenticated mutation helpers with CSRF + Origin set. */
  post: (url: string, body?: object) => request.Test;
  patch: (url: string, body?: object) => request.Test;
  delete: (url: string) => request.Test;
  get: (url: string) => request.Test;
}

export async function login(app: Express, email: string): Promise<Session> {
  const agent = request.agent(app);
  const res = await agent.post('/api/auth/login').set('Origin', ORIGIN).send({ email, password: PASSWORD });
  if (res.status !== 200) throw new Error(`login failed for ${email}: ${res.status}`);
  const csrf = (await agent.get('/api/auth/csrf')).body.csrfToken as string;
  const h = (t: request.Test) => t.set('Origin', ORIGIN).set('X-CSRF-Token', csrf);
  return {
    agent, csrf, userId: res.body.id,
    get: (u) => agent.get(u),
    post: (u, b) => h(agent.post(u)).send(b),
    patch: (u, b) => h(agent.patch(u)).send(b),
    delete: (u) => h(agent.delete(u)),
  };
}
