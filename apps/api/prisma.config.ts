import { defineConfig } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations', seed: 'tsx prisma/seed.ts' },
  datasource: {
    url:
      process.env.DATABASE_URL ??
      'postgresql://taskflow:taskflow_dev_pw@localhost:5433/taskflow_dev',
  },
});
