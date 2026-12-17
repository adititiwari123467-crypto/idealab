import { Router } from 'express';
import {
  startInterviewSession,
  submitInterviewAnswer,
  getInterviewSessions
} from '../controllers/interviewController.js';
import { authenticate } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { interviewStartSchema, interviewAnswerSchema } from '../validators/schemas.js';

const router = Router();
router.use(authenticate);

router.get('/sessions', getInterviewSessions);
router.post('/sessions', aiLimiter, validate(interviewStartSchema), startInterviewSession);
router.post(
  '/sessions/:sessionId/answer',
  aiLimiter,
  validate(interviewAnswerSchema),
  submitInterviewAnswer
);

export default router;
