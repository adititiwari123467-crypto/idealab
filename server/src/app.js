import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { env } from './config/env.js';
import { generalLimiter } from './middleware/rateLimiter.js';
import { sanitizeInput } from './middleware/sanitize.js';
import { notFoundHandler, errorHandler } from './middleware/errorHandler.js';
import { getAiConfigurationStatus } from './services/ai/geminiClient.js';

import authRoutes from './routes/authRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';
import studentMgmtRoutes from './routes/studentMgmtRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import performanceRoutes from './routes/performanceRoutes.js';
import resumeRoutes from './routes/resumeRoutes.js';
import careerRoutes from './routes/careerRoutes.js';
import roadmapRoutes from './routes/roadmapRoutes.js';
import interviewRoutes from './routes/interviewRoutes.js';
import admissionRoutes from './routes/admissionRoutes.js';

const app = express();

// Trust first proxy (required for accurate IP rate limiting behind Render/Vercel/Nginx)
app.set('trust proxy', 1);

const configuredOrigins = env.clientUrl
  .split(',')
  .map((s) => s.trim().replace(/\/+$/, ''))
  .filter(Boolean);

const devOrigins = ['http://localhost:5173', 'http://127.0.0.1:5173'];
const allowedOrigins = Array.from(new Set([...configuredOrigins, ...devOrigins]));

app.use(helmet());
app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no Origin header (curl, server-to-server, health checks)
      if (!origin) return callback(null, true);
      const normalized = origin.replace(/\/+$/, '');
      if (allowedOrigins.includes(normalized)) {
        return callback(null, true);
      }
      return callback(new Error(`CORS blocked for origin: ${origin}`));
    },
    credentials: true
  })
);
if (env.nodeEnv !== 'test') {
  app.use(morgan('dev'));
}
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(sanitizeInput);
app.use('/api', generalLimiter);

app.get('/api/v1/health', (_req, res) => {
  res.json({
    success: true,
    status: 'ok',
    timestamp: new Date().toISOString(),
    ai: getAiConfigurationStatus()
  });
});

app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/dashboard', dashboardRoutes);
app.use('/api/v1/academics', studentMgmtRoutes);
app.use('/api/v1/admin', adminRoutes);
app.use('/api/v1/performance', performanceRoutes);
app.use('/api/v1/resumes', resumeRoutes);
app.use('/api/v1/careers', careerRoutes);
app.use('/api/v1/roadmaps', roadmapRoutes);
app.use('/api/v1/interviews', interviewRoutes);
app.use('/api/v1/admissions', admissionRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
