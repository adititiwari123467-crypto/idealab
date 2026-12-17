import { Router } from 'express';
import {
  uploadAndAnalyzeResume,
  reanalyzeExistingResume,
  listMyResumesAndAnalyses,
  deleteResume
} from '../controllers/resumeController.js';
import { authenticate } from '../middleware/auth.js';
import { uploadResumeMiddleware } from '../middleware/upload.js';
import { aiLimiter } from '../middleware/rateLimiter.js';

const router = Router();
router.use(authenticate);

router.get('/', listMyResumesAndAnalyses);
router.post('/upload', aiLimiter, uploadResumeMiddleware, uploadAndAnalyzeResume);
router.post('/:resumeId/analyze', aiLimiter, reanalyzeExistingResume);
router.delete('/:resumeId', deleteResume);

export default router;
