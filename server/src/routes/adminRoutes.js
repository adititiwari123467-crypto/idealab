import { Router } from 'express';
import {
  listUsers,
  createUserByAdmin,
  updateUserPermissions,
  createDepartment,
  createCourse,
  createSubject,
  getInstitutionalAnalytics,
  createCollegeWithCutoffs
} from '../controllers/adminController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { adminCreateUserSchema, adminUpdateUserSchema } from '../validators/schemas.js';

const router = Router();
router.use(authenticate, authorize('admin'));

router.get('/users', listUsers);
router.post('/users', validate(adminCreateUserSchema), createUserByAdmin);
router.patch('/users/:userId', validate(adminUpdateUserSchema), updateUserPermissions);

router.post('/departments', createDepartment);
router.post('/courses', createCourse);
router.post('/subjects', createSubject);

router.get('/analytics', getInstitutionalAnalytics);
router.post('/colleges', createCollegeWithCutoffs);

export default router;
