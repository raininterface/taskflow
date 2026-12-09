export interface Config {
  databaseUrl: string;
  port: number;
  webOrigin: string;
  nodeEnv: 'development' | 'test' | 'production';
  secureCookies: boolean;
  sessionTtlMs: number;
  sessionRenewAfterMs: number;
  rateLimit: { loginMax: number; registerMax: number; windowMs: number };
}

const DEV_DB = 'postgresql://taskflow:taskflow_dev_pw@localhost:5433/taskflow_dev';
const DAY = 24 * 60 * 60 * 1000;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const nodeEnv = (env.NODE_ENV ?? 'development') as Config['nodeEnv'];
  const databaseUrl = env.DATABASE_URL ?? DEV_DB;
  if (env.DATABASE_URL_TEST && env.DATABASE_URL_TEST === databaseUrl && nodeEnv !== 'test') {
    throw new Error('DATABASE_URL_TEST must differ from DATABASE_URL');
  }
  if (nodeEnv === 'production' && !env.DATABASE_URL) throw new Error('DATABASE_URL is required in production');
  return {
    databaseUrl,
    port: Number(env.API_PORT ?? 3001),
    webOrigin: env.WEB_ORIGIN ?? 'http://localhost:5173',
    nodeEnv,
    secureCookies: nodeEnv === 'production',
    sessionTtlMs: 7 * DAY,
    sessionRenewAfterMs: DAY,
    rateLimit: {
      loginMax: Number(env.RATE_LIMIT_LOGIN_MAX ?? 10),
      registerMax: Number(env.RATE_LIMIT_REGISTER_MAX ?? 10),
      windowMs: Number(env.RATE_LIMIT_WINDOW_MS ?? 60_000),
    },
  };
}

/** Test database URL; refuses to run against the dev database. */
export function testDatabaseUrl(env: NodeJS.ProcessEnv = process.env): string {
  const test = env.DATABASE_URL_TEST ?? 'postgresql://taskflow_test:taskflow_test_pw@localhost:5434/taskflow_test';
  if (test === (env.DATABASE_URL ?? DEV_DB)) throw new Error('DATABASE_URL_TEST must differ from DATABASE_URL');
  return test;
}
