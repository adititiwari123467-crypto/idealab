import { Router } from 'express';
import {
  getAcademicCatalog,
  listStudents,
  getAttendanceRecords,
  markAttendance,
  getAcademicMarks,
  recordMarks,
  getAssignments,
  createAssignment,
  submitAssignment,
  gradeAssignmentSubmission,
  getExamsAndCalendar,
  createExam,
  getNotifications,
  markNotificationRead,
  getProgressReport
} from '../controllers/studentMgmtController.js';
import { authenticate, authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import {
  attendanceMarkSchema,
  recordMarksSchema,
  createAssignmentSchema,
  submitAssignmentSchema,
  gradeSubmissionSchema,
  createExamSchema
} from '../validators/schemas.js';

const router = Router();

router.use(authenticate);

router.get('/catalog', getAcademicCatalog);
router.get('/students', authorize('faculty', 'admin'), listStudents);

router.get('/attendance', getAttendanceRecords);
router.post('/attendance', authorize('faculty', 'admin'), validate(attendanceMarkSchema), markAttendance);

router.get('/marks', getAcademicMarks);
router.post('/marks', authorize('faculty', 'admin'), validate(recordMarksSchema), recordMarks);

router.get('/assignments', getAssignments);
router.post('/assignments', authorize('faculty', 'admin'), validate(createAssignmentSchema), createAssignment);
router.post('/assignments/:assignmentId/submit', authorize('student'), validate(submitAssignmentSchema), submitAssignment);
router.post('/assignments/:assignmentId/grade', authorize('faculty', 'admin'), validate(gradeSubmissionSchema), gradeAssignmentSubmission);

router.get('/calendar', getExamsAndCalendar);
router.post('/exams', authorize('faculty', 'admin'), validate(createExamSchema), createExam);

router.get('/notifications', getNotifications);
router.patch('/notifications/:id/read', markNotificationRead);

router.get('/progress-report', getProgressReport);

export default router;
