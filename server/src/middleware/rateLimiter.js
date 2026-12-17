import rateLimit from 'express-rate-limit';
import { env } from '../config/env.js';

const skipInTest = () => process.env.NODE_ENV === 'test';

export const generalLimiter = rateLimit({
  windowMs: env.rateLimitWindowMs,
  max: env.rateLimitMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: {
    success: false,
    code: 'RATE_LIMITED',
    message: 'Too many requests. Please wait a moment and try again.'
  }
});

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 40,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: {
    success: false,
    code: 'AUTH_RATE_LIMITED',
    message: 'Too many authentication attempts. Please try again later.'
  }
});

export const aiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: env.aiRateLimitMaxRequests,
  standardHeaders: true,
  legacyHeaders: false,
  skip: skipInTest,
  message: {
    success: false,
    code: 'AI_RATE_LIMITED',
    message: 'AI request quota reached for this window. Please wait before generating more AI insights.'
  }
});
