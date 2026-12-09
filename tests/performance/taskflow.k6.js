// k6 scenarios P-01..P-10. Select with -e SCENARIO=P-03. See docs/test-plan.md for thresholds.
import http from 'k6/http';
import { check, sleep, group } from 'k6';
import { Counter } from 'k6/metrics';
import exec from 'k6/execution';

const BASE = __ENV.BASE_URL || 'http://localhost:3201';
const ORIGIN = __ENV.ORIGIN || 'http://localhost:5273';
const PASSWORD = __ENV.PERF_PASSWORD || 'perf-password-1234';
const SMOKE = __ENV.SMOKE === '1';
const SCENARIO = __ENV.SCENARIO || 'P-03';
export const createdTasks = new Counter('created_tasks');

const WARMUP = SMOKE ? '3s' : '10s';
const HOLD = SMOKE ? '7s' : '30s';
const VUS = SMOKE ? 5 : 20;
const stages = (vus) => [{ duration: WARMUP, target: vus }, { duration: HOLD, target: vus }, { duration: '2s', target: 0 }];

const read = ['p(95)<500'];
const write = ['p(95)<800'];
const THRESHOLDS = {
  http_req_failed: ['rate<0.01'],
  checks: ['rate>0.99'],
};
const KIND = {
  'P-01': { 'http_req_duration{kind:login}': ['p(95)<1000'] },
  'P-10': { 'http_req_duration{kind:read}': read, 'http_req_duration{kind:write}': write },
};
for (const id of ['P-02', 'P-03', 'P-04', 'P-05', 'P-06']) KIND[id] = { 'http_req_duration{kind:read}': read };
for (const id of ['P-07', 'P-08', 'P-09']) KIND[id] = { 'http_req_duration{kind:write}': write };

export const options = {
  scenarios: {
    [SCENARIO]: SCENARIO === 'P-10'
      ? { executor: 'constant-vus', vus: SMOKE ? 5 : 10, duration: SMOKE ? '15s' : '5m', exec: 'run' }
      : { executor: 'ramping-vus', startVUs: 0, stages: stages(VUS), gracefulRampDown: '5s', exec: 'run' },
  },
  noCookiesReset: true, // keep the session across iterations (login is measured only in P-01)
  thresholds: { ...THRESHOLDS, ...(KIND[SCENARIO] || {}) },
  summaryTrendStats: ['avg', 'min', 'med', 'p(90)', 'p(95)', 'max'],
};

const j = { headers: { 'Content-Type': 'application/json', Origin: ORIGIN } };
const state = {};

function login(i) {
  const email = `perf${i}@perf.test`;
  const res = http.post(`${BASE}/api/auth/login`, JSON.stringify({ email, password: PASSWORD }), { ...j, tags: { kind: 'login' } });
  if (__ENV.DEBUG && res.status !== 200 && !state.logged) { state.logged = true; console.log(`login -> ${res.status} ${res.body}`); }
  check(res, { 'login 200': (r) => r.status === 200 });
  return res;
}

function session() {
  const i = ((exec.vu.idInTest - 1) % 25) + 1;
  if (!state.ready) {
    if (SCENARIO !== 'P-01') {
      login(i);
      const csrf = http.get(`${BASE}/api/auth/csrf`, { tags: { kind: 'setup' } }).json('csrfToken');
      state.headers = { 'Content-Type': 'application/json', Origin: ORIGIN, 'X-CSRF-Token': csrf };
      const projects = http.get(`${BASE}/api/projects`, { tags: { kind: 'setup' } }).json('items');
      state.projectId = projects[0].id;
      const mine = http.get(`${BASE}/api/tasks?search=mut-${i}-&limit=100`, { tags: { kind: 'setup' } }).json('items');
      state.mut = mine.filter((t) => t.title.startsWith(`mut-${i}-`)).map((t) => t.id);
      state.me = i;
    }
    state.ready = true;
  }
  return state;
}

const get = (path) => http.get(`${BASE}/api${path}`, { tags: { kind: 'read' } });
const ok = (res, name) => { if (__ENV.DEBUG && res.status !== 200 && !state.logged) { state.logged = true; console.log(`${name} -> ${res.status} ${res.body}`); } return check(res, { [`${name} 200`]: (r) => r.status === 200 }); };

export function run() {
  const s = session();
  switch (SCENARIO) {
    case 'P-01': { // distinct accounts log in
      const i = ((exec.vu.idInTest - 1) % 25) + 1;
      login(i);
      break;
    }
    case 'P-02': ok(get('/projects'), 'projects'); break;
    case 'P-03': { const r = get(`/tasks?page=${1 + (exec.scenario.iterationInTest % 50)}&limit=50`); ok(r, 'tasks page'); check(r, { 'page has items': (x) => x.json('items').length > 0 }); break; }
    case 'P-04': { const w = ['login', 'dashboard', 'billing', 'refactor'][exec.scenario.iterationInTest % 4]; const r = get(`/tasks?search=${w}&limit=50`); ok(r, 'search'); check(r, { 'search finds matches': (x) => x.json('total') > 0 }); break; }
    case 'P-05': ok(get(`/tasks?status=TODO,IN_PROGRESS&priority=HIGH&assignee=me&due=overdue,week&limit=50`), 'combined filters'); break;
    case 'P-06': { const r = get('/dashboard'); ok(r, 'dashboard'); check(r, { 'counts present': (x) => x.json('total') > 0 }); break; }
    case 'P-07': {
      const title = `perf-create-${s.me}-${exec.scenario.iterationInTest}`;
      const r = http.post(`${BASE}/api/tasks`, JSON.stringify({ projectId: s.projectId, title }), { headers: s.headers, tags: { kind: 'write' } });
      if (check(r, { 'create 201': (x) => x.status === 201 })) createdTasks.add(1);
      break;
    }
    case 'P-08': {
      const id = s.mut[exec.scenario.iterationInTest % s.mut.length];
      const status = ['IN_PROGRESS', 'DONE', 'TODO'][exec.scenario.iterationInTest % 3];
      check(http.patch(`${BASE}/api/tasks/${id}`, JSON.stringify({ status }), { headers: s.headers, tags: { kind: 'write' } }), { 'status 200': (x) => x.status === 200 });
      break;
    }
    case 'P-09': {
      const id = s.mut[exec.scenario.iterationInTest % s.mut.length];
      const assigneeId = http.get(`${BASE}/api/auth/me`, { tags: { kind: 'setup' } }).json('id');
      check(http.patch(`${BASE}/api/tasks/${id}`, JSON.stringify({ assigneeId: exec.scenario.iterationInTest % 2 ? assigneeId : null }), { headers: s.headers, tags: { kind: 'write' } }), { 'assign 200': (x) => x.status === 200 });
      break;
    }
    case 'P-10': {
      group('mixed', () => {
        const roll = exec.scenario.iterationInTest % 10;
        if (roll < 7) ok(get(['/dashboard', '/projects', '/tasks?limit=50', '/tasks?search=login&limit=50'][roll % 4]), 'read');
        else if (roll < 9) check(http.patch(`${BASE}/api/tasks/${s.mut[roll % s.mut.length]}`, JSON.stringify({ priority: ['LOW', 'NORMAL', 'HIGH'][exec.scenario.iterationInTest % 3] }), { headers: s.headers, tags: { kind: 'write' } }), { 'patch 200': (x) => x.status === 200 });
        else check(http.post(`${BASE}/api/tasks`, JSON.stringify({ projectId: s.projectId, title: `perf-create-${s.me}-${exec.scenario.iterationInTest}` }), { headers: s.headers, tags: { kind: 'write' } }), { 'create 201': (x) => x.status === 201 });
      });
      break;
    }
  }
  sleep(0.2);
}
