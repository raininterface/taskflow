import { execFileSync } from 'node:child_process';
import { testDatabaseUrl } from '../../apps/api/src/config/index.ts';

/** Migrates the dedicated test database once per run. Never touches the dev database. */
export default function setup() {
  const url = testDatabaseUrl();
  process.env.DATABASE_URL_TEST = url;
  execFileSync('pnpm', ['--filter', '@taskflow/api', 'exec', 'prisma', 'migrate', 'deploy'], {
    env: { ...process.env, DATABASE_URL: url }, stdio: 'pipe',
  });
}
