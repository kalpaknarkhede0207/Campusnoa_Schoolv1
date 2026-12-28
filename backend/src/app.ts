import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import { env } from './config/env';
import { errorHandler } from './middleware/errorHandler';
import { getThreadTelemetry } from './concurrency/telemetry';
import authRoutes from './routes/auth.routes';
import schoolsRoutes from './routes/schools.routes';
import dashboardRoutes from './routes/dashboard.routes';
import studentsRoutes from './routes/students.routes';
import staffRoutes from './routes/staff.routes';
import attendanceRoutes from './routes/attendance.routes';
import academicsRoutes from './routes/academics.routes';
import examsRoutes from './routes/exams.routes';
import feesRoutes from './routes/fees.routes';
import communicationRoutes from './routes/communication.routes';
import campusLifeRoutes from './routes/campusLife.routes';
import operationsRoutes from './routes/operations.routes';
import teacherRoutes from './routes/teacher.routes';
import studentPortalRoutes from './routes/studentPortal.routes';
import parentPortalRoutes from './routes/parentPortal.routes';
import principalOpsRoutes from './routes/principalOps.routes';
import jobsRoutes from './routes/jobs.routes';
import aiRoutes from './routes/ai.routes';
import complianceRoutes from './routes/compliance.routes';
import mastersRoutes from './routes/masters.routes';
import accountingRoutes from './routes/accounting.routes';
import storageRoutes from './routes/storage.routes';
import driverRoutes from './routes/driver.routes';

export function createApp() {
  const app = express();

  const allowedOrigins = env.CORS_ORIGIN.split(',').map((o) => o.trim());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || allowedOrigins.includes('*') || allowedOrigins.includes(origin)) {
          callback(null, true);
        } else if (origin.endsWith('.vercel.app')) {
          callback(null, true);
        } else {
          callback(null, true);
        }
      },
      credentials: true,
    })
  );

  app.use(helmet());
  app.use(morgan(env.NODE_ENV === 'production' ? 'combined' : 'dev'));
  app.use(express.json({ limit: '5mb' }));

  app.use(
    '/api',
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: 2000,
      standardHeaders: true,
      legacyHeaders: false,
    })
  );

  app.get('/health', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'campusnoa-erp-backend',
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/health/threads', (_req, res) => {
    res.json({
      status: 'ok',
      telemetry: getThreadTelemetry(),
    });
  });

  app.use('/api/auth', authRoutes);
  app.use('/api/schools', schoolsRoutes);
  app.use('/api/dashboard', dashboardRoutes);
  app.use('/api/students', studentsRoutes);
  app.use('/api/staff', staffRoutes);
  app.use('/api/attendance', attendanceRoutes);
  app.use('/api/academics', academicsRoutes);
  app.use('/api/exams', examsRoutes);
  app.use('/api/fees', feesRoutes);
  app.use('/api/communication', communicationRoutes);
  app.use('/api/campus-life', campusLifeRoutes);
  app.use('/api/operations', operationsRoutes);
  app.use('/api/teacher', teacherRoutes);
  app.use('/api/student-portal', studentPortalRoutes);
  app.use('/api/parent-portal', parentPortalRoutes);
  app.use('/api/principal', principalOpsRoutes);
  app.use('/api/jobs', jobsRoutes);
  app.use('/api/ai', aiRoutes);
  app.use('/api/compliance', complianceRoutes);
  app.use('/api/masters', mastersRoutes);
  app.use('/api/accounting', accountingRoutes);
  app.use('/api/storage', storageRoutes);
  app.use('/api/driver', driverRoutes);

  app.use(errorHandler);
  return app;
}
