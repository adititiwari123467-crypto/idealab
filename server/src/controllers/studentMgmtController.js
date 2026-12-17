import { StudentProfile } from '../models/StudentProfile.js';
import { FacultyProfile } from '../models/FacultyProfile.js';
import { Department } from '../models/Department.js';
import { Course } from '../models/Course.js';
import { Subject } from '../models/Subject.js';
import { Attendance } from '../models/Attendance.js';
import { AcademicRecord } from '../models/AcademicRecord.js';
import { Assignment } from '../models/Assignment.js';
import { Exam } from '../models/Exam.js';
import { Notification } from '../models/Notification.js';
import { analyzeStudentPerformance } from '../services/predictionService.js';
import { ApiError, asyncHandler } from '../utils/apiError.js';
import { parsePagination, paginatedResponse } from '../utils/pagination.js';

async function resolveStudentForRequest(req) {
  if (req.user.role === 'student') {
    const profile = await StudentProfile.findOne({ userId: req.user._id });
    if (!profile) throw new ApiError(404, 'Student profile not found.', 'PROFILE_NOT_FOUND');
    return profile;
  }
  const targetStudentId = req.query.studentId || req.body.studentId || req.params.studentId;
  if (!targetStudentId) return null;
  const profile = await StudentProfile.findById(targetStudentId);
  if (!profile) throw new ApiError(404, 'Target student profile not found.', 'STUDENT_NOT_FOUND');
  return profile;
}

export const getAcademicCatalog = asyncHandler(async (_req, res) => {
  const [departments, courses, subjects] = await Promise.all([
    Department.find({ isActive: true }).sort({ name: 1 }).lean(),
    Course.find({ isActive: true }).populate('departmentId', 'name code').sort({ name: 1 }).lean(),
    Subject.find()
      .populate('departmentId', 'name code')
      .populate('courseId', 'name code')
      .sort({ semester: 1, name: 1 })
      .lean()
  ]);

  res.json({
    success: true,
    data: { departments, courses, subjects }
  });
});

export const listStudents = asyncHandler(async (req, res) => {
  const { page, limit, skip } = parsePagination(req.query);
  const filter = {};
  if (req.query.departmentId) filter.departmentId = req.query.departmentId;
  if (req.query.semester) filter.semester = Number(req.query.semester);

  if (req.user.role === 'faculty') {
    const faculty = await FacultyProfile.findOne({ userId: req.user._id }).lean();
    if (faculty?.assignedStudentIds?.length) {
      filter._id = { $in: faculty.assignedStudentIds };
    } else if (faculty?.departmentId) {
      filter.departmentId = faculty.departmentId;
    }
  }

  const [students, total] = await Promise.all([
    StudentProfile.find(filter)
      .populate('userId', 'name email isActive')
      .populate('departmentId', 'name code')
      .populate('courseId', 'name code')
      .sort({ enrollmentNumber: 1 })
      .skip(skip)
      .limit(limit)
      .lean(),
    StudentProfile.countDocuments(filter)
  ]);

  res.json({
    success: true,
    data: paginatedResponse(students, total, page, limit)
  });
});

export const getAttendanceRecords = asyncHandler(async (req, res) => {
  const student = await resolveStudentForRequest(req);
  const filter = {};
  if (student) {
    filter.studentId = student._id;
  }
  if (req.query.subjectId) filter.subjectId = req.query.subjectId;
  if (req.query.semester) filter.semester = Number(req.query.semester);

  const records = await Attendance.find(filter)
    .populate('subjectId', 'name code semester')
    .populate({ path: 'studentId', select: 'enrollmentNumber userId', populate: { path: 'userId', select: 'name' } })
    .sort({ date: -1 })
    .limit(200)
    .lean();

  res.json({ success: true, data: records });
});

export const markAttendance = asyncHandler(async (req, res) => {
  const { studentId, subjectId, date, semester, status, remarks } = req.body;
  const student = await StudentProfile.findById(studentId);
  if (!student) throw new ApiError(404, 'Student not found.', 'STUDENT_NOT_FOUND');

  const normalizedDate = new Date(date);
  normalizedDate.setUTCHours(0, 0, 0, 0);

  const record = await Attendance.findOneAndUpdate(
    { studentId, subjectId, date: normalizedDate },
    {
      studentId,
      subjectId,
      date: normalizedDate,
      semester: semester || student.semester,
      status,
      remarks: remarks || '',
      markedBy: req.user._id
    },
    { upsert: true, new: true, runValidators: true }
  );

  if (status === 'absent') {
    await Notification.create({
      recipientUserId: student.userId,
      senderUserId: req.user._id,
      title: 'Attendance Alert',
      message: `You were marked absent on ${normalizedDate.toISOString().slice(0, 10)}.`,
      type: 'attendance',
      link: '/dashboard/student-management'
    });
  }

  res.status(201).json({
    success: true,
    message: 'Attendance recorded successfully.',
    data: record
  });
});

export const getAcademicMarks = asyncHandler(async (req, res) => {
  const student = await resolveStudentForRequest(req);
  const filter = {};
  if (student) filter.studentId = student._id;
  if (req.query.subjectId) filter.subjectId = req.query.subjectId;
  if (req.query.semester) filter.semester = Number(req.query.semester);

  const records = await AcademicRecord.find(filter)
    .populate('subjectId', 'name code semester credits')
    .populate('examId', 'title examDate examType')
    .populate({ path: 'studentId', select: 'enrollmentNumber userId', populate: { path: 'userId', select: 'name' } })
    .sort({ semester: -1, createdAt: -1 })
    .lean();

  res.json({ success: true, data: records });
});

export const recordMarks = asyncHandler(async (req, res) => {
  const { studentId, subjectId, examId, semester, assessmentType, marksObtained, maxMarks, remarks } =
    req.body;
  const student = await StudentProfile.findById(studentId);
  if (!student) throw new ApiError(404, 'Student not found.', 'STUDENT_NOT_FOUND');

  if (marksObtained > maxMarks) {
    throw new ApiError(400, 'Marks obtained cannot exceed maximum marks.', 'INVALID_MARKS');
  }

  const record = await AcademicRecord.create({
    studentId,
    subjectId,
    examId: examId || undefined,
    semester: semester || student.semester,
    assessmentType,
    marksObtained,
    maxMarks,
    remarks: remarks || '',
    recordedBy: req.user._id
  });

  await Notification.create({
    recipientUserId: student.userId,
    senderUserId: req.user._id,
    title: 'New Assessment Marks Published',
    message: `Your ${assessmentType} score (${marksObtained}/${maxMarks}) has been recorded.`,
    type: 'academic',
    link: '/dashboard/student-management'
  });

  res.status(201).json({
    success: true,
    message: 'Marks recorded successfully.',
    data: record
  });
});

export const getAssignments = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.subjectId) filter.subjectId = req.query.subjectId;
  if (req.query.semester) filter.semester = Number(req.query.semester);

  let studentProfile = null;
  if (req.user.role === 'student') {
    studentProfile = await StudentProfile.findOne({ userId: req.user._id }).lean();
  }

  const assignments = await Assignment.find(filter)
    .populate('subjectId', 'name code semester')
    .populate('assignedBy', 'name')
    .sort({ dueDate: 1 })
    .lean();

  const enriched = assignments.map((a) => {
    if (studentProfile) {
      const mySub = a.submissions.find(
        (s) => s.studentId.toString() === studentProfile._id.toString()
      );
      return {
        ...a,
        submissionsCount: a.submissions.length,
        mySubmission: mySub || null,
        submissions: undefined // protect peer submissions from student view
      };
    }
    return {
      ...a,
      submissionsCount: a.submissions.length
    };
  });

  res.json({ success: true, data: enriched });
});

export const createAssignment = asyncHandler(async (req, res) => {
  const { title, description, subjectId, semester, dueDate, maxScore, targetStudentIds } = req.body;
  const assignment = await Assignment.create({
    title,
    description,
    subjectId,
    semester,
    assignedBy: req.user._id,
    dueDate,
    maxScore: maxScore || 100,
    targetStudentIds: targetStudentIds || []
  });

  res.status(201).json({
    success: true,
    message: 'Assignment created successfully.',
    data: assignment
  });
});

export const submitAssignment = asyncHandler(async (req, res) => {
  const { assignmentId } = req.params;
  const { submissionText, submissionUrl } = req.body;

  const student = await StudentProfile.findOne({ userId: req.user._id });
  if (!student) throw new ApiError(404, 'Student profile not found.', 'PROFILE_NOT_FOUND');

  const assignment = await Assignment.findById(assignmentId);
  if (!assignment) throw new ApiError(404, 'Assignment not found.', 'ASSIGNMENT_NOT_FOUND');

  const existingIdx = assignment.submissions.findIndex(
    (s) => s.studentId.toString() === student._id.toString()
  );
  const isLate = new Date() > new Date(assignment.dueDate);

  const subPayload = {
    studentId: student._id,
    submittedAt: new Date(),
    submissionText: submissionText || '',
    submissionUrl: submissionUrl || '',
    status: isLate ? 'late' : 'submitted'
  };

  if (existingIdx >= 0) {
    assignment.submissions[existingIdx] = subPayload;
  } else {
    assignment.submissions.push(subPayload);
  }

  await assignment.save();
  res.json({
    success: true,
    message: 'Assignment submitted successfully.',
    data: subPayload
  });
});

export const gradeAssignmentSubmission = asyncHandler(async (req, res) => {
  const { assignmentId } = req.params;
  const { studentId, score, feedback } = req.body;

  const assignment = await Assignment.findById(assignmentId);
  if (!assignment) throw new ApiError(404, 'Assignment not found.', 'ASSIGNMENT_NOT_FOUND');

  const sub = assignment.submissions.find((s) => s.studentId.toString() === studentId);
  if (!sub) throw new ApiError(404, 'Student submission not found.', 'SUBMISSION_NOT_FOUND');

  sub.score = score;
  sub.feedback = feedback || '';
  sub.status = 'graded';
  await assignment.save();

  res.json({
    success: true,
    message: 'Submission graded successfully.',
    data: sub
  });
});

export const getExamsAndCalendar = asyncHandler(async (req, res) => {
  const filter = {};
  if (req.query.semester) filter.semester = Number(req.query.semester);

  const [exams, assignments] = await Promise.all([
    Exam.find(filter)
      .populate('subjectId', 'name code')
      .populate('courseId', 'name code')
      .sort({ examDate: 1 })
      .lean(),
    Assignment.find(filter).populate('subjectId', 'name code').sort({ dueDate: 1 }).lean()
  ]);

  const calendarEvents = [
    ...exams.map((e) => ({
      id: e._id,
      eventType: 'exam',
      title: `${e.title} (${e.subjectId?.code || ''})`,
      date: e.examDate,
      meta: `${e.examType.toUpperCase()} • ${e.venue}`
    })),
    ...assignments.map((a) => ({
      id: a._id,
      eventType: 'assignment_due',
      title: `Due: ${a.title}`,
      date: a.dueDate,
      meta: a.subjectId?.name || 'Assignment'
    }))
  ].sort((a, b) => new Date(a.date) - new Date(b.date));

  res.json({
    success: true,
    data: { exams, calendarEvents }
  });
});

export const createExam = asyncHandler(async (req, res) => {
  const exam = await Exam.create({
    ...req.body,
    createdBy: req.user._id
  });
  res.status(201).json({
    success: true,
    message: 'Exam scheduled successfully.',
    data: exam
  });
});

export const getNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ recipientUserId: req.user._id })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();
  res.json({ success: true, data: notifications });
});

export const markNotificationRead = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (id === 'all') {
    await Notification.updateMany({ recipientUserId: req.user._id, isRead: false }, { isRead: true });
  } else {
    await Notification.findOneAndUpdate(
      { _id: id, recipientUserId: req.user._id },
      { isRead: true }
    );
  }
  res.json({ success: true, message: 'Notifications updated.' });
});

export const getProgressReport = asyncHandler(async (req, res) => {
  const student = await resolveStudentForRequest(req);
  if (!student) {
    throw new ApiError(400, 'Please specify a studentId to generate a progress report.', 'STUDENT_REQUIRED');
  }
  const populated = await StudentProfile.findById(student._id)
    .populate('userId', 'name email')
    .populate('departmentId', 'name code')
    .populate('courseId', 'name code degreeType')
    .lean();

  const analytics = await analyzeStudentPerformance(student);
  res.json({
    success: true,
    data: {
      generatedAt: new Date().toISOString(),
      student: populated,
      analytics
    }
  });
});
