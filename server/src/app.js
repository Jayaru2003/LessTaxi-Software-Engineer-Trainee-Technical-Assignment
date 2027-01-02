import cookieParser from 'cookie-parser';
import express from 'express';
import helmet from 'helmet';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import attendanceRoutes from './routes/attendance.routes.js';
import { createAuthRoutes } from './routes/auth.routes.js';
import calendarRoutes from './routes/calendar.routes.js';
import conversationRoutes from './routes/conversation.routes.js';
import employeeRoutes from './routes/employee.routes.js';
import healthRoutes from './routes/health.routes.js';
import leaveRequestRoutes from './routes/leaveRequest.routes.js';
import reportRoutes from './routes/report.routes.js';
import sessionRoutes from './routes/session.routes.js';

// Builds the app without starting it, so tests can use it without a port.
export function createApp() {
  const app = express();

  // One proxy (Next.js locally, Render's when hosted) sits in front of the API.
  app.set('trust proxy', 1);

  app.use(helmet());
  app.use(express.json({ limit: '100kb' }));
  app.use(cookieParser());
  app.use((req, res, next) => {
    res.set('Cache-Control', 'no-store'); // responses contain personal data
    next();
  });

  app.use('/api/health', healthRoutes);
  app.use('/api/auth', createAuthRoutes());
  app.use('/api/employees', employeeRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/reports', reportRoutes);
  app.use('/api/sessions', sessionRoutes);
  app.use('/api/leave-requests', leaveRequestRoutes);
  app.use('/api/conversations', conversationRoutes);
  app.use('/api/calendar', calendarRoutes);

  // These must stay last: unknown routes first, then every error.
  app.use(notFound);
  app.use(errorHandler);

  return app;
}
