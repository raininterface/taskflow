import { afterAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import { parse } from 'yaml';
import { readFileSync } from 'node:fs';
import { makeApp, testDb } from '../fixtures/index.ts';

const db = testDb();
const app = makeApp(db);
afterAll(() => db.$disconnect());

const spec = parse(readFileSync('docs/openapi.yaml', 'utf8')) as { openapi: string; paths: Record<string, Record<string, { responses: Record<string, unknown> }>> };
const ID = '00000000-0000-4000-8000-000000000000';

describe('OpenAPI contract consistency', () => {
  it('is an OpenAPI 3.1 document and is served by the API', async () => {
    expect(spec.openapi).toBe('3.1.0');
    const res = await request(app).get('/api/openapi.json');
    expect(res.status).toBe(200);
    expect(Object.keys(res.body.paths)).toEqual(Object.keys(spec.paths));
  });

  it('every documented operation is routed by the API and answers with a documented status', async () => {
    for (const [path, ops] of Object.entries(spec.paths)) {
      for (const method of ['get', 'post', 'patch', 'delete'] as const) {
        if (!ops[method]) continue;
        const url = `/api${path.replace('{id}', ID).replace('{userId}', ID)}`;
        const res = await request(app)[method](url).send(method === 'get' ? undefined : {});
        const documented = Object.keys(ops[method]!.responses);
        const routed = !(res.status === 404 && res.body?.error?.message === 'Route not found');
        expect(routed, `${method.toUpperCase()} ${path} is not routed`).toBe(true);
        expect(documented, `${method.toUpperCase()} ${path} -> ${res.status} undocumented`).toContain(String(res.status));
      }
    }
  });
});
