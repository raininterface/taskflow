import { loadConfig } from './config/index.js';
import { createPrisma } from './db/client.js';
import { createApp } from './app/createApp.js';
import { systemClock } from './clock.js';

const config = loadConfig();
const db = createPrisma(config.databaseUrl);
// Test-only: a frozen clock makes date-dependent scenarios (overdue, due soon) reproducible.
const fixedNow = config.nodeEnv === 'test' && process.env.FIXED_NOW ? new Date(process.env.FIXED_NOW) : null;
const app = createApp({ db, config, clock: fixedNow ? () => fixedNow : systemClock });
const server = app.listen(config.port, () => console.log(`API listening on :${config.port}`));
for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, () => server.close(() => void db.$disconnect().then(() => process.exit(0))));
}
