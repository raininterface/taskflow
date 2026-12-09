import { describe, expect, it } from 'vitest';
import { loadConfig, testDatabaseUrl } from '../../apps/api/src/config/index.ts';

describe('configuration safety', () => {
  it('uses safe development defaults', () => {
    const c = loadConfig({});
    expect(c).toMatchObject({ nodeEnv: 'development', secureCookies: false, port: 3001 });
    expect(c.sessionTtlMs).toBe(7 * 24 * 3600 * 1000);
  });
  it('enables Secure cookies in production and requires DATABASE_URL', () => {
    expect(() => loadConfig({ NODE_ENV: 'production' })).toThrow(/DATABASE_URL is required/);
    expect(loadConfig({ NODE_ENV: 'production', DATABASE_URL: 'postgresql://x' }).secureCookies).toBe(true);
  });
  it('refuses a test database equal to the dev database', () => {
    expect(() => loadConfig({ DATABASE_URL: 'postgresql://same', DATABASE_URL_TEST: 'postgresql://same' })).toThrow(/must differ/);
    expect(() => testDatabaseUrl({ DATABASE_URL: 'postgresql://same', DATABASE_URL_TEST: 'postgresql://same' })).toThrow(/must differ/);
    expect(testDatabaseUrl({ DATABASE_URL_TEST: 'postgresql://other' })).toBe('postgresql://other');
  });
  it('reads rate limit overrides from the environment', () => {
    expect(loadConfig({ RATE_LIMIT_LOGIN_MAX: '3', RATE_LIMIT_WINDOW_MS: '1000' }).rateLimit).toMatchObject({ loginMax: 3, windowMs: 1000 });
  });
});
