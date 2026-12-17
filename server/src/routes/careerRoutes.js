import { Router } from 'express';
import {
  generateCareerRecommendations,
  getCareerHistory
} from '../controllers/careerController.js';
import { authenticate } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { careerGenerateSchema } from '../validators/schemas.js';

const router = Router();
router.use(authenticate);

router.get('/', getCareerHistory);
router.post('/generate', aiLimiter, validate(careerGenerateSchema), generateCareerRecommendations);

export default router;
