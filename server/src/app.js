import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import routes from './routes/index.js';
import { AppError, errorHandler } from './utils/errors.js';

export function createApp() {
  const app = express();
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((item) => item.trim()) }));
  app.use(express.json({ limit: '32kb' }));
  app.get('/api/health', (_req, res) => res.json({ status: 'ok', service: 'resolvex-api', time: new Date().toISOString() }));
  app.use('/api/auth', rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: 'draft-7', legacyHeaders: false }));
  app.use('/api', routes);
  app.use((_req, _res, next) => next(new AppError(404, 'Route not found')));
  app.use(errorHandler);
  return app;
}
