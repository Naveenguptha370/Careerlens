import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import swaggerUi from 'swagger-ui-express';
import { env } from './config/env.js';
import { prisma } from './config/prisma.js';
import { openApiSpec } from './config/swagger.js';
import { apiLimiter } from './middleware/rateLimit.js';
import { requestIdMiddleware } from './middleware/requestId.js';
import { additionalSecurityHeaders } from './middleware/securityHeaders.js';
import { errorHandler } from './middleware/errorHandler.js';
import { sendError, sendSuccess } from './utils/apiResponse.js';

import authRoutes from './routes/auth.routes.js';
import profileRoutes from './routes/profile.routes.js';
import resumeRoutes from './routes/resume.routes.js';
import analysisRoutes from './routes/analysis.routes.js';
import jobRoutes from './routes/job.routes.js';
import matchRoutes from './routes/match.routes.js';
import applicationRoutes from './routes/application.routes.js';
import skillRoutes from './routes/skill.routes.js';
import learningRoutes from './routes/learning.routes.js';
import interviewRoutes from './routes/interview.routes.js';
import analyticsRoutes from './routes/analytics.routes.js';
import notificationRoutes from './routes/notification.routes.js';
import adminRoutes from './routes/admin.routes.js';
import careerIntelligenceRoutes from './routes/careerIntelligence.routes.js';
import careerToolsRoutes from './routes/careerTools.routes.js';

export const app = express();

app.set('trust proxy', 1);
app.use(requestIdMiddleware);
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(additionalSecurityHeaders);
app.use(
  cors({
    origin: [env.CLIENT_URL, 'http://localhost:5173', 'http://localhost:4173'],
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(cookieParser());
app.use('/api', apiLimiter);

app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    sendSuccess(res, {
      status: 'healthy',
      database: 'sqlite-connected',
      aiMode: env.hasOpenAI ? 'openai-live' : 'deterministic-demo',
      timestamp: new Date().toISOString(),
    });
  } catch {
    sendError(res, 503, 'DB_UNAVAILABLE', 'Database connection check failed.');
  }
});

app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiSpec));

app.use('/api/auth', authRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/resumes', resumeRoutes);
app.use('/api/analysis', analysisRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/job-matches', matchRoutes);
app.use('/api/applications', applicationRoutes);
app.use('/api/skills', skillRoutes);
app.use('/api/learning-goals', learningRoutes);
app.use('/api/interviews', interviewRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/career-intelligence', careerIntelligenceRoutes);
app.use('/api/career-tools', careerToolsRoutes);

app.use('/api/*', (_req, res) => {
  sendError(res, 404, 'ROUTE_NOT_FOUND', 'The requested API endpoint does not exist.');
});

app.use(errorHandler);
