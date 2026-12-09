// Runs k6 scenarios against a dedicated perf database + API instance. Usage: node scripts/run-perf.mjs [--smoke] [P-03 ...]
import { spawn, execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const args = process.argv.slice(2);
const smoke = args.includes('--smoke');
const ids = args.filter((a) => /^P-\d\d$/.test(a));
const all = ['P-01', 'P-02', 'P-03', 'P-04', 'P-05', 'P-06', 'P-07', 'P-08', 'P-09', 'P-10'];
const scenarios = ids.length ? ids : smoke ? ['P-02', 'P-03', 'P-06', 'P-08'] : all;
const PORT = 3201;
const perfDb = process.env.DATABASE_URL_PERF ?? 'postgresql://taskflow_perf:taskflow_perf_pw@localhost:5435/taskflow_perf';
const k6 = process.env.K6_BIN ?? (execFileSync('sh', ['-c', `command -v k6 || echo ${homedir()}/.local/bin/k6`]).toString().trim());

execFileSync('docker', ['compose', 'up', '-d', '--wait', 'db-perf'], { stdio: 'inherit' });
mkdirSync('reports/k6', { recursive: true });

async function seed() {
  const m = await import('node:child_process');
  // tsx is a dependency of the API workspace only, so run it from there (not from the repo root, where CI has no tsx).
  const seedFile = pathToFileURL(resolve('tests/performance/seed.ts')).href;
  m.execFileSync('pnpm', ['--filter', '@taskflow/api', 'exec', 'tsx', '-e', `import(${JSON.stringify(seedFile)}).then(async (m) => console.log(JSON.stringify(await m.seedPerf())))`], { stdio: 'inherit' });
}

async function waitHealth() {
  for (let i = 0; i < 60; i++) {
    try { if ((await fetch(`http://localhost:${PORT}/api/health`)).ok) return; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error('API did not become healthy');
}

const results = [];
for (const id of scenarios) {
  await seed(); // fresh, identical dataset for every scenario
  const api = spawn('pnpm', ['--filter', '@taskflow/api', 'exec', 'tsx', 'src/server.ts'], {
    env: { ...process.env, NODE_ENV: 'test', API_PORT: String(PORT), DATABASE_URL: perfDb, WEB_ORIGIN: 'http://localhost:5273', RATE_LIMIT_LOGIN_MAX: '100000', RATE_LIMIT_REGISTER_MAX: '100000' },
    stdio: 'ignore',
  });
  try {
    await waitHealth();
    const out = `reports/k6/${id}${smoke ? '-smoke' : ''}.json`;
    const code = await new Promise((resolve) => {
      const p = spawn(k6, ['run', '--quiet', '-e', `SCENARIO=${id}`, '-e', `DEBUG=${process.env.DEBUG ?? ''}`, '-e', `SMOKE=${smoke ? 1 : 0}`, '--summary-export', out, 'tests/performance/taskflow.k6.js'], { stdio: 'inherit' });
      p.on('exit', resolve);
    });
    let verified = null;
    if (id === 'P-07') { // verify persisted rows, not only HTTP statuses
      const summary = JSON.parse(readFileSync(out, 'utf8'));
      const expected = summary.metrics.created_tasks?.count ?? 0;
      const actual = Number(execFileSync('docker', ['compose', 'exec', '-T', 'db-perf', 'psql', '-U', 'taskflow_perf', '-d', 'taskflow_perf', '-tAc', "SELECT count(*) FROM \"Task\" WHERE title LIKE 'perf-create-%'"]).toString().trim());
      verified = { expected, actual, ok: expected === actual && expected > 0 };
      console.log(`P-07 persistence check: expected=${expected} actual=${actual}`);
    }
    results.push({ id, exitCode: code, thresholdsPassed: code === 0, verified });
  } finally {
    api.kill('SIGTERM');
    await new Promise((r) => setTimeout(r, 500));
  }
}
const summaryFile = `reports/k6/run-summary${smoke ? '-smoke' : ''}.json`;
let previous = [];
try { previous = JSON.parse(readFileSync(summaryFile, 'utf8')).results ?? []; } catch { /* first run */ }
const merged = [...previous.filter((p) => !results.some((r) => r.id === p.id)), ...results].sort((a, b) => a.id.localeCompare(b.id));
writeFileSync(summaryFile, JSON.stringify({ at: new Date().toISOString(), smoke, results: merged }, null, 2));
console.table(results);
process.exit(results.every((r) => r.thresholdsPassed && (r.verified?.ok ?? true)) ? 0 : 1);
