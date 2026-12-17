import { Router } from 'express';
import {
  getPerformanceAnalysis,
  generatePerformanceImprovementPlan,
  getCohortSupportMonitor
} from '../controllers/performanceController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimiter.js';

const router = Router();
router.use(authenticate);

router.get('/analysis', getPerformanceAnalysis);
router.post('/improvement-plan', aiLimiter, generatePerformanceImprovementPlan);
router.get('/cohort', authorize('faculty', 'admin'), getCohortSupportMonitor);

export default router;
