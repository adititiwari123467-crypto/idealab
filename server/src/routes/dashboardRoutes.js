import { Router } from 'express';
import { getDashboardOverview } from '../controllers/dashboardController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.get('/overview', authenticate, getDashboardOverview);

export default router;
