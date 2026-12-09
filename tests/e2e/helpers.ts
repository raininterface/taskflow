import { test as base, expect } from '@playwright/test';
import type { Page } from '@playwright/test';
import { PASSWORD, resetDb, seedWorld, testDb } from '../fixtures/index.ts';
import type { World } from '../fixtures/index.ts';

export { expect };
const db = testDb();

export const test = base.extend<{ world: World }>({
  // Fresh, reproducible data before every test (fixtures: Alice/Bob/Charlie/Dana, 2026-12-09 clock).
  // eslint-disable-next-line no-empty-pattern
  world: async ({}, use) => {
    await resetDb(db);
    await use(await seedWorld(db));
  },
});

/** Signs in through the real login endpoint so the browser context holds a genuine session cookie. */
export async function signIn(page: Page, email: string) {
  const res = await page.request.post('/api/auth/login', { data: { email, password: PASSWORD } });
  expect(res.status()).toBe(200);
}

export { db };
