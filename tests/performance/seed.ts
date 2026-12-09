import argon2 from 'argon2';
import { execFileSync } from 'node:child_process';
import { createPrisma } from '../../apps/api/src/db/client.ts';

export const PERF_DB = process.env.DATABASE_URL_PERF ?? 'postgresql://taskflow_perf:taskflow_perf_pw@localhost:5435/taskflow_perf';
export const PERF_PASSWORD = 'perf-password-1234';
const USERS = 25;
const PROJECTS = 5;
const TASKS = 10_000;
const MUTATION_TASKS_PER_USER = 40;

/** Deterministic seed: 25 synthetic users, 5 projects, 10k tasks, plus per-VU mutation tasks. */
export async function seedPerf() {
  execFileSync('pnpm', ['--filter', '@taskflow/api', 'exec', 'prisma', 'migrate', 'deploy'], { env: { ...process.env, DATABASE_URL: PERF_DB }, stdio: 'pipe' });
  const db = createPrisma(PERF_DB);
  await db.$executeRawUnsafe('TRUNCATE "ActivityEvent","Task","ProjectMember","Project","Session","User" RESTART IDENTITY CASCADE');
  const hash = await argon2.hash(PERF_PASSWORD, { type: argon2.argon2id, memoryCost: 1024, timeCost: 1, parallelism: 1 });
  const users = await Promise.all(Array.from({ length: USERS }, (_, i) =>
    db.user.create({ data: { name: `Perf User ${i + 1}`, email: `perf${i + 1}@perf.test`, passwordHash: hash } })));
  const projects: Awaited<ReturnType<typeof db.project.create>>[] = [];
  for (let p = 0; p < PROJECTS; p++) {
    projects.push(await db.project.create({
      data: { name: `Perf Project ${p + 1}`, keyPrefix: `PF${p + 1}`, members: { create: users.map((u, i) => ({ userId: u.id, role: i === 0 ? ('ADMIN' as const) : ('MEMBER' as const) })) } },
    }));
  }
  const statuses = ['TODO', 'IN_PROGRESS', 'DONE'] as const;
  const priorities = ['LOW', 'NORMAL', 'HIGH'] as const;
  const words = ['login', 'dashboard', 'billing', 'search', 'export', 'refactor', 'docs', 'migration', 'auth', 'report'];
  const base = new Date('2026-12-09T00:00:00Z').getTime();
  const rows = Array.from({ length: TASKS }, (_, i) => {
    const project = projects[i % PROJECTS]!;
    return {
      projectId: project.id, number: Math.floor(i / PROJECTS) + 1,
      title: `${words[i % words.length]} task ${i}`, status: statuses[i % 3]!, priority: priorities[(i >> 1) % 3]!,
      dueDate: i % 4 === 0 ? null : new Date(base + ((i % 40) - 15) * 86_400_000), labels: [words[(i + 3) % words.length]!],
      assigneeId: users[i % USERS]!.id, createdById: users[0]!.id,
    };
  });
  for (let i = 0; i < rows.length; i += 2000) await db.task.createMany({ data: rows.slice(i, i + 2000) });
  const counter = new Map<string, number>();
  for (const p of projects) counter.set(p.id, Math.ceil(TASKS / PROJECTS));
  // Per-VU tasks for mutation scenarios (distinct tasks per VU: no write contention between VUs).
  const project0 = projects[0]!;
  let n = counter.get(project0.id)!;
  const mut = users.flatMap((u, ui) => Array.from({ length: MUTATION_TASKS_PER_USER }, (_, k) => ({
    projectId: project0.id, number: ++n, title: `mut-${ui + 1}-${k}`, status: 'TODO' as const, priority: 'NORMAL' as const,
    labels: [] as string[], createdById: u.id, assigneeId: u.id,
  })));
  await db.task.createMany({ data: mut });
  counter.set(project0.id, n);
  for (const [id, c] of counter) await db.project.update({ where: { id }, data: { taskCounter: c } });
  const total = await db.task.count();
  await db.$disconnect();
  return { users: USERS, projects: PROJECTS, tasks: total };
}
