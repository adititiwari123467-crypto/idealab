import { Router } from 'express';
import {
  generateRoadmap,
  getRoadmapsWithProgress,
  toggleMilestoneProgress,
  adaptRoadmapToProgress
} from '../controllers/roadmapController.js';
import { authenticate } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { roadmapGenerateSchema, milestoneToggleSchema } from '../validators/schemas.js';

const router = Router();
router.use(authenticate);

router.get('/', getRoadmapsWithProgress);
router.post('/generate', aiLimiter, validate(roadmapGenerateSchema), generateRoadmap);
router.patch('/:roadmapId/progress', validate(milestoneToggleSchema), toggleMilestoneProgress);
router.post('/:roadmapId/adapt', aiLimiter, adaptRoadmapToProgress);

export default router;
