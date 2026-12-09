import { loadConfig } from './config/index.js';
import { createPrisma } from './db/client.js';
import { createApp } from './app/createApp.js';
import { systemClock } from './clock.js';

const config = loadConfig();
const db = createPrisma(config.databaseUrl);
const app = createApp({ db, config, clock: systemClock });
const server = app.listen(config.port, () => console.log(`API listening on :${config.port}`));
for (const sig of ['SIGINT', 'SIGTERM'] as const) {
  process.on(sig, () => server.close(() => void db.$disconnect().then(() => process.exit(0))));
}
