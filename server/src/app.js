import express from 'express';
import helmet from 'helmet';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import healthRoutes from './routes/health.routes.js';

// Builds the app without starting it, so tests can use it without a port.
export function createApp() {
  const app = express();

  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));

  app.use('/api/health', healthRoutes);

  // These must stay last: unknown routes first, then every error.
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
