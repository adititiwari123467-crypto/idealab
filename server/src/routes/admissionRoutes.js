import { Router } from 'express';
import {
  getCollegesAndCutoffs,
  compareColleges,
  evaluateAndGuideAdmission,
  getAdmissionHistory
} from '../controllers/admissionController.js';
import { authenticate } from '../middleware/auth.js';
import { aiLimiter } from '../middleware/rateLimiter.js';
import { validate } from '../middleware/validate.js';
import { admissionEvaluateSchema } from '../validators/schemas.js';

const router = Router();
router.use(authenticate);

router.get('/colleges', getCollegesAndCutoffs);
router.get('/compare', compareColleges);
router.get('/history', getAdmissionHistory);
router.post('/evaluate', aiLimiter, validate(admissionEvaluateSchema), evaluateAndGuideAdmission);

export default router;
