import argon2 from 'argon2';
import { loadConfig } from '../src/config/index.ts';
import { createPrisma } from '../src/db/client.ts';
import { addDays, todayInParis } from '@taskflow/shared';

/** Idempotent demo seed with synthetic accounts. Password for all: demo-password-1234 */
const PASSWORD = 'demo-password-1234';
const db = createPrisma(loadConfig().databaseUrl);
const today = todayInParis(new Date());
const d = (offset: number) => new Date(`${addDays(today, offset)}T00:00:00Z`);

async function user(name: string, email: string) {
  const existing = await db.user.findUnique({ where: { email } });
  if (existing) return existing;
  return db.user.create({ data: { name, email, passwordHash: await argon2.hash(PASSWORD, { type: argon2.argon2id }) } });
}

async function main() {
  const alice = await user('Alice Martin', 'alice@taskflow.test');
  const bob = await user('Bob Chen', 'bob@taskflow.test');
  const charlie = await user('Charlie Dupont', 'charlie@taskflow.test');
  await user('Dana Lopez', 'dana@taskflow.test');

  if (await db.project.findFirst({ where: { name: 'Website', members: { some: { userId: alice.id } } } })) {
    console.log('Seed already applied.');
    return;
  }
  const website = await db.project.create({
    data: {
      name: 'Website', keyPrefix: 'WEB', description: 'Website redesign and platform foundations', dueDate: d(30),
      members: { create: [{ userId: alice.id, role: 'ADMIN' }, { userId: bob.id, role: 'MEMBER' }] },
    },
  });
  const api = await db.project.create({
    data: {
      name: 'API', keyPrefix: 'API', description: 'Backend services and data model',
      members: { create: [{ userId: charlie.id, role: 'ADMIN' }, { userId: alice.id, role: 'MEMBER' }] },
    },
  });
  const rows: [typeof website, string, 'BACKLOG' | 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE', 'LOW' | 'NORMAL' | 'HIGH', number | null, string[], string | null, typeof alice][] = [
    [website, 'Design navigation', 'TODO', 'NORMAL', 2, ['design'], alice.id, alice],
    [website, 'Review mobile layout', 'TODO', 'LOW', 5, ['design'], bob.id, alice],
    [website, 'Write API documentation', 'BACKLOG', 'NORMAL', 9, ['docs'], null, alice],
    [website, 'Fix broken footer links', 'TODO', 'HIGH', -2, ['bug'], bob.id, alice],
    [website, 'Implement authentication flow', 'IN_PROGRESS', 'HIGH', 1, ['auth', 'backend'], bob.id, alice],
    [website, 'Create design tokens', 'IN_PROGRESS', 'NORMAL', 0, ['design'], alice.id, alice],
    [website, 'Integrate API client', 'IN_REVIEW', 'HIGH', 7, ['frontend'], null, bob],
    [website, 'Initialize project', 'DONE', 'NORMAL', -4, [], alice.id, alice],
    [website, 'Configure database', 'DONE', 'HIGH', -3, ['backend'], bob.id, alice],
    [website, 'Set up CI pipeline', 'DONE', 'HIGH', -2, ['ci'], alice.id, alice],
    [api, 'Define OpenAPI contract', 'IN_PROGRESS', 'HIGH', 3, ['docs'], charlie.id, charlie],
    [api, 'Add rate limiting', 'TODO', 'NORMAL', null, ['security'], alice.id, charlie],
  ];
  for (const [project, title, status, priority, due, labels, assigneeId, actor] of rows) {
    await db.$transaction(async (tx) => {
      const p = await tx.project.update({ where: { id: project.id }, data: { taskCounter: { increment: 1 } } });
      const t = await tx.task.create({
        data: {
          projectId: project.id, number: p.taskCounter, title, status, priority, labels, assigneeId,
          dueDate: due === null ? null : d(due), createdById: actor.id,
        },
      });
      await tx.activityEvent.create({ data: { taskId: t.id, actorId: actor.id, type: 'CREATED', metadata: {} } });
    });
  }
  console.log('Seed applied.');
}
main().finally(() => db.$disconnect());
