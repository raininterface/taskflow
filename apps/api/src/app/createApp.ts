import express from 'express';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import type { Deps } from './deps.js';
import { csrfProtection, sessionLoader } from '../middleware/auth.js';
import { errorHandler, notFoundHandler } from '../middleware/error.js';
import { authRouter, profileRouter } from '../modules/auth/routes.js';
import { projectsRouter } from '../modules/projects/routes.js';
import { tasksRouter } from '../modules/tasks/routes.js';
import { dashboardRouter } from '../modules/dashboard/routes.js';
import { openApiSpec } from './openapi.js';

/** App factory: never calls listen, so Supertest can mount it directly. */
export function createApp(deps: Deps) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 'loopback');
  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());

  const api = express.Router();
  api.get('/health', async (_req, res) => {
    try {
      await deps.db.$queryRaw`SELECT 1`;
      res.json({ status: 'ok' });
    } catch {
      res.status(503).json({ status: 'unavailable' });
    }
  });
  api.get('/openapi.json', (_req, res) => res.json(openApiSpec));
  api.use(sessionLoader(deps.db, deps.config, deps.clock));
  api.use(csrfProtection(deps.config));
  api.use('/auth', authRouter(deps));
  api.use('/me', profileRouter(deps));
  api.use('/projects', projectsRouter(deps));
  api.use('/tasks', tasksRouter(deps));
  api.use('/dashboard', dashboardRouter(deps));
  api.use(notFoundHandler);
  app.use('/api', api);
  app.use(notFoundHandler);
  app.use(errorHandler);
  return app;
}
